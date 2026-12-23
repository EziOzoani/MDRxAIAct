/**
 * Purpose:
 *   The language switch (English or German) for the whole demo: a React context that
 *   holds the current language, remembers it, and gives components t() for plain text
 *   and tRich() for text with a little inline markup (<b>..</b>, <a>..</a>).
 *
 * Dependencies:
 *   - src/i18n/index.ts (the catalogues)
 *
 * Used by:
 *   src/App.tsx (provider), every component that shows text (useI18n)
 *
 * Changes:
 *   2026-12-22: Initial. Order of choice: ?lang=de in the address, then the saved choice,
 *   then English. A key missing in German falls back to English, never to a blank.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DE, EN, type MessageKey } from './index';

export type Lang = 'en' | 'de';
export type Vars = Record<string, string | number>;
export type TagRenderers = Record<string, (children: ReactNode) => ReactNode>;

const STORAGE_KEY = 'mdr-lang';

/** Browser tab title per language (the page's other meta tags stay English). */
const TITLES: Record<Lang, string> = {
  en: 'Medical AI Dashboard | MDR × AI Act Compliant Skin Analysis',
  de: 'Medizinische KI: Dashboard | MDR × KI-Verordnung',
};

function initialLang(): Lang {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'de' || q === 'en') return q;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'de' || saved === 'en') return saved;
  } catch { /* storage blocked: fall through to English */ }
  return 'en';
}

function fill(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: MessageKey, vars?: Vars) => string;
  tRich: (key: MessageKey, tags: TagRenderers, vars?: Vars) => ReactNode;
  /** Locale-aware number, e.g. 87.7 -> "87.7" (en) or "87,7" (de). */
  num: (n: number, digits?: number) => string;
  /** Whole number with thousands grouping (en: browser default, as before; de: 1.600). */
  int: (n: number) => string;
}

const Ctx = createContext<I18n | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = TITLES[lang];
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { window.localStorage.setItem(STORAGE_KEY, l); } catch { /* ignore */ }
    // An explicit ?lang= in the URL would win on reload, so drop it once the user chooses.
    try {
      const u = new URL(window.location.href);
      if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); window.history.replaceState(window.history.state, '', u.toString()); }
    } catch { /* ignore */ }
  }, []);

  const value = useMemo<I18n>(() => {
    const raw = (key: MessageKey) => (lang === 'de' && DE[key] ? DE[key] : EN[key]) as string;
    const t = (key: MessageKey, vars?: Vars) => fill(raw(key), vars);
    const tRich = (key: MessageKey, tags: TagRenderers, vars?: Vars): ReactNode => {
      // Parse the catalogue markup first and fill {vars} afterwards, so user input
      // (for example a name containing "</name>") can never be read as markup.
      const src = raw(key);
      const out: ReactNode[] = [];
      const re = /<(\w+)>([\s\S]*?)<\/\1>/g;
      let last = 0;
      let m: RegExpExecArray | null;
      let i = 0;
      while ((m = re.exec(src))) {
        if (m.index > last) out.push(fill(src.slice(last, m.index), vars));
        const render = Object.prototype.hasOwnProperty.call(tags, m[1]) ? tags[m[1]] : undefined;
        const inner = fill(m[2], vars);
        out.push(render ? <span key={i++}>{render(inner)}</span> : inner);
        last = m.index + m[0].length;
      }
      if (last < src.length) out.push(fill(src.slice(last), vars));
      return <>{out}</>;
    };
    // English keeps the original toFixed() rounding exactly; German rounds the same way, then adds the decimal comma.
    const num = (n: number, digits = 1) =>
      lang === 'de'
        ? new Intl.NumberFormat('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Number(n.toFixed(digits)))
        : n.toFixed(digits);
    const int = (n: number) => (lang === 'de' ? n.toLocaleString('de-DE') : n.toLocaleString());
    return { lang, setLang, t, tRich, num, int };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const v = useContext(Ctx);
  if (!v) throw new Error('useI18n must be used inside <LanguageProvider>');
  return v;
}
