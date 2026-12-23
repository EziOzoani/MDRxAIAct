import { motion } from 'framer-motion';
import { SpeechBubble } from '../SpeechBubble';
import { Button } from '../ui/button';
import { Check, X, AlertCircle, AlertTriangle, ShieldOff, TrendingDown, BarChart3 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { VizMode } from './HeroSection';
import { allProtections, type RegState } from '../RegulationMenu';
import { ProtectionGate } from '../ProtectionGate';
import type { Perspective } from '@/pages/Index';
import { InfoNugget } from '../nuggets/InfoNugget';
import { useI18n } from '@/i18n/LanguageContext';
import type { MessageKey } from '@/i18n';

// Helper to get protection info
const getProtectionInfo = (id: string) => allProtections.find(p => p.id === id);

interface ResultsSectionProps {
  userName: string;
  onConfirm: () => void;
  onDecline: () => void;
  regState?: RegState;
  vizMode?: VizMode;
  appliedProtections?: string[];
  perspective?: Perspective;
  classificationResult?: any;
}

export function ResultsSection({ userName, onConfirm, onDecline, regState = 'both', appliedProtections = [], perspective = 'doctor', classificationResult }: ResultsSectionProps) {
  const { t, tRich, num } = useI18n();
  // Check protections relevant to this step
  const hasIncident = appliedProtections.includes('incident');
  const hasDriftMonitor = appliedProtections.includes('drift-monitor');
  const sectionProtections = ['incident', 'drift-monitor'];
  const activeCount = sectionProtections.filter(p => appliedProtections.includes(p)).length;
  // Derive the displayed detection from the ACTUAL model result so Step 3
  // matches what Step 2 showed. Previously this card hard-coded
  // "Tattoo Detected: Yes" + 82%, which contradicted Step 2 whenever the
  // model said pen / sticker / not_tattoo.
  const DETECTION_LABELS: Record<string, string> = {
    real_tattoo: t('results.res.class.real'),
    sticker_tattoo: t('results.res.class.sticker'),
    pen_drawn: t('results.res.class.pen'),
    not_tattoo: t('results.res.class.none'),
  };
  // No fabricated fallback: without a real classification there is nothing
  // honest to show, so the panel renders an empty state instead of inventing
  // one. The previous defaults ('real_tattoo', 0.82) displayed a confident
  // verdict for an image the model had never seen.
  const hasResult = Boolean(classificationResult?.predictedClass);
  const predictedClass: string = classificationResult?.predictedClass ?? '';
  const detectionLabel = DETECTION_LABELS[predictedClass] ?? '—';
  const confidencePct = Math.round((classificationResult?.confidence ?? 0) * 100);
  const confidenceBand = confidencePct >= 80 ? 'High' : confidencePct >= 55 ? 'Medium' : 'Low';
  const BAND_KEYS: Record<string, MessageKey> = {
    High: 'results.res.band.high',
    Medium: 'results.res.band.medium',
    Low: 'results.res.band.low',
  };

  // All four class probabilities, already carried on the result. Showing them
  // is the honest version of "confidence": a headline 55% hides that the
  // runner-up was 40%, which is exactly the near-miss a visitor should see.
  const classScores = classificationResult?.classScores as Record<string, number> | undefined;
  const rankedScores = classScores
    ? Object.entries(classScores).sort((a, b) => b[1] - a[1])
    : [];

  // No clinical claims. This classifier distinguishes tattoo types; it does not
  // assess skin health, and it has never been evaluated for that. Statements
  // such as "no concerning skin lesions detected" or "no signs of allergic
  // reaction" asserted a diagnostic capability the model does not have — in a
  // demonstrator whose whole subject is medical-device regulation, that is
  // precisely the overclaim the MDR exists to prevent. The panel now reports
  // what the model actually did and states its limits.
  const results = {
    tattooDetected: predictedClass !== 'not_tattoo',
    confidence: confidencePct,
  };

  return (
    <section className="min-h-screen bg-background relative flex items-center overflow-hidden py-16">
      {/* Background decoration */}
      <div className="absolute inset-0">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-primary/5 to-transparent" />
      </div>

      <div className="container mx-auto px-4 relative z-10">
        <div className="flex flex-col lg:flex-row items-start gap-8 lg:gap-12">
          {/* Results content */}
          <div className="flex-1 space-y-6 relative">
            <motion.div
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              viewport={{ once: true }}
              className="inline-block px-3 py-1 bg-accent/10 rounded-full text-accent text-sm font-semibold"
            >
              {t('results.res.step')}
            </motion.div>

            {/* Speech bubble positioned at 1/4 height, moved to the right */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              viewport={{ once: true }}
              className="lg:max-w-[320px] absolute"
              style={{ 
                left: '22%', // Moved right from bear's position
                top: '25%', // 1/4 from top
                transform: 'translateY(-50%)'
              }}
            >
              <SpeechBubble direction="left">
                <p className="text-lg font-semibold text-foreground">
                  {t('results.res.bubbleTitle', { name: userName })}
                </p>
                <p className="text-muted-foreground mt-1">
                  {t('results.res.bubbleBody')}
                </p>
              </SpeechBubble>
            </motion.div>

            {/* Results card - half screen on the right */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              viewport={{ once: true }}
              className="glass-card overflow-hidden lg:ml-auto relative"
              style={{ marginLeft: '50%', width: '50%' }}
            >
              {/* DANGER overlay when no regulations */}
              {regState === 'neither' && (
                <div className="absolute inset-0 bg-red-900/90 z-20 flex flex-col items-center justify-center text-white p-8">
                  <ShieldOff className="w-20 h-20 mb-4 text-red-300" />
                  <h3 className="text-3xl font-bold mb-2">{t('results.res.danger.title')}</h3>
                  <p className="text-xl text-center mb-4">{t('results.res.danger.sub')}</p>
                  <div className="bg-white text-black p-6 rounded-xl text-center">
                    <p className="text-4xl font-black">{t('results.res.danger.benign')}</p>
                    <p className="text-sm text-gray-500 mt-2">{t('results.res.danger.note')}</p>
                  </div>
                  <p className="mt-6 text-red-200 text-center max-w-sm">
                    {t('results.res.danger.warn')}
                  </p>
                </div>
              )}

              {/* Warning overlay for partial regulation */}
              {(regState === 'mdrOnly' || regState === 'aiActOnly') && (
                <div className="absolute top-0 left-0 right-0 bg-amber-500 text-black py-2 px-4 z-10 flex items-center justify-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  <span className="font-bold">
                    {regState === 'mdrOnly' ? t('results.res.missing.xai') : t('results.res.missing.clinical')}
                  </span>
                </div>
              )}

              {/* Header */}
              <div className={`p-8 bg-gradient-to-r from-primary/10 to-primary/5 border-b border-border ${(regState === 'mdrOnly' || regState === 'aiActOnly') ? 'mt-10' : ''}`}>
                <h3 className="text-2xl font-bold text-foreground">{t('results.res.header.title')}</h3>
                <p className="text-lg text-muted-foreground">{t('results.res.header.sub')}</p>

                {/* Monitoring status panel removed: it restated shield state
                    already shown in the regulation menu and announced by toast,
                    and pushed the actual detection result down the page. */}
              </div>

              {/* Results grid */}
              <div className="p-8 space-y-8">
                {/* Main metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="p-6 bg-primary/5 rounded-xl border border-primary/20">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-full bg-primary/20 flex items-center justify-center">
                        <Check className="w-7 h-7 text-primary" />
                      </div>
                      <div>
                        <p className="text-lg text-muted-foreground">{t('results.res.detection')}</p>
                        <p className="text-2xl font-bold text-foreground">{detectionLabel}</p>
                      </div>
                    </div>
                  </div>

                  {/* Confidence - hidden or shown based on regulation */}
                  <div className={`p-6 bg-primary/5 rounded-xl border border-primary/20 ${regState === 'aiActOnly' ? 'opacity-40 relative' : ''}`}>
                    {regState === 'aiActOnly' && (
                      <div className="absolute inset-0 bg-gray-200/80 rounded-xl flex items-center justify-center">
                        <span className="text-gray-600 font-bold text-sm">{t('results.res.mdrRequired')}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-full bg-primary/20 flex items-center justify-center">
                        <span className="text-primary font-bold text-lg">
                          {hasResult ? `${num(confidencePct, 0)}%` : '—'}
                        </span>
                      </div>
                      <div>
                        <p className="text-lg text-muted-foreground flex items-center gap-2">{t('results.res.confidence')} <InfoNugget id="results" /></p>
                        <p className={`text-2xl font-bold ${
                          confidenceBand === 'High' ? 'text-emerald-600 dark:text-emerald-400'
                            : confidenceBand === 'Medium' ? 'text-amber-600 dark:text-amber-400'
                            : 'text-red-600 dark:text-red-400'
                        }`}>{hasResult ? t(BAND_KEYS[confidenceBand]) : '—'}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Risk assessment - wrapped with explainability ProtectionGate */}
                <ProtectionGate protectionId="explainability" appliedProtections={appliedProtections} label={t('results.res.gate')}>
                  <div className={`p-6 rounded-xl border ${
                    regState === 'mdrOnly'
                      ? 'bg-amber-50 border-amber-200'
                      : 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800'
                  }`}>
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 ${
                        regState === 'mdrOnly' ? 'bg-amber-100' : 'bg-green-100 dark:bg-green-900'
                      }`}>
                        {regState === 'mdrOnly' ? (
                          <AlertTriangle className="w-6 h-6 text-amber-600" />
                        ) : (
                          <Check className="w-6 h-6 text-green-600 dark:text-green-400" />
                        )}
                      </div>
                      <div>
                        <p className={`text-xl font-semibold ${
                          regState === 'mdrOnly' ? 'text-amber-800' : 'text-green-800 dark:text-green-200'
                        }`}>
                          {regState === 'mdrOnly' ? t('results.res.rec.titleMdr') : t('results.res.rec.titleOk')}
                        </p>
                        <p className={`text-lg mt-1 ${
                          regState === 'mdrOnly' ? 'text-amber-600' : 'text-green-600 dark:text-green-400'
                        }`}>
                          {regState === 'mdrOnly'
                            ? t('results.res.rec.bodyMdr')
                            : t('results.res.rec.bodyOk')}
                        </p>
                      </div>
                    </div>
                  </div>
                </ProtectionGate>

                {/* Replaces the former clinical-advice list with what the
                    model actually produced: the full probability distribution.
                    A single headline number implies more certainty than a
                    4-way softmax carries. */}
                {rankedScores.length > 0 && (
                  <div>
                    <h4 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-primary" />
                      {t('results.res.others')}
                    </h4>
                    <div className="space-y-2">
                      {rankedScores.map(([cls, score], i) => (
                        <div key={cls} className="flex items-center gap-3">
                          <span className={`text-sm w-40 flex-shrink-0 ${
                            i === 0 ? 'font-semibold text-foreground' : 'text-muted-foreground'
                          }`}>
                            {DETECTION_LABELS[cls] ?? cls}
                          </span>
                          <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                i === 0 ? 'bg-primary' : 'bg-muted-foreground/30'
                              }`}
                              style={{ width: `${Math.max(1, score * 100)}%` }}
                            />
                          </div>
                          <span className={`text-sm tabular-nums w-12 text-right ${
                            i === 0 ? 'font-semibold text-foreground' : 'text-muted-foreground'
                          }`}>
                            {num(score * 100, 0)}%
                          </span>
                        </div>
                      ))}
                    </div>
                    {rankedScores.length > 1 &&
                     rankedScores[0][1] - rankedScores[1][1] < 0.10 && (
                      <p className="text-xs text-amber-600 mt-3">
                        {t('results.res.close')}
                      </p>
                    )}
                  </div>
                )}

                {/* Engineer view: Technical details */}
                {perspective === 'engineer' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="p-4 bg-slate-900 rounded-xl text-sm space-y-3"
                  >
                    <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider">{t('results.res.mc.title')}</h4>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-slate-500">{t('results.res.mc.model')}</span>
                        <p className="font-mono text-slate-300">tattoo-detection v1.0</p>
                      </div>
                      <div>
                        <span className="text-slate-500">{t('results.res.mc.task')}</span>
                        <p className="font-mono text-slate-300">image-classification</p>
                      </div>
                      <div>
                        <span className="text-slate-500">{t('results.res.mc.f1')}</span>
                        <p className="font-mono text-slate-300">{t('results.res.mc.f1Value')}</p>
                      </div>
                      <div>
                        <span className="text-slate-500">{t('results.res.mc.acc')}</span>
                        <p className="font-mono text-slate-300">{t('results.res.mc.accValue')}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{t('results.res.mc.accNote')}</p>
                      </div>
                    </div>

                    {classificationResult?.classScores && (
                      <div>
                        <span className="text-xs text-slate-500">{t('results.res.mc.scores')}</span>
                        <div className="mt-1 bg-slate-800 rounded p-2 space-y-1">
                          {/* All four model logits, in LABEL_0..3 order so the
                              engineer view matches the model's real output. */}
                          {([
                            ['real_tattoo', 'LABEL_0 (real_tattoo)'],
                            ['sticker_tattoo', 'LABEL_1 (sticker_tattoo)'],
                            ['pen_drawn', 'LABEL_2 (pen_drawn)'],
                            ['not_tattoo', 'LABEL_3 (not_tattoo)'],
                          ] as const).map(([key, label]) => (
                            <div key={key} className="flex justify-between text-xs">
                              <span className="text-slate-400">{label}</span>
                              <span className="font-mono text-slate-300">
                                {num(classificationResult.classScores[key] ?? 0, 6)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div>
                      <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">{t('results.res.mc.checks')}</span>
                      <div className="mt-2 space-y-2">
                        {([
                          { id: 'ce-marking', short: 'CE', labelKey: 'results.res.mc.p.ce.label', source: 'mdr',
                            detailKey: 'results.res.mc.p.ce.detail' },
                          { id: 'clinical-eval', short: 'CLIN', labelKey: 'results.res.mc.p.clin.label', source: 'mdr',
                            detailKey: 'results.res.mc.p.clin.detail' },
                          { id: 'pms', short: 'PMS', labelKey: 'results.res.mc.p.pms.label', source: 'mdr',
                            detailKey: 'results.res.mc.p.pms.detail' },
                          { id: 'incident', short: 'INC', labelKey: 'results.res.mc.p.inc.label', source: 'mdr',
                            detailKey: 'results.res.mc.p.inc.detail' },
                          { id: 'ifu', short: 'IFU', labelKey: 'results.res.mc.p.ifu.label', source: 'mdr',
                            detailKey: 'results.res.mc.p.ifu.detail' },
                          { id: 'bias-testing', short: 'BIAS', labelKey: 'results.res.mc.p.bias.label', source: 'aiAct',
                            detailKey: 'results.res.mc.p.bias.detail' },
                          { id: 'explainability', short: 'XAI', labelKey: 'results.res.mc.p.xai.label', source: 'aiAct',
                            detailKey: 'results.res.mc.p.xai.detail' },
                          { id: 'drift-monitor', short: 'DRFT', labelKey: 'results.res.mc.p.drift.label', source: 'aiAct',
                            detailKey: 'results.res.mc.p.drift.detail' },
                          { id: 'transparency', short: 'TRNS', labelKey: 'results.res.mc.p.trns.label', source: 'aiAct',
                            detailKey: 'results.res.mc.p.trns.detail' },
                          { id: 'human-oversight', short: 'HUM', labelKey: 'results.res.mc.p.hum.label', source: 'aiAct',
                            detailKey: 'results.res.mc.p.hum.detail' },
                        ] as { id: string; short: string; labelKey: MessageKey; source: string; detailKey: MessageKey }[]).map(p => {
                          const isActive = appliedProtections.includes(p.id);
                          return (
                            <div key={p.id} className={cn(
                              "p-2 rounded-lg border text-xs",
                              isActive ? "bg-slate-800 border-slate-700" : "bg-red-950/50 border-red-800/50"
                            )}>
                              <div className="flex items-center gap-2 mb-1">
                                <span className={cn(
                                  "px-1.5 py-0.5 rounded text-[10px] font-bold",
                                  isActive ? (p.source === 'mdr' ? "bg-blue-600 text-white" : "bg-green-600 text-white") : "bg-red-800 text-red-300"
                                )}>
                                  {p.short}
                                </span>
                                <span className={cn("font-semibold", isActive ? "text-slate-200" : "text-red-400")}>
                                  {t(p.labelKey)}
                                </span>
                                <span className={cn("ml-auto text-[10px]", isActive ? "text-green-400" : "text-red-400")}>
                                  {isActive ? t('results.res.mc.active') : t('results.res.mc.disabled')}
                                </span>
                              </div>
                              <p className={cn("leading-relaxed", isActive ? "text-slate-400" : "text-red-400/60 line-through")}>
                                {t(p.detailKey)}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}

                {/*
                  Action buttons.
                  When Human Oversight is OFF we don't hard-block navigation -
                  the shield toggles only live in Under-the-Hood, so trapping
                  the user here would leave them with no way out. Instead, we
                  reframe the primary button as "Go under the hood (enable
                  Human Oversight there)", same action as Confirm, just a
                  message that teaches the lesson instead of stonewalling.
                */}
                <div className="flex flex-col gap-4 pt-6 border-t border-border">
                  {!appliedProtections.includes('human-oversight') && (
                    <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-amber-800 text-sm">
                      <p className="font-semibold">{t('results.res.oversight.title')}</p>
                      <p className="text-xs mt-1">
                        {tRich('results.res.oversight.body', { em: c => <em>{c}</em> })}
                      </p>
                    </div>
                  )}
                  <div className="flex items-center justify-end gap-2 text-sm text-muted-foreground">
                    {t('results.res.about')} <InfoNugget id="confirm" />
                  </div>
                  <div className="flex flex-col sm:flex-row gap-4">
                    <Button
                      onClick={onConfirm}
                      className="flex-1 h-auto min-h-16 py-2 whitespace-normal text-center text-lg font-bold rounded-xl shadow-soft hover:shadow-medium transition-all duration-300 bg-primary hover:bg-primary/90 text-primary-foreground"
                    >
                      <Check className="mr-2 w-5 h-5" />
                      {appliedProtections.includes('human-oversight')
                        ? t('results.res.btn.confirm')
                        : t('results.res.btn.enable')}
                    </Button>
                    <Button
                      onClick={onDecline}
                      variant="outline"
                      className="flex-1 h-auto min-h-16 py-2 whitespace-normal text-center text-lg font-bold border-2 border-destructive/30 text-destructive hover:bg-destructive/5 rounded-xl transition-all duration-300"
                    >
                      <X className="mr-2 w-5 h-5" />
                      {t('results.res.btn.decline')}
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
