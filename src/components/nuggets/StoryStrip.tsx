/**
 * Purpose:
 *   The small "From README to release" strip at the bottom left. It lists the six
 *   (i) topics and highlights the one for the current screen, or the pop-up that is open.
 *
 * Dependencies:
 *   - src/config/nuggets.ts, InfoNugget's window event
 *
 * Used by:
 *   src/pages/Index.tsx (one line)
 *
 * Changes:
 *   2026-12-03: Initial. Display only; it is pointer-events-none so it can never block a control.
 *   2026-12-14: Hides itself at the bottom of the page so it does not cover the footer.
 */
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { NUGGETS, NUGGET_ORDER, STORY_TITLE, type NuggetId } from '@/config/nuggets';
import { NUGGET_EVENT } from './InfoNugget';

const STEP_TO_ID: Record<string, NuggetId | null> = {
  hero: 'welcome',
  mdr: 'explanation',
  name: null,
  photo: 'image',
  results: 'results',
  hood: 'hood',
};

export function StoryStrip({ currentStep, hidden }: { currentStep: string; hidden?: boolean }) {
  const [openId, setOpenId] = useState<NuggetId | null>(null);
  const [atBottom, setAtBottom] = useState(false);
  // Step aside when the page is scrolled to the footer, so the copyright line stays readable.
  useEffect(() => {
    const check = () => setAtBottom(window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 140);
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => { window.removeEventListener('scroll', check); window.removeEventListener('resize', check); };
  }, []);
  useEffect(() => {
    const h = (e: Event) => setOpenId((e as CustomEvent<NuggetId | null>).detail ?? null);
    window.addEventListener(NUGGET_EVENT, h);
    return () => window.removeEventListener(NUGGET_EVENT, h);
  }, []);
  if (hidden || atBottom) return null;
  const active = openId ?? STEP_TO_ID[currentStep] ?? null;
  return (
    <div
      aria-label={STORY_TITLE}
      className="pointer-events-none fixed bottom-3 left-3 z-[65] hidden max-w-[min(34rem,calc(100vw-1.5rem))] flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-primary/20 bg-background/90 px-3 py-2 text-[11px] shadow-soft backdrop-blur sm:flex"
    >
      <b className="mr-1 uppercase tracking-wider text-[10px] text-muted-foreground">{STORY_TITLE}</b>
      {NUGGET_ORDER.map((id) => (
        <span
          key={id}
          aria-current={active === id ? 'step' : undefined}
          className={cn(
            'rounded-full px-2 py-0.5',
            active === id ? 'bg-primary/15 font-bold text-primary ring-1 ring-primary/40' : 'text-muted-foreground',
          )}
        >
          {NUGGETS[id].tag}
        </span>
      ))}
    </div>
  );
}
