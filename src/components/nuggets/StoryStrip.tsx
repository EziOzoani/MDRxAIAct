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
 *   2026-12-22: i18n. Strip title and step tags come from t().
 *   2026-12-03: Initial. Display only; it is pointer-events-none so it can never block a control.
 */
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { NUGGETS, NUGGET_ORDER, STORY_TITLE_KEY, type NuggetId } from '@/config/nuggets';
import { NUGGET_EVENT } from './InfoNugget';
import { useI18n } from '@/i18n/LanguageContext';

const STEP_TO_ID: Record<string, NuggetId | null> = {
  hero: 'welcome',
  mdr: 'explanation',
  name: null,
  photo: 'image',
  results: 'results',
  hood: 'hood',
};

export function StoryStrip({ currentStep, hidden }: { currentStep: string; hidden?: boolean }) {
  const { t } = useI18n();
  const [openId, setOpenId] = useState<NuggetId | null>(null);
  useEffect(() => {
    const h = (e: Event) => setOpenId((e as CustomEvent<NuggetId | null>).detail ?? null);
    window.addEventListener(NUGGET_EVENT, h);
    return () => window.removeEventListener(NUGGET_EVENT, h);
  }, []);
  if (hidden) return null;
  const active = openId ?? STEP_TO_ID[currentStep] ?? null;
  return (
    <div
      aria-label={t(STORY_TITLE_KEY)}
      className="pointer-events-none fixed bottom-3 left-3 z-[65] hidden max-w-[min(34rem,calc(100vw-1.5rem))] flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-primary/20 bg-background/90 px-3 py-2 text-[11px] shadow-soft backdrop-blur sm:flex"
    >
      <b className="mr-1 uppercase tracking-wider text-[10px] text-muted-foreground">{t(STORY_TITLE_KEY)}</b>
      {NUGGET_ORDER.map((id) => (
        <span
          key={id}
          aria-current={active === id ? 'step' : undefined}
          className={cn(
            'rounded-full px-2 py-0.5',
            active === id ? 'bg-primary/15 font-bold text-primary ring-1 ring-primary/40' : 'text-muted-foreground',
          )}
        >
          {t(NUGGETS[id].tag)}
        </span>
      ))}
    </div>
  );
}
