/**
 * Purpose:
 *   Single source of truth for what each of the 10 shield/protection
 *   toggles does when removed. The rule table maps every protection ID to
 *   one or more visual consequences — banner across the tile, redaction
 *   strip over a specific region, hidden affordance, or callout block.
 *
 *   This is the heart of the shield-reactive system: the tile and toast
 *   components read this table and render the consequences. Adding a new
 *   shield = adding one row here, no other code changes.
 *
 * Dependencies:
 *   None — pure configuration.
 *
 * Used by:
 *   - src/components/tiles/Tile1Data.tsx (renders rules into the data tile)
 *   - src/hooks/useShieldToast.ts (emits toasts when rules activate)
 *
 * Changes:
 *   2026-12-22: i18n. Every display string now also has a message key (nameKey, labelKey,
 *               detailKey, toastOnDisableKey, toastOnEnableKey; text in src/i18n/en/nuggets.ts).
 *               The English strings stay as the fallback; render with t(key). No logic uses them.
 *   2026-05-18: Initial. All 10 shields mapped to one or more visual
 *               effects. Tier-shift effects (bias-testing, transparency)
 *               are flagged but their primary visual effect — different
 *               KNN images + bars — is handled by the tier-driven render
 *               path in Tile1Data, not by this table.
 */

import type { MessageKey } from '@/i18n';

export type ShieldEffectTarget =
  /** Big banner across the very top of the tile. */
  | 'tile-top-banner'
  /** Redact the per-class distribution bars in the expanded view. */
  | 'redact-per-class-bars'
  /** Redact the "Source: ..." line under the bars. */
  | 'redact-source-line'
  /** Redact the body text of the MDR box on the flip-back. */
  | 'redact-flip-mdr'
  /** Redact the body text of the AI Act box on the flip-back. */
  | 'redact-flip-aiact'
  /** Hide the "Not a diagnosis" disclaimer under the user's photo. */
  | 'hide-ifu-disclaimer'
  /** Inline callout block underneath the bars. */
  | 'bottom-callout';

export type ShieldSeverity = 'critical' | 'warning' | 'info';

export interface ShieldEffect {
  /** Visual element this effect targets in Tile 1. */
  target: ShieldEffectTarget;
  /** Severity drives colour: critical = red, warning = amber, info = slate. */
  severity: ShieldSeverity;
  /** Short label shown on the banner / redaction strip. */
  label: string;
  /** Optional one-line explanation rendered below the label. */
  detail?: string;
  /** Message keys for label and detail (render with t(key)). */
  labelKey: MessageKey;
  detailKey?: MessageKey;
}

export interface ShieldRule {
  /** Protection ID from RegulationMenu allProtections. */
  protectionId: string;
  /** Short tag shown in toast (e.g. "BIAS"). */
  shortLabel: string;
  /** Human-readable name for toasts. */
  name: string;
  /** Whether this shield also flips the model tier. Tier-shift visuals are
   *  handled separately (bars + KNN images), this flag is just for clarity
   *  when reading the rules. */
  alsoShiftsTier: boolean;
  /** Visual effects to apply when this shield is OFF. May be empty for
   *  shields whose only effect is a tier shift. */
  effects: ShieldEffect[];
  /** Toast message when the shield is toggled OFF. */
  toastOnDisable: string;
  /** Toast message when the shield is toggled back ON. */
  toastOnEnable: string;
  /** Message keys for name and the two toasts (render with t(key)). */
  nameKey: MessageKey;
  toastOnDisableKey: MessageKey;
  toastOnEnableKey: MessageKey;
}

