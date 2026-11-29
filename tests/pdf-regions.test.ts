import { describe, expect, it } from 'vitest';
import { findStructuredRegions, type PDFRun } from '../src/lib/pdf-regions';

const run = (text: string, y: number, monospace = false, x = 40): PDFRun => ({ text, y, monospace, x, width: 200, height: 16 });
describe('PDF structured regions', () => {
  it('groups consecutive code lines, preserves individual equations, and excludes prose', () => {
    const regions = findStructuredRegions([
      run('Before code', 20), run('function sum(a, b) {', 60, true), run('return a + b;', 80, true), run('}', 100, true),
      run('After code', 140), run('E = mc^2', 180), run('a + b = c', 210), run('The answer is x = 2.', 250),
    ]);
    expect(regions.map(region => region.type)).toEqual(['code', 'equation', 'equation']);
    expect(regions[0].text).toBe('function sum(a, b) {\nreturn a + b;\n}');
  });
  it('does not combine code across prose or large gaps, and leaves mixed prose rows alone', () => {
    expect(findStructuredRegions([run('one()', 20, true), run('Explanation', 50), run('two()', 80, true), run('three()', 180, true)])).toHaveLength(3);
    expect(findStructuredRegions([run('Inline', 20), run('code()', 20, true, 200)])).toEqual([]);
  });
});
