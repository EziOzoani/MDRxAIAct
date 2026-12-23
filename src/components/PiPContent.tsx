/**
 * Purpose:
 *   Step-aware content for the Picture-in-Picture overlay. Shows contextual
 *   engineering or clinical information that changes as the user scrolls
 *   through the demo, replacing the need for a separate "Under the Hood" page.
 *
 * Dependencies:
 *   - RegulationMenu (allProtections, RegState)
 *   - huggingface.ts types (PredictedClass, ModelTier, ClassificationResult)
 *   - lucide-react icons
 *
 * Used by:
 *   - PiPWindow.tsx (sole consumer)
 *
 * Changes:
 *   2026-12-22: All displayed text moved to the i18n layer (en/de); logic still uses internal ids.
 *   2026-03-02: Rewritten to be step-aware with contextual panels per demo step
 *   2026-03-02: Fixed 3-class scores, uses real modelUsed tier and skinToneMetrics
 *   2026-03-02: Initial static version with doctor/engineer split
 */

import { Check, X, Shield, Cpu, Clock, AlertCircle, Activity, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Perspective } from '@/pages/Index';
import type { RegState } from './RegulationMenu';
import { allProtections } from './RegulationMenu';
import { HUGGING_FACE_CONFIG } from '@/config/huggingface';
import type { ModelTier, PredictedClass } from '@/config/huggingface';
import { useI18n } from '@/i18n/LanguageContext';
import type { MessageKey } from '@/i18n';

type Step = 'hero' | 'mdr' | 'name' | 'photo' | 'results' | 'hood';

interface PiPContentProps {
  perspective: Perspective;
  currentStep: Step;
  classificationResult: any;
  appliedProtections: string[];
  regState: RegState;
  expanded?: boolean;
}

const CLASS_DISPLAY: Record<PredictedClass, MessageKey> = {
  real_tattoo: 'results.pip.class.real_tattoo',
  sticker_tattoo: 'results.pip.class.sticker_tattoo',
  pen_drawn: 'results.pip.class.pen_drawn',
  not_tattoo: 'results.pip.class.not_tattoo',
};

/** Derive which model tier the current protections imply. */
function inferModelTier(appliedProtections: string[]): ModelTier {
  if (!appliedProtections.includes('transparency')) return 'uncleaned';
  if (!appliedProtections.includes('bias-testing')) return 'unbalanced';
  return 'balanced';
}

function getMetricsForTier(tier: ModelTier) {
  const map: Record<ModelTier, typeof HUGGING_FACE_CONFIG.BALANCED_METRICS> = {
    balanced: HUGGING_FACE_CONFIG.BALANCED_METRICS,
    unbalanced: HUGGING_FACE_CONFIG.UNBALANCED_METRICS,
    uncleaned: HUGGING_FACE_CONFIG.UNCLEANED_METRICS,
  };
  return map[tier];
}

// ---------------------------------------------------------------------------
// Main entry point — routes to step-specific content
// ---------------------------------------------------------------------------

export function PiPContent({
  perspective,
  currentStep,
  classificationResult,
  appliedProtections,
  regState,
  expanded = false,
}: PiPContentProps) {
  // Before classification exists, show step-contextual status panels
  if (!classificationResult) {
    return (
      <PreAnalysisContent
        currentStep={currentStep}
        perspective={perspective}
        appliedProtections={appliedProtections}
        regState={regState}
        expanded={expanded}
      />
    );
  }

  // After classification, show result-aware panels
  if (perspective === 'doctor') {
    return (
      <DoctorPiP
        currentStep={currentStep}
        classificationResult={classificationResult}
        appliedProtections={appliedProtections}
        expanded={expanded}
      />
    );
  }

  return (
    <EngineerPiP
      currentStep={currentStep}
      classificationResult={classificationResult}
      appliedProtections={appliedProtections}
      expanded={expanded}
    />
  );
}

// ---------------------------------------------------------------------------
// Pre-analysis: shown before any classification result exists
// ---------------------------------------------------------------------------

