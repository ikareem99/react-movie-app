import { useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';

export default function TitleSynopsis({ text }) {
  const paragraph = useRef(null);
  const previewScroll = useRef(0);
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    let active = true;
    const element = paragraph.current;
    function measure() {
      if (active && !expanded) setOverflows(element.scrollHeight > element.clientHeight + 1);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    document.fonts.ready.then(measure);
    return () => { active = false; observer.disconnect(); };
  }, [text, expanded]);

  function toggleSynopsis() {
    if (!expanded) previewScroll.current = window.scrollY;
    setExpanded((value) => !value);
    if (expanded) requestAnimationFrame(() => {
      window.scrollTo({ top: previewScroll.current, behavior: 'instant' });
    });
  }

  return <div className="synopsis-block">
    <p ref={paragraph} id={id} className={`title-synopsis${expanded ? '' : ' synopsis-preview'}`}>{text}</p>
    {overflows && <button className="synopsis-toggle" aria-controls={id} aria-expanded={expanded} onClick={toggleSynopsis}>{expanded ? 'Show less' : 'Read more'}</button>}
  </div>;
}

TitleSynopsis.propTypes = { text: PropTypes.string.isRequired };
