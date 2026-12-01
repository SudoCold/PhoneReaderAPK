import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, ChevronDown, ChevronUp, Expand, RotateCcw, SlidersHorizontal, X, ZoomIn } from 'lucide-react';
import { makeSteps, stepAtOffset, type Reading, type Settings } from '../lib/model';
import { Preferences } from './Preferences';
import { Dialog } from './Dialog';
import { BlockVisual } from './BlockVisual';

export function Reader({ reading, settings, onSettings, onClose, onProgress }: { reading: Reading; settings: Settings; onSettings: (settings: Settings) => void; onClose: () => void; onProgress: (id: string, offset: number, completed: boolean) => void }) {
  const steps = useMemo(() => makeSteps(reading.blocks, settings.words), [reading.blocks, settings.words]);
  const [offset, setOffset] = useState(reading.completed ? 0 : reading.position);
  const [finished, setFinished] = useState(false);
  const [preferences, setPreferences] = useState(false);
  const [showPosition, setShowPosition] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [zoomLimit, setZoomLimit] = useState(8);
  const [failedImage, setFailedImage] = useState('');
  const contentRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLParagraphElement>(null);
  const index = stepAtOffset(steps, offset);
  const step = steps[index];
  // Fit this one chunk to the available phone screen. Never turn it into a scrolling page.
  useLayoutEffect(() => {
    if (step?.type !== 'text') return;
    const container = contentRef.current;
    const words = wordsRef.current;
    if (!container || !words) return;
    let alive = true;
    const fit = () => {
      if (!alive) return;
      const css = getComputedStyle(container);
      const height = container.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom);
      const width = container.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
      if (height <= 0 || width <= 0) return;
      const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
      let size = settings.fontSize * rootSize / 16;
      words.style.fontSize = `${size}px`;
      while (size > 16 && (words.scrollHeight > height + 1 || words.scrollWidth > width + 1)) {
        size -= 1;
        words.style.fontSize = `${size}px`;
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(container);
    void document.fonts.ready.then(fit);
    return () => { alive = false; observer.disconnect(); };
  }, [step, settings.fontSize, settings.font, finished]);
  const move = useCallback((direction: 1 | -1) => {
    if (finished && direction === -1) { setFinished(false); return; }
    const nextIndex = stepAtOffset(steps, offset) + direction;
    if (nextIndex >= steps.length) { setFinished(true); return; }
    setOffset(steps[Math.max(0, nextIndex)]?.offset ?? 0);
  }, [finished, offset, steps]);

  useEffect(() => { onProgress(reading.id, finished ? (steps.at(-1)?.endOffset ?? 0) : offset, finished); }, [offset, finished, onProgress, reading.id, steps]);
  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (preferences || expanded || event.altKey || event.ctrlKey || event.metaKey || (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,button'))) return;
      if (event.key === 'ArrowRight') { event.preventDefault(); move(1); }
      if (event.key === 'ArrowLeft') { event.preventDefault(); move(-1); }
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [move, expanded, preferences, onClose]);

  const progress = finished ? 100 : Math.round(index / steps.length * 100);
  return <main className="reader-screen">
    <h1 className="sr-only">{reading.title}</h1>
    <header className="reader-header"><button className="icon-button" aria-label="Back to library" onClick={onClose}><ArrowLeft size={22} /></button><button className="reader-settings" aria-label="Reading preferences" onClick={() => setPreferences(true)}><span>{settings.words} words</span><SlidersHorizontal size={19} /></button></header>
    <div className="reader-progress" role="progressbar" aria-label="Reading progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><div style={{ width: `${progress}%` }} /></div>
    {finished ? <section className="finished-screen"><span className="finished-mark"><Check size={32} /></span><span className="eyebrow">A MOMENT WELL SPENT</span><h2>One read.<br />A little richer.</h2><p>You’ve reached the end of <strong>{reading.title}</strong>.</p><button className="button primary" onClick={onClose}>Back to my library <BookOpen size={18} /></button><button className="button text-button" onClick={() => { setOffset(0); setFinished(false); }}><RotateCcw size={16} /> Read again</button><button className="button text-button" onClick={() => move(-1)}><ArrowLeft size={16} /> Back to last step</button></section> : <>
      <section className={`reading-stage ${step?.type === 'image' ? 'image-stage' : ''}`} aria-label="Tap left to go back; tap right to continue">
        <div ref={contentRef} className="reading-content" aria-live="polite" aria-atomic="true">
          {step?.type === 'text' ? <p ref={wordsRef} className={`reading-words ${settings.font === 'sans' ? 'font-sans' : ''}`} style={{ fontSize: `${settings.fontSize / 16}rem` }}>{step.text}</p> : step?.type === 'image' ? <figure className="reading-figure">{failedImage === step.src ? <p className="image-failure">This image is unavailable.<br />You can continue to the next step.</p> : <img src={step.src} alt={step.alt} onError={() => setFailedImage(step.src)} />}<figcaption>{step.alt}</figcaption></figure> : (step?.type === 'code' || step?.type === 'equation') && <BlockVisual block={step} />}
        </div>
        <div className="tap-zones"><button data-testid="previous-zone" className="tap-zone previous-zone" aria-label="Previous words, image, code or equation" disabled={index === 0} onClick={() => move(-1)} /><button data-testid="next-zone" className="tap-zone next-zone" aria-label="Next words, image, code or equation" onClick={() => move(1)} /></div>
      </section>
      <footer className="reader-footer">
        <div className="reader-footer-controls">
          <button className="icon-button reader-position-toggle" aria-label={showPosition ? 'Hide reading details' : 'Show reading details'} aria-expanded={showPosition} aria-controls="reader-position" onClick={() => setShowPosition(show => !show)}>
            {showPosition ? <ChevronDown size={22} aria-hidden="true" /> : <ChevronUp size={22} aria-hidden="true" />}
          </button>
          {step && step.type !== 'text' && <button className="reader-image-button" onClick={() => { setZoom(1); setExpanded(true); }} disabled={step.type === 'image' && failedImage === step.src}><Expand size={18} aria-hidden="true" /> View {step.type}</button>}
        </div>
        <div id="reader-position" className="reader-position" hidden={!showPosition}><span aria-label={`Step ${index + 1} of ${steps.length}`}>{String(index + 1).padStart(2, '0')} <span className="muted">/ {String(steps.length).padStart(2, '0')}</span></span>{step?.page && <span className="muted">Page {step.page}</span>}<span className="muted">{progress}%</span></div>
      </footer>
    </>}
    {preferences && <Dialog title="Find your rhythm." onClose={() => setPreferences(false)}><Preferences settings={settings} onChange={onSettings} compact /><button className="button primary full" onClick={() => setPreferences(false)}>Back to reading <ArrowRight size={18} /></button></Dialog>}
    {expanded && step?.type === 'image' && <Dialog title="A closer look." onClose={() => setExpanded(false)} wide><div className="image-zoom"><img src={step.src} alt={step.alt} style={{ width: `${zoom * 100}%`, maxWidth: 'none' }} /></div><p className="image-caption">{step.alt}</p><label className="zoom-control"><ZoomIn size={20} /><span>Zoom</span><input type="range" aria-label="Zoom" min="1" max="3" step="0.25" value={zoom} onChange={event => setZoom(+event.target.value)} /><span>{Math.round(zoom * 100)}%</span></label><button className="button secondary full" onClick={() => setExpanded(false)}><X size={18} /> Return to reading</button></Dialog>}
    {expanded && (step?.type === 'code' || step?.type === 'equation') && <Dialog title={step.type === 'code' ? `Code${step.language ? ` · ${step.language}` : ''}` : 'Equation'} onClose={() => setExpanded(false)} fullScreen>
      <BlockVisual block={step} zoom={zoom} onZoom={setZoom} onZoomLimit={setZoomLimit} />
      <div className="block-zoom-controls"><label className="zoom-control"><ZoomIn size={20} aria-hidden="true" /><span>Zoom</span><input type="range" aria-label="Zoom" min="1" max={zoomLimit} step="0.01" value={zoom} onChange={event => setZoom(+event.target.value)} /><span>{Math.round(zoom * 100)}%</span></label><button className="button secondary" onClick={() => setZoom(1)}>Fit</button></div>
    </Dialog>}
  </main>;
}
