import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

// Uses the CLI's account session. No API keys are written to the website.
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const npm = process.env.npm_execpath;
const configPath = resolve('appwrite.config.json');
const databaseId = 'movies';
const collectionId = 'search_metrics';

function cli(args, interactive = false) {
  if (!npm) throw new Error('Run this script with npm run appwrite:setup.');
  const result = spawnSync(process.execPath, [npm, 'exec', '--yes',
    '--package=appwrite-cli@29.0.1', '--', 'appwrite', ...args,
    ...(interactive ? [] : ['--raw']),
  ], { encoding: 'utf8', stdio: interactive ? 'inherit' : 'pipe' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr?.trim() || result.stdout?.trim() || 'Appwrite command failed.');
  if (interactive) return;
  return JSON.parse(result.stdout);
}

async function ensure(get, create, name) {
  try {
    return cli(get);
  } catch (error) {
    if (!/not[_ ]found|could not be found|could not find|404/i.test(error.message)) throw error;
  }
  console.log(`Creating ${name}...`);
  return cli(create);
}

async function waitFor(get, name, initial) {
  if (initial?.status === 'available') return;
  for (let attempt = 0; attempt < 60; attempt++) {
    const item = cli(get);
    if (item.status === 'available') return;
    if (['failed', 'stuck'].includes(item.status)) throw new Error(`${name} failed: ${item.error || item.status}`);
    await delay(1000);
  }
  throw new Error(`Timed out waiting for ${name}. Rerun setup to resume.`);
}

function updateEnv(values) {
  const path = '.env.local';
  let content = existsSync(path) ? readFileSync(path, 'utf8') : '';
  for (const [key, value] of Object.entries(values)) {
    const line = `${key}=${JSON.stringify(value)}`;
    const pattern = new RegExp(`^\\s*${key}\\s*=.*$`, 'm');
    content = pattern.test(content) ? content.replace(pattern, () => line) : `${content.trimEnd()}\n${line}\n`;
  }
  writeFileSync(path, content);
}

async function main() {
  try {
    cli(['whoami']);
  } catch {
    throw new Error('Sign in privately with npm run appwrite:login, then rerun npm run appwrite:setup.');
  }

  if (!existsSync(configPath)) {
    const { organizations } = cli(['list-organizations']);
    const organizationId = process.env.APPWRITE_ORGANIZATION_ID || (organizations.length === 1 ? organizations[0].$id : '');
    if (!organizationId) throw new Error('Set APPWRITE_ORGANIZATION_ID to choose an organization, then rerun setup.');
    const region = process.env.APPWRITE_REGION || 'fra';
    const projectId = `movie-app-${randomUUID().slice(0, 8).replace(/[0-9]/g, (digit) => String.fromCharCode(97 + Number(digit)))}`;
    console.log(`Creating Movie App project in ${region}...`);
    cli(['organization', 'create-project', '--organization-id', organizationId,
      '--project-id', projectId, '--name', 'Movie App', '--region', region]);
    writeFileSync(configPath, `${JSON.stringify({ projectId, projectName: 'Movie App',
      organizationId, endpoint: `https://${region}.cloud.appwrite.io/v1` }, null, 2)}\n`);
  }
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  if (!config.projectId || !config.endpoint) throw new Error('The Appwrite config must contain projectId and endpoint.');
  const run = (args) => ['--config-file', configPath, ...args];
  const db = ['--database-id', databaseId];
  const collection = [...db, '--collection-id', collectionId];

  await ensure(run(['databases', 'get', ...db]),
    run(['databases', 'create', ...db, '--name', 'Movie App', '--enabled']), 'database');
  const existingCollection = await ensure(run(['databases', 'get-collection', ...collection]),
    run(['databases', 'create-collection', ...collection, '--name', 'Search metrics', '--enabled',
      '--permissions', 'read("any")', '--permissions', 'create("any")', '--permissions', 'update("any")']), 'search collection');

  const fields = [
    ['searchTerm', 'string', ['--size', '256']],
    ['count', 'integer', ['--min', '1']],
    ['movie_id', 'integer', ['--min', '1']],
    ['poster_url', 'string', ['--size', '2048']],
  ];
  for (const [key, type, options] of fields) {
    if (existingCollection.attributes?.some((attribute) => attribute.key === key && attribute.status === 'available')) continue;
    const get = run(['databases', 'get-attribute', ...collection, '--key', key]);
    const attribute = await ensure(get, run(['databases', `create-${type}-attribute`, ...collection, '--key', key, '--required', ...options]), key);
    await waitFor(get, key, attribute);
  }
  for (const [key, attribute, order] of [['search_term', 'searchTerm', 'ASC'], ['search_count', 'count', 'DESC']]) {
    if (existingCollection.indexes?.some((index) => index.key === key && index.status === 'available')) continue;
    const get = run(['databases', 'get-index', ...collection, '--key', key]);
    const index = await ensure(get, run(['databases', 'create-index', ...collection, '--key', key,
      '--type', 'key', '--attributes', attribute, '--orders', order]), `${key} index`);
    await waitFor(get, `${key} index`, index);
  }

  const platforms = cli(run(['project', 'list-platforms']));
  for (const [platformId, hostname] of [['web-localhost', 'localhost'], ['web-loopback', '127.0.0.1'], ['web-demo', 'react-movie-app-by-hanzala.vercel.app']]) {
    if (!platforms.platforms?.some((platform) => platform.hostname === hostname)) {
      console.log(`Registering web platform ${hostname}...`);
      cli(run(['project', 'create-web-platform', '--platform-id', `${config.projectId.slice(0, 20)}-${platformId}`, '--name', `Movie App (${hostname})`, '--hostname', hostname]));
    }
  }

  // Check anonymous reads, as used by the frontend, before changing its settings.
  const response = await fetch(`${config.endpoint.replace(/\/$/, '')}/databases/${databaseId}/collections/${collectionId}/documents`, {
    headers: { 'X-Appwrite-Project': config.projectId, Origin: 'http://localhost:5173' },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`Anonymous read check failed (HTTP ${response.status}). Existing .env.local was preserved.`);
  updateEnv({
    VITE_APPWRITE_ENDPOINT: config.endpoint,
    VITE_APPWRITE_PROJECT_ID: config.projectId,
    VITE_APPWRITE_DATABASE_ID: databaseId,
    VITE_APPWRITE_COLLECTION_ID: collectionId,
  });
  console.log('Appwrite is connected. Restart npm run dev. Trending fills as visitors search.');
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
