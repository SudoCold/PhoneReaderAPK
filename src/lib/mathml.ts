const tags = new Set('math mrow mstyle merror ms mi mn mo mfrac msqrt mroot msub msup msubsup munder mover munderover mtable mtr mtd mtext mspace mfenced menclose mpadded mphantom mmultiscripts mprescripts none'.split(' '));
const attributes = new Set('display mathvariant stretchy fence separator accent accentunder movablelimits symmetric largeop columnalign rowalign columnspan rowspan open close separators linethickness notation'.split(' '));

/** Rebuild native MathML from presentation elements only; no scripts, links, styles or events. */
export function safeMathML(source: string): string {
  const parsed = new DOMParser().parseFromString(source, 'text/html');
  const root = document.createElementNS('http://www.w3.org/1998/Math/MathML', 'math');
  root.setAttribute('display', 'block');
  function copy(node: Node, parent: Element) {
    if (node.nodeType === Node.TEXT_NODE) { parent.appendChild(document.createTextNode(node.textContent || '')); return; }
    if (!(node instanceof Element)) return;
    if (node.localName === 'semantics') { for (const child of node.childNodes) copy(child, parent); return; }
    if (!tags.has(node.localName)) return;
    const target = document.createElementNS('http://www.w3.org/1998/Math/MathML', node.localName);
    for (const attr of node.attributes) if (attributes.has(attr.name)) target.setAttribute(attr.name, attr.value);
    for (const child of node.childNodes) copy(child, target);
    parent.appendChild(target);
  }
  const math = parsed.querySelector('math');
  if (math) for (const child of math.childNodes) copy(child, root);
  return root.outerHTML;
}
