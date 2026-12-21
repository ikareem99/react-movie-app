export function buildPlayerUrl(type, id, season, episode, provider = 'cinesrc') {
  if (!['cinesrc', 'vidfast'].includes(provider)) throw new Error('Choose a supported player source.');
  if (!['movie', 'tv'].includes(type) || !Number.isSafeInteger(id) || id <= 0) throw new Error('Invalid media selection.');
  if (type === 'tv' && (!Number.isSafeInteger(season) || season < 0 || !Number.isSafeInteger(episode) || episode < 1)) throw new Error('Choose a season and episode first.');
  if (provider === 'vidfast') {
    const url = new URL(`/${type}/${id}${type === 'tv' ? `/${season}/${episode}` : ''}`, 'https://vidfast.vc');
    url.search = new URLSearchParams({ autoPlay: 'true', theme: 'AB8BFF', ...(type === 'tv' ? { nextButton: 'false', autoNext: 'false' } : {}) });
    return url.href;
  }
  const url = new URL(`/embed/${type}/${id}`, 'https://cinesrc.st');
  url.search = new URLSearchParams({
    ...(type === 'tv' ? { s: String(season), e: String(episode) } : {}),
    autoplay: 'true', autonext: 'false', color: '#AB8BFF',
  });
  return url.href;
}

export function isUpcoming(date) {
  return Boolean(date && date > new Date().toISOString().slice(0, 10));
}
