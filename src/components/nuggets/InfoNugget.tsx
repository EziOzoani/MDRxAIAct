/**
 * Purpose:
 *   A small glowing (i) button that opens a pop-up note (see src/config/nuggets.ts).
 *   The pop-up is portalled to <body> so it sits above the tile overlays and the
 *   persistent bear, and is positioned from the button with a pointer arrow.
 *
 * Dependencies:
 *   - src/config/nuggets.ts (the text)
 *   - react-dom (portal), framer-motion is not needed here
 *
 * Used by:
 *   HeroSection, MDRExplanationSection, PhotoCaptureSection, ResultsSection,
 *   Tile1Data, Tile3Model (one insert each)
 *
 * Changes:
 *   2026-12-22: i18n. Text comes from resolveNugget(id, t); labels use t(); EUR-Lex links follow the language.
 *   2026-12-04: Food for thought shown first; notes can carry a takeaway and hide the tag pill.
 *   2026-12-03: Initial. Additive only: it reads nothing from, and writes nothing to, app state.
 *   It announces which pop-up is open through a window event so StoryStrip can
 *   highlight the matching step.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';
import { resolveNugget, sourceLinks, type NuggetId } from '@/config/nuggets';
import { useI18n } from '@/i18n/LanguageContext';

export const NUGGET_EVENT = 'info-nugget-open';

const BASE = import.meta.env.BASE_URL;
const BEAR_IDEA = `${BASE}images/no_background/doctor_bear_idea_no_background.png`;
const BEAR_THINK = `${BASE}images/no_background/doctor_bear_thinking_no_background.png`;
const BEAR_HANDSTAND = `${BASE}images/no_background/doctor_bear_handstand_nobackground.png`;

const MARGIN = 8;
const GAP = 14;
const LARGE_BEAR_W = 170;

/** "AI Act Art. 6(1), 11(2); MDR Annex IX 4.10 (class III)" -> links to the official texts. */
/** German style for the citation text: 'Art. 6(1)' -> 'Art. 6 Abs. 1', 'Annex' -> 'Anhang', 'AI Act' -> 'KI-Verordnung'. */
function deCite(text: string, law: string): string {
  const def = law === 'MDR' ? /^(Art\. )?(2)\((\d+)\)/ : law === 'AI Act' ? /^(Art\. )?(3)\((\d+)\)/ : null;
  let t = text.replace(/^Annex /, 'Anhang ');
  if (def) t = t.replace(def, (_m, art, n, d) => `${art ?? ''}${n} Nr. ${d}`);
  return t
    .replace(/\((\d+)\)/g, ' Abs. $1')
    .replace(/-\(([a-z])\)/g, '\u2013$1')
    .replace(/\(([a-z])\)/g, ' Buchst. $1')
    .replace(/\(([ivx]{2,})\)/g, ' Ziff. $1');
}
const DE_SUFFIX: Record<string, string> = {
  '(as amended)': '(in der geänderten Fassung)',
  '(class III and some IIb)': '(Klasse III und einige IIb)',
};

function renderWhere(where: string, links: ReturnType<typeof sourceLinks>, lang: 'en' | 'de' = 'en'): ReactNode {
  const segs = where.split(/;\s*/);
  return segs.map((seg, i) => {
    const m = seg.match(/^(AI Act|MDR|MDCG 2025-6)\s*(.*)$/);
    const sep = i > 0 ? '; ' : '';
    if (!m) return <span key={i}>{sep}{seg}</span>;
    const url = links[m[1] as keyof typeof links];
    if (m[1] === 'MDCG 2025-6') {
      return (
        <span key={i}>{sep}<a href={url} target="_blank" rel="noopener noreferrer" className="underline decoration-primary/50 underline-offset-2 hover:text-primary">{seg}</a></span>
      );
    }
    const items = m[2].split(/,\s*/);
    return (
      <span key={i}>
        {sep}{lang === 'de' && m[1] === 'AI Act' ? 'KI-Verordnung' : m[1]}{' '}
        {items.map((it, j) => {
          const k = it.indexOf(' (');
          const a0 = k > 0 ? it.slice(0, k) : it;
          const b0 = k > 0 ? it.slice(k) : '';
          const a = lang === 'de' ? deCite(a0, m[1]) : a0;
          const b = lang === 'de' ? (DE_SUFFIX[b0.trim()] ? ' ' + DE_SUFFIX[b0.trim()] : b0) : b0;
          return (
            <span key={j}>
              {j > 0 ? ', ' : ''}
              <a href={url} target="_blank" rel="noopener noreferrer" className="underline decoration-primary/50 underline-offset-2 hover:text-primary">{a}</a>
              {b}
            </span>
          );
        })}
      </span>
    );
  });
}

