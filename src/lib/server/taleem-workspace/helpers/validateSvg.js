import createDOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

const { window } = new JSDOM('');
const purifier = createDOMPurify(window);

export function validateSvg(body) {
  if (typeof body !== 'string' || !body.trim()) throw new Error('SVG body is required');

  const clean = purifier.sanitize(body.trim(), {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ['script', 'foreignObject']
  });

  const doc = new window.DOMParser().parseFromString(clean, 'image/svg+xml');

  if (doc.querySelector('parsererror') || doc.documentElement.localName !== 'svg') {
    throw new Error('Invalid SVG document');
  }

  return clean;
}