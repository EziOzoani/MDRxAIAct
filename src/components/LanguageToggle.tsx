/**
 * Purpose:
 *   The EN | DE switch, fixed at the top right of every screen.
 *
 * Dependencies:
 *   - src/i18n/LanguageContext.tsx
 *
 * Used by:
 *   src/pages/Index.tsx
 *
 * Changes:
 *   2026-12-22: Initial.
 */
import { cn } from '@/lib/utils';
import { useI18n, type Lang } from '@/i18n/LanguageContext';

export function LanguageToggle() {
  const { lang, setLang } = useI18n();
  const opts: { id: Lang; label: string; aria: string }[] = [
    { id: 'en', label: 'EN', aria: 'English' },
    { id: 'de', label: 'DE', aria: 'Deutsch' },
  ];
  return (
    <div
      role="group"
      aria-label="Language / Sprache"
      className="fixed left-3 top-[84px] z-[55] flex overflow-hidden rounded-full border border-primary/30 bg-background/90 text-xs font-bold shadow-soft backdrop-blur"
    >
      {opts.map((o) => (
        <button
          key={o.id}
          type="button"
          lang={o.id}
          aria-label={o.aria}
          aria-pressed={lang === o.id}
          onClick={() => setLang(o.id)}
          className={cn(
            'px-3 py-1.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary',
            lang === o.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-primary/10',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
