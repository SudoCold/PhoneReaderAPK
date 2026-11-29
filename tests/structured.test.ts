import { describe, expect, it } from 'vitest';
import { mathAtStart, richMarkdown } from '../src/lib/structured';

describe('code and equation recognition', () => {
  it('recognizes common inline and display math delimiters', () => {
    for (const source of ['$x^2$', '$2x + 1$', '$$\\frac{a}{b}$$', '\\[a + b = c\\]', '\\(E=mc^2\\)']) {
      expect(mathAtStart(source)?.raw).toBe(source);
      expect(richMarkdown.parse(source)).toContain('<origin-equation>');
    }
  });
  it('preserves multiline display equations including blank lines and markdown characters', () => {
    const source = '$$\n\\begin{aligned}\na_1 &= b_2 \\\\\n\nc &= d\n\\end{aligned}\n$$';
    const html = richMarkdown.parse(source) as string;
    expect(html.match(/<origin-equation>/g)).toHaveLength(1);
    expect(html).toContain('a_1 &amp;= b_2');
    expect(html).not.toContain('<em>');
  });
  it('keeps code literal, including math-like strings and HTML', () => {
    const html = richMarkdown.parse('```js\nconst cost = "$20";\n  const math = "$$x$$";\n  console.log("<script>");\n```') as string;
    expect(html).toContain('language-js');
    expect(html).toContain('  const math = &quot;$$x$$&quot;');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<origin-equation>');
    expect(richMarkdown.parse('Use `$$x$$` here.')).not.toContain('<origin-equation>');
  });
  it('leaves currency, escaped dollars and unmatched delimiters as prose', () => {
    for (const source of ['It costs $5 and $10.', 'A $20 bill.', '\\$x\\$', '$$unfinished', '\\[unfinished', '$ spaced $']) {
      expect(richMarkdown.parse(source)).not.toContain('<origin-equation>');
    }
  });
  it('separates adjacent equations and retains surrounding prose', () => {
    const html = richMarkdown.parse('Before $x=1$ $y=2$ after.') as string;
    expect(html.match(/<origin-equation>/g)).toHaveLength(2);
    expect(html).toContain('Before');
    expect(html).toContain('after.');
  });
});