interface Pos { left: number; top: number; arrowX: number; arrowOnTop: boolean; width: number }

export function InfoNugget({ id, className }: { id: NuggetId; className?: string }) {
  const { t, lang } = useI18n();
  const nugget = resolveNugget(id, t);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Pos | null>(null);
  const [bigBear, setBigBear] = useState<{ x: number; y: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    window.dispatchEvent(new CustomEvent(NUGGET_EVENT, { detail: null }));
    btnRef.current?.focus({ preventScroll: true });
  }, []);

  const place = useCallback(() => {
    const btn = btnRef.current;
    const pop = popRef.current;
    if (!btn || !pop) return;
    const r = btn.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(560, vw - MARGIN * 2);
    // Measure at the final width, otherwise narrow screens get a too-short height on the first pass.
    pop.style.width = `${width}px`;
    const h = pop.offsetHeight;
    const cx = r.left + r.width / 2;
    const left = Math.min(Math.max(cx - 56, MARGIN), vw - width - MARGIN);
    const below = r.bottom + GAP;
    const above = r.top - GAP - h;
    let top: number;
    let arrowOnTop = true;
    if (below + h <= vh - MARGIN) top = below;
    else if (above >= MARGIN) { top = above; arrowOnTop = false; }
    else { top = Math.max(MARGIN, vh - h - MARGIN); arrowOnTop = false; }
    setPos({ left, top, arrowX: Math.min(Math.max(cx - left - 7, 18), width - 32), arrowOnTop, width });

    // Large bear only on the photo screen. Try a few spots around the pop-up and
    // use the first one that is on screen and does not sit on anything clickable.
    let found: { x: number; y: number } | null = null;
    if (id === 'image' && vw >= 900) {
      const cands = [
        { x: -LARGE_BEAR_W, y: h - LARGE_BEAR_W },            // left of the pop-up, bottom aligned
        { x: width - LARGE_BEAR_W - 70, y: -LARGE_BEAR_W + 12 }, // standing on the pop-up's top edge, right side
        { x: width, y: h - LARGE_BEAR_W },                     // right of the pop-up
      ];
      for (const c of cands) {
        const ax = left + c.x;
        const ay = top + c.y;
        if (ax < MARGIN || ay < MARGIN || ax + LARGE_BEAR_W > vw - MARGIN || ay + LARGE_BEAR_W > vh - MARGIN) continue;
        let clear = true;
        for (const fx of [0.15, 0.5, 0.85]) {
          for (const fy of [0.15, 0.5, 0.85]) {
            const els = document.elementsFromPoint(ax + LARGE_BEAR_W * fx, ay + LARGE_BEAR_W * fy);
            if (els.some((el) => el !== pop && !pop.contains(el) && el.closest('button, a, input, textarea, select, [role="button"]'))) clear = false;
          }
        }
        if (clear) { found = c; break; }
      }
    }
    setBigBear(found);
  }, [id]);

  useLayoutEffect(() => {
    if (!open) return;
    place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); }
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (popRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      close();
    };
    const onMove = () => place();
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerdown', onDown, true);
    window.addEventListener('resize', onMove);
    window.addEventListener('scroll', onMove, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('resize', onMove);
      window.removeEventListener('scroll', onMove, true);
    };
  }, [open, close, place]);

  // Closing because the page changed under it (button unmounted) must also clear the strip.
  useEffect(() => () => { window.dispatchEvent(new CustomEvent(NUGGET_EVENT, { detail: null })); }, []);

  const toggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (open) { close(); return; }
    setOpen(true);
    window.dispatchEvent(new CustomEvent(NUGGET_EVENT, { detail: id }));
  };

  const smallBear = nugget.kind === 'note' ? BEAR_IDEA : id === 'results' ? BEAR_THINK : id === 'confirm' ? BEAR_HANDSTAND : BEAR_IDEA;

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        aria-label={t('nuggets.moreInfo', { tag: nugget.tag })}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          'info-nugget-btn relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-primary bg-white text-primary align-middle',
          'font-serif text-sm font-bold italic leading-none transition-colors hover:bg-primary hover:text-primary-foreground',
          'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary/50',
          className,
        )}
      >
        i
      </button>
      {open && createPortal(
        <div
          ref={popRef}
          role="dialog"
          aria-label={nugget.tag}
          onClick={(e) => e.stopPropagation()}
          style={{ position: 'fixed', zIndex: 2000, left: pos?.left ?? 0, top: pos?.top ?? 0, width: pos?.width ?? 560, visibility: pos ? 'visible' : 'hidden' }}
          className="rounded-2xl border-2 border-primary/25 bg-background px-5 pb-4 pt-4 text-base leading-snug text-foreground shadow-2xl"
        >
          {pos && (
            <span
              aria-hidden="true"
              style={{ left: pos.arrowX, [pos.arrowOnTop ? 'top' : 'bottom']: -9 }}
              className={cn(
                'absolute h-[14px] w-[14px] rotate-45 bg-background border-primary/25',
                pos.arrowOnTop ? 'border-l-2 border-t-2' : 'border-b-2 border-r-2',
              )}
            />
          )}
          {bigBear && (
            <img src={BEAR_IDEA} alt="" aria-hidden="true" draggable={false}
              style={{ position: 'absolute', left: bigBear.x, top: bigBear.y, width: LARGE_BEAR_W, pointerEvents: 'none' }}
              className="drop-shadow-lg" />
          )}
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label={t('nuggets.close')}
            className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-muted text-sm hover:bg-muted/70"
          >
            &#10005;
          </button>
          {!(nugget.kind === 'note' && nugget.hideTag) && (
            <span className="inline-block rounded-full border border-primary/30 bg-primary/10 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-primary">
              {nugget.tag}
            </span>
          )}
          {nugget.kind === 'note' ? (
            <div className="pr-6">
              {nugget.takeaway && (
                <div className={cn('flex items-start gap-3', !nugget.hideTag && 'mt-3')}>
                  {!nugget.text && !bigBear && <img src={smallBear} alt="" aria-hidden="true" className="h-14 w-auto shrink-0" />}
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{t('nuggets.label.foodForThought')}</p>
                    <p>{nugget.takeaway}</p>
                  </div>
                </div>
              )}
              {nugget.text && (
                <div className="mt-3 flex items-start gap-3">
                  {!bigBear && <img src={smallBear} alt="" aria-hidden="true" className="h-14 w-auto shrink-0" />}
                  <p>{nugget.text}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="pr-1">
              <div className="mt-2 flex items-start gap-3 pr-8">
                <img src={smallBear} alt="" aria-hidden="true" className="h-12 w-auto shrink-0" />
                <h3 className="text-lg font-bold leading-tight">{nugget.question}</h3>
              </div>
              <dl className="mt-3 space-y-2">
                {([
                  [t('nuggets.label.foodForThought'), nugget.takeaway],
                  [t('nuggets.label.have'), nugget.have],
                  [t('nuggets.label.adds'), nugget.adds],
                  [t('nuggets.label.know'), nugget.know],
                ] as const).map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
          <p className="mt-3 border-t border-primary/15 pt-2 text-sm text-muted-foreground">
            {t('nuggets.label.where')} {renderWhere(nugget.where, sourceLinks(lang), lang)}
          </p>
        </div>,
        document.body,
      )}
    </>
  );
}
