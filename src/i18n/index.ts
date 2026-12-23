/**
 * Purpose:
 *   Joins the per-area message files into one English and one German catalogue.
 *   Each area has an English file (src/i18n/en/<area>.ts) and a German file with the
 *   same keys (src/i18n/de/<area>.ts). A key missing from the German file falls back
 *   to English at run time, and the type below makes the build tooling flag it.
 *
 * Dependencies:
 *   None, pure data.
 *
 * Used by:
 *   src/i18n/LanguageContext.tsx
 *
 * Changes:
 *   2026-12-22: Initial.
 */
import { flow as enFlow } from './en/flow';
import { photo as enPhoto } from './en/photo';
import { results as enResults } from './en/results';
import { hood as enHood } from './en/hood';
import { nuggets as enNuggets } from './en/nuggets';
import { flow as deFlow } from './de/flow';
import { photo as dePhoto } from './de/photo';
import { results as deResults } from './de/results';
import { hood as deHood } from './de/hood';
import { nuggets as deNuggets } from './de/nuggets';

export const EN = { ...enFlow, ...enPhoto, ...enResults, ...enHood, ...enNuggets } as const;
export type MessageKey = keyof typeof EN;
export const DE: Record<MessageKey, string> = { ...deFlow, ...dePhoto, ...deResults, ...deHood, ...deNuggets };
