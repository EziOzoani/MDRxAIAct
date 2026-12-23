/**
 * Purpose:
 *   The text of the small (i) info pop-ups, one per screen, kept in one place
 *   so reviewers' wording changes are a one-file edit.
 *
 * Dependencies:
 *   - src/i18n (MessageKey; the wording itself lives in src/i18n/en/nuggets.ts and de/nuggets.ts)
 *
 * Used by:
 *   - src/components/nuggets/InfoNugget.tsx (renders one entry by screen id)
 *   - src/components/nuggets/StoryStrip.tsx (the "From README to release" strip)
 *
 * Changes:
 *   2026-12-22: i18n. NUGGETS now holds message keys; resolveNugget(id, t) returns the text in the
 *   current language. EUR-Lex links follow the language (sourceLinks(lang)). Citations stay English.
 *   2026-12-04: Wording update from review: Food for thought first, Welcome and Photo reworded.
 *   2026-12-03: Initial, six entries. Additive only; no app behaviour depends on this file.
 */

import type { MessageKey } from '@/i18n';

export type NuggetId = 'welcome' | 'explanation' | 'image' | 'results' | 'confirm' | 'hood';

/** A short one-paragraph note. */
export interface NoteNugget {
  kind: 'note';
  tag: string;
  /** Hide the tag pill in the pop-up (the strip still shows the tag). */
  hideTag?: boolean;
  /** Optional "Food for thought" row, shown first. */
  takeaway?: string;
  /** Optional note text, shown after the takeaway. */
  text?: string;
  /** Legal sources, e.g. "AI Act Art. 10". Parsed into links by InfoNugget. */
  where: string;
}

/** A question with four rows: what you have, what the law adds, a takeaway, a fact. */
export interface FullNugget {
  kind: 'full';
  tag: string;
  question: string;
  have: string;
  adds: string;
  takeaway: string;
  know: string;
  where: string;
}

export type Nugget = NoteNugget | FullNugget;

/** The same shapes with message keys in place of the text (where stays a citation string). */
interface KeyedNote { kind: 'note'; tag: MessageKey; hideTag?: boolean; takeaway?: MessageKey; text?: MessageKey; where: string }
interface KeyedFull { kind: 'full'; tag: MessageKey; question: MessageKey; have: MessageKey; adds: MessageKey; takeaway: MessageKey; know: MessageKey; where: string }
export type KeyedNugget = KeyedNote | KeyedFull;

/** Message key of the strip title ('From README to release'). */
export const STORY_TITLE_KEY: MessageKey = 'nuggets.story.title';

/** Order of the strip at the bottom left. */
export const NUGGET_ORDER: NuggetId[] = ['welcome', 'explanation', 'image', 'results', 'confirm', 'hood'];

/** Link targets for the citation prefixes. EUR-Lex ends in /eng; use sourceLinks(lang) for the language. */
export const SOURCE_LINKS = {
  'AI Act': "https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng",
  MDR: "https://eur-lex.europa.eu/eli/reg/2017/745/oj/eng",
  'MDCG 2025-6': "https://health.ec.europa.eu/medical-devices-sector/new-regulations/guidance-mdcg-endorsed-documents-and-other-guidance_en",
} as const;

export const NUGGETS: Record<NuggetId, KeyedNugget> = {
  welcome: {
    kind: 'note',
    tag: 'nuggets.welcome.tag',
    text: 'nuggets.welcome.text',
    where: "MDR Art. 2(1), 2(12); AI Act Art. 6(1), 113 (as amended)",
  },
  explanation: {
    kind: 'full',
    tag: 'nuggets.explanation.tag',
    question: 'nuggets.explanation.question',
    have: 'nuggets.explanation.have',
    adds: 'nuggets.explanation.adds',
    takeaway: 'nuggets.explanation.takeaway',
    know: 'nuggets.explanation.know',
    where: "AI Act Art. 6(1), 11(2), 43(3), 113 (as amended)",
  },
  image: {
    kind: 'note',
    tag: 'nuggets.image.tag',
    hideTag: true,
    takeaway: 'nuggets.image.takeaway',
    where: "AI Act Art. 10(2)(f)-(g), 10(3)",
  },
  results: {
    kind: 'full',
    tag: 'nuggets.results.tag',
    question: 'nuggets.results.question',
    have: 'nuggets.results.have',
    adds: 'nuggets.results.adds',
    takeaway: 'nuggets.results.takeaway',
    know: 'nuggets.results.know',
    where: "AI Act Art. 9(8), 13(3)(b)(ii), 15(3)",
  },
  confirm: {
    kind: 'full',
    tag: 'nuggets.confirm.tag',
    question: 'nuggets.confirm.question',
    have: 'nuggets.confirm.have',
    adds: 'nuggets.confirm.adds',
    takeaway: 'nuggets.confirm.takeaway',
    know: 'nuggets.confirm.know',
    where: "AI Act Art. 12, 14(3), 14(4)",
  },
  hood: {
    kind: 'full',
    tag: 'nuggets.hood.tag',
    question: 'nuggets.hood.question',
    have: 'nuggets.hood.have',
    adds: 'nuggets.hood.adds',
    takeaway: 'nuggets.hood.takeaway',
    know: 'nuggets.hood.know',
    where: "AI Act Art. 3(23), Annex IV 2(f); MDR Annex IX 4.10 (class III and some IIb); MDCG 2025-6 Q30",
  },
};

/** SOURCE_LINKS with the EUR-Lex language segment switched for German (/eng becomes /deu). */
export function sourceLinks(lang: string): Record<keyof typeof SOURCE_LINKS, string> {
  if (lang !== 'de') return { ...SOURCE_LINKS };
  return {
    'AI Act': SOURCE_LINKS['AI Act'].replace(/\/eng$/, '/deu'),
    MDR: SOURCE_LINKS.MDR.replace(/\/eng$/, '/deu'),
    'MDCG 2025-6': SOURCE_LINKS['MDCG 2025-6'],
  };
}

/** One nugget with its text looked up for the current language: resolveNugget(id, t). */
export function resolveNugget(id: NuggetId, t: (key: MessageKey) => string): Nugget {
  const n = NUGGETS[id];
  if (n.kind === 'note') {
    return { kind: 'note', tag: t(n.tag), hideTag: n.hideTag, takeaway: n.takeaway && t(n.takeaway), text: n.text && t(n.text), where: n.where };
  }
  return { kind: 'full', tag: t(n.tag), question: t(n.question), have: t(n.have), adds: t(n.adds), takeaway: t(n.takeaway), know: t(n.know), where: n.where };
}
