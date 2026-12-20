import PropTypes from 'prop-types';
import { goBack, navigate } from '../lib/navigation.js';

export default function AppLink({ href, children, back = false, replace = false, ...props }) {
  return <a {...props} href={href} onClick={(event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    if (back) goBack(href);
    else navigate(href, { replace });
  }}>{children}</a>;
}

AppLink.propTypes = { href: PropTypes.string.isRequired, children: PropTypes.node.isRequired, back: PropTypes.bool, replace: PropTypes.bool };
