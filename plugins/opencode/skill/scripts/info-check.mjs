// The checks of info (TASK-220): sections of text on the diagram, a card, a link, a boundary, a story or a step, and the about of a link or
// boundary (TASK-219). A link leaves the page, so only http and https addresses pass, and the pages the build itself writes (TASK-223).
import { isObj, text, TONES } from './values.mjs';
const LINK = /^(https?:\/\/[^\s"'<>\\]+|details\/[A-Za-z0-9_-]+\/index\.html)$/i;

function checkSections(info, p, ok) {
  if (info === undefined) return;
  ok(Array.isArray(info), p, 'must be a list of sections', 'write [{ "title": "Runbooks", "items": ["Restart the queue first"] }], or omit it');
  info.forEach((s, i) => {
    const q = `${p}[${i}]`;
    ok(isObj(s), q, 'must be an object with title and items', 'write { "title": "Runbooks", "items": ["Restart the queue first"] }');
    ok(s.title === undefined || text(s.title), `${q}.title`, 'must be a non-empty string', 'name the section in a few words, or omit it');
    ok(Array.isArray(s.items) && s.items.length > 0, `${q}.items`, 'must be a non-empty list', 'list the texts of the section, or remove it');
    s.items.forEach((it, k) => {
      const at = `${q}.items[${k}]`;
      ok(text(it) || (isObj(it) && text(it.text)), at, 'must be a text, or an object with a text', 'write a sentence, or { "text": "...", "href": "https://..." }');
      if (!isObj(it)) return;
      ok(it.href === undefined || (typeof it.href === 'string' && LINK.test(it.href)), `${at}.href`, 'must be an http or https address', 'write the full address, or leave href out to show the text only');
      ok(it.badge === undefined || text(it.badge), `${at}.badge`, 'must be a non-empty string', 'write a word or two, or omit it');
      ok(it.tone === undefined || TONES.includes(it.tone), `${at}.tone`, `unknown tone "${it.tone}"`, `use one of ${TONES.join(', ')} or omit it`);
    });
  });
}

export function checkInfo(s, ok) {
  checkSections(s.info, '$.info', ok);
  for (const key of ['nodes', 'links', 'groups', 'stories', 'steps']) (Array.isArray(s[key]) ? s[key] : []).forEach((x, i) => {
    checkSections(x.info, `$.${key}[${i}].info`, ok);
    if (key === 'links' || key === 'groups') ok(x.about === undefined || text(x.about), `$.${key}[${i}].about`, 'must be a non-empty string', 'write a short sentence for about, or omit it');
  });
}
