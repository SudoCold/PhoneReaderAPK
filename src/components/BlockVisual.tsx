import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import type { CodeBlock, EquationBlock } from '../lib/model';
import { safeMathML } from '../lib/mathml';

type VisualBlock = CodeBlock | EquationBlock;

/** Fit complete blocks first; enlargement never reflows code or splits an equation. */
export function BlockVisual({ block, zoom = 1, onZoom, onZoomLimit }: { block: VisualBlock; zoom?: number; onZoom?: (zoom: number) => void; onZoomLimit?: (limit: number) => void }) {
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const [bounds, setBounds] = useState({ width: 1, height: 1, contentWidth: 1, contentHeight: 1 });
  const math = useMemo(() => {
    if (block.type !== 'equation' || block.src) return null;
    if (block.format === 'mathml') return { html: safeMathML(block.text) };
    try {
      return { html: katex.renderToString(block.text, { displayMode: true, throwOnError: true, trust: false, strict: 'ignore', maxSize: 20, maxExpand: 1000 }) };
    } catch { return { error: true }; }
  }, [block]);

  useLayoutEffect(() => {
    const outer = viewport.current!, inner = content.current!;
    let alive = true;
    const measure = () => {
      if (!alive) return;
      setBounds({ width: Math.max(1, outer.clientWidth - 32), height: Math.max(1, outer.clientHeight - 32), contentWidth: inner.offsetWidth, contentHeight: inner.offsetHeight });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(outer); observer.observe(inner);
    void document.fonts.ready.then(measure);
    return () => { alive = false; observer.disconnect(); };
  }, [block]);
  useEffect(() => { if (zoom === 1) viewport.current?.scrollTo(0, 0); }, [zoom, block]);

  const fit = Math.min(1, bounds.width / Math.max(1, bounds.contentWidth), bounds.height / Math.max(1, bounds.contentHeight));
  // Even very long files can be enlarged to three times their original type size.
  const maxZoom = Math.max(8, Math.ceil(3 / fit));
  useEffect(() => { onZoomLimit?.(maxZoom); }, [maxZoom, onZoomLimit]);
  const scale = fit * zoom;
  const width = Math.max(bounds.width, bounds.contentWidth * scale);
  const height = Math.max(bounds.height, bounds.contentHeight * scale);
  const distance = () => { const [a, b] = [...pointers.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  function down(event: PointerEvent<HTMLDivElement>) {
    if (!onZoom || event.button !== 0) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (pointers.current.size === 2) pinch.current = { distance: distance(), zoom };
  }
  function drag(event: PointerEvent<HTMLDivElement>) {
    const previous = pointers.current.get(event.pointerId);
    if (!onZoom || !previous) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2 && pinch.current) onZoom(Math.max(1, Math.min(maxZoom, pinch.current.zoom * distance() / Math.max(1, pinch.current.distance))));
    else if (pointers.current.size === 1) {
      event.currentTarget.scrollLeft -= event.clientX - previous.x;
      event.currentTarget.scrollTop -= event.clientY - previous.y;
    }
  }
  function up(event: PointerEvent<HTMLDivElement>) { pointers.current.delete(event.pointerId); pinch.current = null; }

  return <div ref={viewport} className={`block-viewport ${onZoom ? 'block-interactive' : ''}`} tabIndex={onZoom ? 0 : undefined}
    role={onZoom ? 'region' : undefined} aria-label={onZoom ? `${block.type === 'code' ? 'Code' : 'Equation'} zoom and pan area` : undefined}
    onPointerDown={down} onPointerMove={drag} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}>
    <div className="block-frame" style={{ width, height }}>
      <div ref={content} className={`block-visual ${block.type}-visual`} style={{ transform: `scale(${scale})`, left: (width - bounds.contentWidth * scale) / 2, top: (height - bounds.contentHeight * scale) / 2 }}>
        {block.src ? <img src={block.src} alt={block.text} /> : block.type === 'code' ? <pre><code>{block.text}</code></pre>
          : math && 'html' in math ? <div dangerouslySetInnerHTML={{ __html: math.html! }} />
            : <div className="equation-fallback"><p>Equation source</p><pre>{block.text}</pre></div>}
      </div>
    </div>
  </div>;
}
