export type PDFRun = { text: string; x: number; y: number; width: number; height: number; monospace: boolean };
export type PDFStructuredRegion = { type: 'code' | 'equation'; text: string; runs: PDFRun[] };

/** Conservative recognition only. Preserve the PDF's glyphs and spacing by cropping identified regions. */
export function findStructuredRegions(runs: PDFRun[]): PDFStructuredRegion[] {
  const sorted = [...runs].sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: PDFRun[][] = [];
  for (const run of sorted) {
    const last = rows.at(-1);
    if (last && Math.abs(run.y - last[0].y) < Math.min(run.height, last[0].height) * .4) last.push(run);
    else rows.push([run]);
  }
  const regions: PDFStructuredRegion[] = [];
  let previousKind = '';
  let previousBottom = 0;
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    const text = row.map(r => r.text).join(' ').trim();
    const letters = text.match(/[a-zA-Z]+/g) || [];
    const code = row.every(r => r.monospace);
    const equation = !code && /[=≈≃≡≤≥∑∫√∞∂∇∏±^]/u.test(text)
      && !/[^\p{L}\p{N}\s=≈≃≡≤≥∑∫√∞∂∇∏±^+\-*/(){}\[\]_|.,:<>!→]/u.test(text)
      && letters.every(word => word.length <= 2 || /^(sin|cos|tan|log|exp|lim)$/i.test(word));
    const kind = code ? 'code' : equation ? 'equation' : '';
    const height = Math.max(...row.map(r => r.height));
    const last = regions.at(-1);
    // Consecutive equations remain separate. Only adjacent code lines form one block.
    if (kind === 'code' && previousKind === kind && last && row[0].y - previousBottom < height * 1.6) {
      last.runs.push(...row); last.text += '\n' + text;
    } else if (kind) regions.push({ type: kind, text, runs: [...row] });
    previousKind = kind;
    previousBottom = Math.max(...row.map(r => r.y + r.height));
  }
  return regions;
}
