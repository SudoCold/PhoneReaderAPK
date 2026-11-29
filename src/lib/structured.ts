import { Marked } from 'marked';

const escapeHTML = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Recognize explicit math notation without interpreting currency or code as equations. */
export function mathAtStart(source: string): { raw: string; text: string } | undefined {
  const pair = source.startsWith('$$') ? ['$$', '$$']
    : source.startsWith('\\[') ? ['\\[', '\\]']
      : source.startsWith('\\(') ? ['\\(', '\\)']
        : source.startsWith('$') && !/\s/.test(source[1] || ' ') ? ['$', '$'] : undefined;
  if (!pair) return;
  const [open, close] = pair;
  for (let end = open.length; end < source.length; end++) {
    if (!source.startsWith(close, end)) continue;
    // A delimiter preceded by an odd number of backslashes is escaped.
    let slashes = 0;
    for (let i = end - 1; i >= 0 && source[i] === '\\'; i--) slashes++;
    if (slashes % 2) continue;
    const text = source.slice(open.length, end);
    if (open === '$' && (/\n/.test(text) || /\s$/.test(text) || /\d/.test(source[end + 1] || ''))) return;
    if (!text.trim()) return;
    return { raw: source.slice(0, end + close.length), text: text.trim() };
  }
}

export const richMarkdown = new Marked({
  extensions: [{
    name: 'originDisplayEquation', level: 'block',
    start: source => source.search(/(?:^|\n) {0,3}(?:\$\$|\\\[)/),
    tokenizer(source) {
      const leading = /^ {0,3}/.exec(source)![0];
      const value = source.slice(leading.length);
      if (!value.startsWith('$$') && !value.startsWith('\\[')) return;
      const equation = mathAtStart(value);
      if (equation) return { type: 'originDisplayEquation', raw: leading + equation.raw, text: equation.text };
    },
    renderer: token => `<origin-equation>${escapeHTML(token.text)}</origin-equation>`,
  }, {
    name: 'originEquation', level: 'inline',
    start: source => source.search(/\$|\\[[(]/),
    tokenizer(source) {
      const equation = mathAtStart(source);
      if (equation) return { type: 'originEquation', ...equation };
    },
    renderer: token => `<origin-equation>${escapeHTML(token.text)}</origin-equation>`,
  }],
});