export const SHIELD_RULES: ShieldRule[] = [
  // ─── MDR shields ──────────────────────────────────────────────────────
  {
    protectionId: 'ce-marking',
    shortLabel: 'CE',
    name: 'CE Marking',
    nameKey: 'nuggets.shield.ce-marking.name',
    alsoShiftsTier: false,
    effects: [
      {
        target: 'tile-top-banner',
        severity: 'critical',
        label: 'NOT CERTIFIED',
        labelKey: 'nuggets.shield.ce-marking.label',
        detail: 'Without CE marking, this would not be deployable as a Class IIa medical device.',
        detailKey: 'nuggets.shield.ce-marking.detail',
      },
    ],
    toastOnDisable: 'CE Marking removed — device not certified for clinical use.',
    toastOnDisableKey: 'nuggets.shield.ce-marking.toastOnDisable',
    toastOnEnable: 'CE Marking restored.',
    toastOnEnableKey: 'nuggets.shield.ce-marking.toastOnEnable',
  },
  {
    // ID matches RegulationMenu.tsx's allProtections list — keep them in sync.
    protectionId: 'clinical-eval',
    shortLabel: 'CLIN',
    name: 'Clinical Evaluation',
    nameKey: 'nuggets.shield.clinical-eval.name',
    alsoShiftsTier: false,
    effects: [
      {
        // Clinical Evaluation is about clinical performance evidence, not
        // training-data composition. Target the bottom callout area until
        // a proper per-skin-tone performance panel lands in Tile 1.
        target: 'bottom-callout',
        severity: 'critical',
        label: 'No clinical evaluation evidence',
        labelKey: 'nuggets.shield.clinical-eval.label',
        detail: 'Without Clinical Evaluation, per-skin-tone accuracy cannot be reported. Required for MDR Class IIa.',
        detailKey: 'nuggets.shield.clinical-eval.detail',
      },
    ],
    toastOnDisable: 'Clinical Evaluation removed — no clinical performance evidence.',
    toastOnDisableKey: 'nuggets.shield.clinical-eval.toastOnDisable',
    toastOnEnable: 'Clinical Evaluation restored.',
    toastOnEnableKey: 'nuggets.shield.clinical-eval.toastOnEnable',
  },
  {
    protectionId: 'pms',
    shortLabel: 'PMS',
    name: 'Post-Market Surveillance',
    nameKey: 'nuggets.shield.pms.name',
    alsoShiftsTier: false,
    // Banner removed: it described a hypothetical future state rather than
    // anything observable in the tile, and stacked with the drift banner to
    // push the actual data off screen. The toast below still fires on toggle.
    effects: [],
    toastOnDisable: 'Post-Market Surveillance removed — silent degradation possible.',
    toastOnDisableKey: 'nuggets.shield.pms.toastOnDisable',
    toastOnEnable: 'Post-Market Surveillance restored.',
    toastOnEnableKey: 'nuggets.shield.pms.toastOnEnable',
  },
  {
    protectionId: 'incident',
    shortLabel: 'INC',
    name: 'Incident Reporting',
    nameKey: 'nuggets.shield.incident.name',
    alsoShiftsTier: false,
    effects: [
      {
        target: 'bottom-callout',
        severity: 'warning',
        label: 'No incident reporting path',
        labelKey: 'nuggets.shield.incident.label',
        detail: 'Errors will not be recorded or escalated to a competent authority.',
        detailKey: 'nuggets.shield.incident.detail',
      },
    ],
    toastOnDisable: 'Incident Reporting removed — errors will go unrecorded.',
    toastOnDisableKey: 'nuggets.shield.incident.toastOnDisable',
    toastOnEnable: 'Incident Reporting restored.',
    toastOnEnableKey: 'nuggets.shield.incident.toastOnEnable',
  },
  {
    protectionId: 'ifu',
    shortLabel: 'IFU',
    name: 'Instructions for Use',
    nameKey: 'nuggets.shield.ifu.name',
    alsoShiftsTier: false,
    effects: [
      {
        target: 'hide-ifu-disclaimer',
        severity: 'warning',
        label: 'No "not a diagnosis" disclaimer',
        labelKey: 'nuggets.shield.ifu.label',
      },
    ],
    toastOnDisable: 'IFU removed — users may interpret this as a diagnosis.',
    toastOnDisableKey: 'nuggets.shield.ifu.toastOnDisable',
    toastOnEnable: 'IFU restored — disclaimer visible.',
    toastOnEnableKey: 'nuggets.shield.ifu.toastOnEnable',
  },

  // ─── AI Act shields ──────────────────────────────────────────────────
  {
    protectionId: 'bias-testing',
    shortLabel: 'BIAS',
    name: 'Bias Testing',
    nameKey: 'nuggets.shield.bias-testing.name',
    alsoShiftsTier: true,
    effects: [
      // Tier-shift handles the bars + KNN images. Add a callout so the
      // shield's removal also leaves a visible written trace.
      {
        target: 'bottom-callout',
        severity: 'critical',
        // Was "Not validated across skin tones / has not been audited for
        // demographic fairness". That claim was both unevidenced and wrong in
        // the wrong direction: the tone audit WAS run and passed (bare-skin
        // rejection 93.8-100% across Fitzpatrick I-VI, spread 6.2%; the CLIP
        // skin gate accepted 100% on every tone). The measured failure is
        // elsewhere and far starker — the skewed tiers hold 150 not_tattoo
        // images against 5,444 real_tattoo, and get bare skin wrong every
        // single time.
        label: 'Bare skin: 0 of 12 correct',
        labelKey: 'nuggets.shield.bias-testing.label',
        detail: 'This tier saw 150 bare-skin images against 5,444 tattoos. It now misses bare skin entirely — 0/12 on held-out photos, against 12/12 when balanced.',
        detailKey: 'nuggets.shield.bias-testing.detail',
      },
    ],
    // The old text promised "watch the neighbours change" when the neighbours
    // were byte-identical across tiers. With per-tier embeddings and a global
    // search they do now differ (4 of 8 images), but the reliable, dramatic
    // signal is the bare-skin collapse, so the toast points at that instead.
    toastOnDisable: 'Bias Testing removed — the model now misses bare skin entirely (0/12).',
    toastOnDisableKey: 'nuggets.shield.bias-testing.toastOnDisable',
    toastOnEnable: 'Bias Testing restored — back to the balanced tier.',
    toastOnEnableKey: 'nuggets.shield.bias-testing.toastOnEnable',
  },
  {
    protectionId: 'explainability',
    shortLabel: 'XAI',
    name: 'Explainability',
    nameKey: 'nuggets.shield.explainability.name',
    alsoShiftsTier: false,
    effects: [
      {
        target: 'redact-flip-mdr',
        severity: 'critical',
        label: 'Explainability required — text redacted',
        labelKey: 'nuggets.shield.explainability.label',
      },
      {
        target: 'redact-flip-aiact',
        severity: 'critical',
        label: 'Explainability required — text redacted',
        labelKey: 'nuggets.shield.explainability.label',
      },
    ],
    toastOnDisable: 'Explainability removed — flip the tile to see what is now redacted.',
    toastOnDisableKey: 'nuggets.shield.explainability.toastOnDisable',
    toastOnEnable: 'Explainability restored — regulatory rationale visible again.',
    toastOnEnableKey: 'nuggets.shield.explainability.toastOnEnable',
  },
  {
    protectionId: 'drift-monitor',
    shortLabel: 'DRFT',
    name: 'Drift Monitoring',
    nameKey: 'nuggets.shield.drift-monitor.name',
    alsoShiftsTier: false,
    // Banner removed — see the post-market rule above for the reasoning.
    effects: [],
    toastOnDisable: 'Drift Monitoring removed — silent performance degradation possible.',
    toastOnDisableKey: 'nuggets.shield.drift-monitor.toastOnDisable',
    toastOnEnable: 'Drift Monitoring restored.',
    toastOnEnableKey: 'nuggets.shield.drift-monitor.toastOnEnable',
  },
  {
    protectionId: 'transparency',
    shortLabel: 'TRNS',
    name: 'Transparency',
    nameKey: 'nuggets.shield.transparency.name',
    alsoShiftsTier: true,
    effects: [
      // Tier-shift handles the bars + KNN images. Add a redaction on the
      // source-of-data line because that's the most concrete "transparency
      // is gone" cue.
      {
        target: 'redact-source-line',
        severity: 'critical',
        label: 'Source data redacted — Transparency required',
        labelKey: 'nuggets.shield.transparency.label',
      },
    ],
    toastOnDisable: 'Transparency removed — model switched to uncleaned tier; data source hidden.',
    toastOnDisableKey: 'nuggets.shield.transparency.toastOnDisable',
    toastOnEnable: 'Transparency restored — full data provenance visible.',
    toastOnEnableKey: 'nuggets.shield.transparency.toastOnEnable',
  },
  {
    protectionId: 'human-oversight',
    shortLabel: 'HUM',
    name: 'Human Oversight',
    nameKey: 'nuggets.shield.human-oversight.name',
    alsoShiftsTier: false,
    effects: [
      {
        target: 'bottom-callout',
        severity: 'critical',
        label: 'AI decisions fully automated',
        labelKey: 'nuggets.shield.human-oversight.label',
        detail: 'No clinician review of model output. Step 3 confirmation is informational only.',
        detailKey: 'nuggets.shield.human-oversight.detail',
      },
    ],
    toastOnDisable: 'Human Oversight removed — no clinician will review these results.',
    toastOnDisableKey: 'nuggets.shield.human-oversight.toastOnDisable',
    toastOnEnable: 'Human Oversight restored.',
    toastOnEnableKey: 'nuggets.shield.human-oversight.toastOnEnable',
  },
];

/**
 * Convenience lookup: for a given list of disabled protection IDs, return
 * all the visual effects that should be active right now. Components can
 * then filter by `target` to find what applies to them.
 */
export function activeShieldEffects(disabled: string[]): ShieldEffect[] {
  const disabledSet = new Set(disabled);
  return SHIELD_RULES.filter((r) => disabledSet.has(r.protectionId)).flatMap((r) => r.effects);
}

/**
 * Find the rule for a single protection ID (used by toast emission).
 */
export function ruleFor(protectionId: string): ShieldRule | undefined {
  return SHIELD_RULES.find((r) => r.protectionId === protectionId);
}
