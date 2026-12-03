/**
 * Purpose:
 *   The text of the small (i) info pop-ups, one per screen, kept in one place
 *   so reviewers' wording changes are a one-file edit.
 *
 * Dependencies:
 *   None, pure data.
 *
 * Used by:
 *   - src/components/nuggets/InfoNugget.tsx (renders one entry by screen id)
 *   - src/components/nuggets/StoryStrip.tsx (the "From README to release" strip)
 *
 * Changes:
 *   2026-12-03: Initial, six entries. Additive only; no app behaviour depends on this file.
 */

export type NuggetId = 'welcome' | 'explanation' | 'image' | 'results' | 'confirm' | 'hood';

/** A short one-paragraph note. */
export interface NoteNugget {
  kind: 'note';
  tag: string;
  text: string;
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

export const STORY_TITLE = 'From README to release';

/** Order of the strip at the bottom left. */
export const NUGGET_ORDER: NuggetId[] = ['welcome', 'explanation', 'image', 'results', 'confirm', 'hood'];

export const SOURCE_LINKS = {
  'AI Act': "https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng",
  MDR: "https://eur-lex.europa.eu/eli/reg/2017/745/oj/eng",
  'MDCG 2025-6': "https://health.ec.europa.eu/medical-devices-sector/new-regulations/guidance-mdcg-endorsed-documents-and-other-guidance_en",
} as const;

export const NUGGETS = {
  welcome: {
    kind: 'note',
    tag: "README rules",
    text: "The MDR is the EU's rulebook for medical devices, software included. What the maker says it is for (its intended purpose) decides whether it counts.",
    where: "MDR Art. 2(1), 2(12)",
  },
  explanation: {
    kind: 'full',
    tag: "One pipeline",
    question: "I already do MDR. What does the AI Act add?",
    have: "A risk file, test evidence and post-release checks.",
    adds: "A few AI questions in the same technical file and the same assessment: data, logs, explaining outputs, human oversight. The high-risk rules apply from 2 Aug 2028 to AI medical devices that need a notified body.",
    takeaway: "Think of your existing documents under those four headings. Take that list with you: as you go through the next screens, you can see what is already covered.",
    know: "MDCG 2025-6 is the EU's joint Q&A on the two laws.",
    where: "AI Act Art. 6(1), 11(2), 43(3), 113 (as amended)",
  },
  image: {
    kind: 'note',
    tag: "Data SBOM",
    text: "Your photo is just an input here. Where the training data came from is covered under the hood.",
    where: "AI Act Art. 10",
  },
  results: {
    kind: 'full',
    tag: "Works on my dataset",
    question: "Can I trust that confidence score?",
    have: "The model's own score.",
    adds: "No required accuracy number. You choose the metrics and thresholds first, test against them, and state them in the instructions for use.",
    takeaway: "Ask of any confidence score: how often is it right on photos like this one? Take that question back to your own model.",
    know: "A model card is a one-page home for this.",
    where: "AI Act Art. 9(8), 13(3)(b)(ii), 15(3)",
  },
  confirm: {
    kind: 'full',
    tag: "No rubber stamps",
    question: "Is a Confirm button enough human oversight?",
    have: "A review screen.",
    adds: "The person can understand the result, override it and stop it, and the design guards against rubber-stamping.",
    takeaway: "Next time you build a review screen, ask: could I tell later who confirmed what, and what they saw? Take that question back to your own team.",
    know: "Your existing event log is a good place to start.",
    where: "AI Act Art. 12, 14(3), 14(4)",
  },
  hood: {
    kind: 'full',
    tag: "Pre-approved changes",
    question: "Can I update the model without redoing everything?",
    have: "Versioned data and models.",
    adds: "Retrains you plan, document and get assessed upfront are not a substantial modification. Anything else may need a new assessment, and your notified body decides.",
    takeaway: "Think of the update types you expect, like new data or a retrain. Take that list to your notified body before the first update.",
    know: "DVC and MLflow already version data and models.",
    where: "AI Act Art. 3(23), Annex IV 2(f); MDR Annex IX 4.10 (class III and some IIb); MDCG 2025-6 Q30",
  },
} satisfies Record<NuggetId, Nugget>;
