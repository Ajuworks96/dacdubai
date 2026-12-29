import { parseHTML } from 'linkedom';

/**
 * Installs a server-side `DOMParser` implementation backed by `linkedom` so
 * WordPress Elementor HTML parsing and sanitization execute identically in SSR/ISR.
 */
export function ensureServerDomParser() {
  if (typeof globalThis.DOMParser !== 'undefined') return;

  globalThis.DOMParser = class ServerDOMParser {
    parseFromString(html = '') {
      const str = String(html || '');
      const wrapped = /^\s*<(?:!doctype|html)/i.test(str)
        ? str
        : `<!doctype html><html>${/^\s*<body[\s>]/i.test(str) ? str : `<body>${str}</body>`}</html>`;
      return parseHTML(wrapped).document;
    }
  };
}