function PreAnalysisContent({
  currentStep,
  perspective,
  appliedProtections,
  regState,
  expanded,
}: {
  currentStep: Step;
  perspective: Perspective;
  appliedProtections: string[];
  regState: RegState;
  expanded: boolean;
}) {
  const { t, num } = useI18n();
  const tier = inferModelTier(appliedProtections);
  const metrics = getMetricsForTier(tier);
  const mdrActive = regState === 'both' || regState === 'mdrOnly';
  const aiActActive = regState === 'both' || regState === 'aiActOnly';

  // Hero / MDR steps — system status overview
  if (currentStep === 'hero' || currentStep === 'mdr') {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-300">
          <Activity className="w-4 h-4 text-green-500" />
          {t('results.pip.status.title')}
        </div>

        <div className="space-y-2">
          <StatusRow
            label={t('results.pip.status.mdr')}
            active={mdrActive}
            activeText={t('results.pip.status.mdrOn')}
            inactiveText={t('results.pip.status.mdrOff')}
          />
          <StatusRow
            label={t('results.pip.status.ai')}
            active={aiActActive}
            activeText={t('results.pip.status.aiOn')}
            inactiveText={t('results.pip.status.aiOff')}
          />
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">
          {perspective === 'engineer'
            ? t('results.pip.status.eng', { tier: t(`hood.tier.${tier}` as MessageKey), acc: num(metrics.overall_accuracy * 100, 0), gap: num(metrics.max_gap * 100, 0) })
            : t('results.pip.status.doc')}
        </p>

        {expanded && (
          <ProtectionBadgeRow appliedProtections={appliedProtections} />
        )}
      </div>
    );
  }

  // Name step — brief "ready to analyse" state
  if (currentStep === 'name') {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-300">
          <Cpu className="w-4 h-4 text-indigo-500" />
          {t('results.pip.ready.title')}
        </div>
        <p className="text-xs text-slate-500">
          {t('results.pip.ready.body', { tier: t(`hood.tier.${tier}` as MessageKey) })}
        </p>
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">{t('results.pip.ready.active')}</span>
          <span className="font-bold text-slate-700 dark:text-slate-300">
            {appliedProtections.length}/{allProtections.length}
          </span>
        </div>
        {expanded && <ProtectionBadgeRow appliedProtections={appliedProtections} />}
      </div>
    );
  }

  // Photo step (before result) — upload / triage status
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-300">
        <Eye className="w-4 h-4 text-amber-500" />
        {t('results.pip.await.title')}
      </div>
      <p className="text-xs text-slate-500">
        {perspective === 'engineer'
          ? t('results.pip.await.eng', { tier })
          : t('results.pip.await.doc')}
      </p>
      {perspective === 'engineer' && (
        <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-2 text-xs space-y-1">
          <div className="flex justify-between">
            <span className="text-slate-500">{t('results.pip.model')}</span>
            <span className="font-mono text-slate-700 dark:text-slate-300">tattoo-{tier}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">{t('results.pip.accuracy')}</span>
            <span className="font-mono text-slate-700 dark:text-slate-300">{num(metrics.overall_accuracy * 100, 0)}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">{t('results.pip.gapLower')}</span>
            <span className={cn("font-mono", metrics.max_gap > 0.20 ? "text-red-500" : "text-green-600")}>
              {t('results.pip.pp', { n: num(metrics.max_gap * 100, 0) })}
            </span>
          </div>
        </div>
      )}
      {expanded && <ProtectionBadgeRow appliedProtections={appliedProtections} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Doctor PiP — clinical view after classification
// ---------------------------------------------------------------------------

function DoctorPiP({
  currentStep,
  classificationResult,
  appliedProtections,
  expanded,
}: {
  currentStep: Step;
  classificationResult: any;
  appliedProtections: string[];
  expanded: boolean;
}) {
  const { t, num } = useI18n();
  const hasHumanOversight = appliedProtections.includes('human-oversight');
  const predictedClass: PredictedClass = classificationResult.predictedClass
    || (classificationResult.isRealTattoo ? 'real_tattoo' : 'sticker_tattoo');
  const confidence: number = classificationResult.confidence;
  const isReal = predictedClass === 'real_tattoo';

  const verdictColour = predictedClass === 'real_tattoo'
    ? 'bg-green-50 text-green-700 border-green-200'
    : predictedClass === 'not_tattoo'
      ? 'bg-slate-50 text-slate-700 border-slate-200'
      : predictedClass === 'pen_drawn'
        ? 'bg-purple-50 text-purple-700 border-purple-200'
        : 'bg-orange-50 text-orange-700 border-orange-200';

  const barColour = predictedClass === 'real_tattoo'
    ? 'bg-green-500'
    : predictedClass === 'not_tattoo'
      ? 'bg-slate-500'
      : predictedClass === 'pen_drawn'
        ? 'bg-purple-500'
        : 'bg-orange-500';

  return (
    <div className="space-y-3">
      {/* Verdict badge */}
      <div className={`flex items-center gap-2 px-3 py-2 rounded-lg font-bold border ${verdictColour}`}>
        {isReal ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
        <span className="text-base">{t(CLASS_DISPLAY[predictedClass])}</span>
      </div>

      {/* Confidence */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-500">{t('results.pip.confidence')}</span>
        <span className="font-bold text-slate-700 text-base">{num(confidence * 100, 1)}%</span>
      </div>

      {/* Confidence bar */}
      <div className="w-full bg-slate-100 dark:bg-slate-700 rounded-full h-2">
        <div className={cn("h-2 rounded-full transition-all", barColour)} style={{ width: `${confidence * 100}%` }} />
      </div>

      {/* Step-contextual patient guidance */}
      <p className="text-xs text-slate-500 leading-relaxed">
        {currentStep === 'results' || currentStep === 'hood'
          ? getDetailedGuidance(predictedClass, t)
          : getShortGuidance(predictedClass, t)}
      </p>

      {/* Human oversight status, shown on results/hood steps */}
      {(currentStep === 'results' || currentStep === 'hood') && !hasHumanOversight && (
        <div className="p-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700 rounded-lg">
          <p className="text-xs text-amber-800 dark:text-amber-300 font-semibold">{t('results.pip.doc.oversightOff')}</p>
          <p className="text-[10px] text-amber-700 dark:text-amber-400 mt-0.5">
            {t('results.pip.doc.oversightOffBody')}
          </p>
        </div>
      )}
      {(currentStep === 'results' || currentStep === 'hood') && hasHumanOversight && (
        <div className="p-2 bg-green-50 dark:bg-green-950/30 border border-green-300 dark:border-green-700 rounded-lg">
          <p className="text-xs text-green-700 dark:text-green-300 flex items-center gap-1">
            <Check className="w-3 h-3" /> {t('results.pip.doc.reviewRequired')}
          </p>
        </div>
      )}

      {/* Expanded: clinical summary cards */}
      {expanded && (
        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
          {/* Was "Clinical Summary" with risk levels and monitoring advice. The
              model classifies tattoo type; it has never been evaluated against
              any clinical endpoint, so phrases like "low risk", "no signs of
              allergic reaction" and "include in annual skin examination"
              asserted a competence it does not have. In a demonstrator about
              medical-device regulation that is the exact failure mode being
              taught, so the panel now describes the classification only. */}
          <h4 className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">{t('results.pip.doc.determined')}</h4>

          <InfoCard icon={<AlertCircle className="w-3.5 h-3.5 text-blue-500" />} title={t('results.pip.doc.classification')}>
            {predictedClass === 'real_tattoo' && t('results.pip.doc.cls.real')}
            {predictedClass === 'sticker_tattoo' && t('results.pip.doc.cls.sticker')}
            {predictedClass === 'pen_drawn' && t('results.pip.doc.cls.pen')}
            {predictedClass === 'not_tattoo' && t('results.pip.doc.cls.none')}
          </InfoCard>

          <InfoCard icon={<Clock className="w-3.5 h-3.5 text-blue-500" />} title={t('results.pip.doc.scope')}>
            {t('results.pip.doc.scopeBody')}
          </InfoCard>

          <InfoCard icon={<Shield className="w-3.5 h-3.5 text-blue-500" />} title={t('results.pip.doc.regNote')}>
            {t('results.pip.doc.regNoteBody')}
          </InfoCard>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Engineer PiP — technical view after classification
// ---------------------------------------------------------------------------

function EngineerPiP({
  currentStep,
  classificationResult,
  appliedProtections,
  expanded,
}: {
  currentStep: Step;
  classificationResult: any;
  appliedProtections: string[];
  expanded: boolean;
}) {
  const { t, num } = useI18n();
  const activeCount = appliedProtections.length;
  const totalCount = allProtections.length;
  const tier: ModelTier = classificationResult.modelUsed || inferModelTier(appliedProtections);
  const metrics = classificationResult.skinToneMetrics || getMetricsForTier(tier);
  const classScores: Record<string, number> | undefined = classificationResult.classScores;
  const predictedClass: PredictedClass | undefined = classificationResult.predictedClass;

  return (
    <div className="space-y-3">
      {/* Model info, now shows real tier */}
      <div className="flex items-center gap-2 text-sm">
        <Cpu className="w-4 h-4 text-indigo-500" />
        <span className="text-slate-500">{t('results.pip.eng.model')}</span>
        <span className="font-mono text-xs text-slate-700 dark:text-slate-300">
          tattoo-{tier}
          {tier === 'uncleaned' && <span className="text-red-400 ml-1">{t('results.pip.eng.noisy')}</span>}
          {tier === 'unbalanced' && <span className="text-amber-400 ml-1">{t('results.pip.eng.biased')}</span>}
        </span>
      </div>

      {/* 3-class scores */}
      <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-3 space-y-1.5">
        {classScores ? (
          Object.entries(classScores).map(([cls, score]) => (
            <div key={cls} className="flex justify-between text-xs">
              <span className={cn(
                "text-slate-500",
                cls === predictedClass && "text-green-600 dark:text-green-400 font-semibold",
              )}>
                {cls}{cls === predictedClass ? ' *' : ''}
              </span>
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {num(score as number, 4)}
              </span>
            </div>
          ))
        ) : (
          <p className="text-xs text-slate-400">{t('results.pip.eng.noScores')}</p>
        )}
      </div>

      {/* Protection count */}
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-1.5">
          <Shield className="w-4 h-4 text-green-500" />
          <span className="text-slate-500">{t('results.pip.eng.protections')}</span>
        </div>
        <span className={cn(
          "font-bold",
          activeCount === totalCount ? 'text-green-600' : activeCount > 0 ? 'text-amber-600' : 'text-red-600',
        )}>
          {activeCount}/{totalCount}
        </span>
      </div>

      <ProtectionBadgeRow appliedProtections={appliedProtections} />

      {/* Inference time */}
      {classificationResult.inferenceTimeMs != null && (
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-500">{t('results.pip.eng.inference')}</span>
          </div>
          <span className="font-mono text-slate-700 dark:text-slate-300">
            {classificationResult.inferenceTimeMs}ms
            {classificationResult.isSimulated && ` ${t('results.pip.eng.simulated')}`}
          </span>
        </div>
      )}

      {/* Expanded: real metrics from training + per-protection breakdown */}
      {expanded && (
        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-700">
          {/* Step-contextual heading */}
          <h4 className="text-xs font-bold text-indigo-500 uppercase tracking-wider">
            {currentStep === 'results' || currentStep === 'hood' ? t('results.pip.eng.audit') : t('results.pip.eng.metrics')}
          </h4>

          {/* Real training metrics from the active model tier */}
          <div className="grid grid-cols-2 gap-2">
            <MetricBox label={t('results.pip.accuracy')} value={`${num(metrics.overall_accuracy * 100, 0)}%`} />
            <MetricBox label={t('results.pip.eng.gap')} value={t('results.pip.pp', { n: num(metrics.max_gap * 100, 0) })}
              warn={metrics.max_gap > 0.20} />
            <MetricBox label={t('results.pip.eng.data')} value={tier === 'balanced' ? t('results.pip.eng.dataBal') : tier === 'unbalanced' ? t('results.pip.eng.dataUnbal') : t('results.pip.eng.dataUncl')} />
            <MetricBox label={t('results.pip.eng.weights')} value={tier === 'balanced' ? t('results.pip.eng.weightsYes') : t('results.pip.eng.weightsNone')} />
          </div>

          {/* Skin-tone breakdown */}
          {metrics.per_skin_tone && (
            <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-2 space-y-1">
              <span className="text-[10px] text-slate-500 font-semibold">{t('results.pip.eng.fitz')}</span>
              {Object.entries(metrics.per_skin_tone).map(([tone, acc]) => (
                <div key={tone} className="flex justify-between text-[11px]">
                  <span className="text-slate-500">{t('results.pip.eng.type', { tone })}</span>
                  <span className={cn(
                    "font-mono",
                    (acc as number) < 0.70 ? "text-red-500" : "text-slate-700 dark:text-slate-300",
                  )}>
                    {num((acc as number) * 100, 0)}%
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Per-protection breakdown, only on results/hood steps to avoid clutter */}
          {(currentStep === 'results' || currentStep === 'hood') && (
            <ProtectionDetailList appliedProtections={appliedProtections} />
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Shared small components — DRY reusable pieces
// ---------------------------------------------------------------------------

function StatusRow({ label, active, activeText, inactiveText }: {
  label: string; active: boolean; activeText: string; inactiveText: string;
}) {
  return (
    <div className={cn(
      "flex items-center justify-between px-3 py-2 rounded-lg text-xs border",
      active ? "bg-green-50 border-green-200 dark:bg-green-950/30 dark:border-green-800" : "bg-red-50 border-red-200 dark:bg-red-950/30 dark:border-red-800",
    )}>
      <span className="font-semibold text-slate-700 dark:text-slate-300">{label}</span>
      <span className={active ? "text-green-600" : "text-red-500"}>{active ? activeText : inactiveText}</span>
    </div>
  );
}

function ProtectionBadgeRow({ appliedProtections }: { appliedProtections: string[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {allProtections.map(p => (
        <span key={p.id} className={cn(
          "px-1.5 py-0.5 rounded text-[10px] font-bold",
          appliedProtections.includes(p.id)
            ? (p.source === 'mdr' ? "bg-blue-600 text-white" : "bg-green-600 text-white")
            : "bg-red-200 dark:bg-red-800 text-red-600 dark:text-red-300",
        )}>
          {p.short}
        </span>
      ))}
    </div>
  );
}

function InfoCard({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="p-2.5 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
      <div className="flex items-center gap-2 mb-1">
        {icon}
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{title}</span>
      </div>
      <p className="text-xs text-slate-500 leading-relaxed">{children}</p>
    </div>
  );
}

function MetricBox({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="p-2 bg-slate-50 dark:bg-slate-700/50 rounded-lg">
      <span className="text-[10px] text-slate-500">{label}</span>
      <p className={cn("font-mono text-xs font-bold", warn ? "text-red-500" : "text-slate-700 dark:text-slate-300")}>
        {value}
      </p>
    </div>
  );
}

function ProtectionDetailList({ appliedProtections }: { appliedProtections: string[] }) {
  const { t } = useI18n();
  const protectionDetails: { id: string; short: string; detail: MessageKey; source: string }[] = [
    { id: 'ce-marking', short: 'CE', detail: 'results.pip.p.ce', source: 'mdr' },
    { id: 'clinical-eval', short: 'CLIN', detail: 'results.pip.p.clin', source: 'mdr' },
    { id: 'pms', short: 'PMS', detail: 'results.pip.p.pms', source: 'mdr' },
    { id: 'incident', short: 'INC', detail: 'results.pip.p.inc', source: 'mdr' },
    { id: 'ifu', short: 'IFU', detail: 'results.pip.p.ifu', source: 'mdr' },
    { id: 'bias-testing', short: 'BIAS', detail: 'results.pip.p.bias', source: 'aiAct' },
    { id: 'explainability', short: 'XAI', detail: 'results.pip.p.xai', source: 'aiAct' },
    { id: 'drift-monitor', short: 'DRFT', detail: 'results.pip.p.drift', source: 'aiAct' },
    { id: 'transparency', short: 'TRNS', detail: 'results.pip.p.trns', source: 'aiAct' },
    { id: 'human-oversight', short: 'HUM', detail: 'results.pip.p.hum', source: 'aiAct' },
  ];

  return (
    <div className="space-y-1.5">
      {protectionDetails.map(p => {
        const isActive = appliedProtections.includes(p.id);
        return (
          <div key={p.id} className={cn(
            "flex items-center gap-2 px-2 py-1.5 rounded text-[11px]",
            isActive ? "bg-slate-50 dark:bg-slate-700/30" : "bg-red-50 dark:bg-red-950/30",
          )}>
            <span className={cn(
              "px-1 py-0.5 rounded text-[9px] font-bold flex-shrink-0",
              isActive
                ? (p.source === 'mdr' ? "bg-blue-600 text-white" : "bg-green-600 text-white")
                : "bg-red-200 dark:bg-red-800 text-red-600 dark:text-red-300",
            )}>
              {p.short}
            </span>
            <span className={cn("flex-1", isActive ? "text-slate-600 dark:text-slate-400" : "text-red-400 line-through")}>
              {t(p.detail)}
            </span>
            <span className={cn("text-[9px] font-bold flex-shrink-0", isActive ? "text-green-500" : "text-red-400")}>
              {isActive ? t('results.pip.on') : t('results.pip.off')}
            </span>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Guidance text helpers
// ---------------------------------------------------------------------------

// Guidance describes the CLASSIFICATION, never a clinical judgement. Phrases
// like "regular skin checks recommended" or "no clinical concern" are advice
// this system is not qualified to give: it was trained to tell tattoo types
// apart and has never been evaluated against a clinical endpoint.
function getShortGuidance(cls: PredictedClass, t: (key: MessageKey) => string): string {
  if (cls === 'real_tattoo') return t('results.pip.short.real');
  if (cls === 'sticker_tattoo') return t('results.pip.short.sticker');
  if (cls === 'not_tattoo') return t('results.pip.short.none');
  return t('results.pip.short.pen');
}

function getDetailedGuidance(cls: PredictedClass, t: (key: MessageKey) => string): string {
  if (cls === 'real_tattoo') {
    return t('results.pip.long.real');
  }
  if (cls === 'sticker_tattoo') {
    return t('results.pip.long.sticker');
  }
  if (cls === 'not_tattoo') {
    return t('results.pip.long.none');
  }
  return t('results.pip.long.pen');
}
