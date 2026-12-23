/**
 * Changes:
 *   2026-12-22: i18n. allProtections gained labelKey and descriptionKey (text in src/i18n/en/nuggets.ts); label and description stay as English fallback.
 */
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Shield, Brain, ChevronRight, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/i18n/LanguageContext';

export type RegState = 'both' | 'mdrOnly' | 'aiActOnly' | 'neither';

interface RegulationMenuProps {
  regState: RegState;
  onRegStateChange: (state: RegState) => void;
  appliedProtections: string[];
  onProtectionToggle: (protectionId: string) => void;
}

// All available protections with their source regulation.
// 2026-12-22: labelKey/descriptionKey are the message keys; label/description stay as the English fallback.
export const allProtections = [
  // MDR protections
  { id: 'ce-marking', label: 'CE Marking', labelKey: 'nuggets.protection.ce-marking.label' as const, short: 'CE', source: 'mdr' as const, description: 'Conformity assessment', descriptionKey: 'nuggets.protection.ce-marking.description' as const },
  { id: 'clinical-eval', label: 'Clinical Evaluation', labelKey: 'nuggets.protection.clinical-eval.label' as const, short: 'CLIN', source: 'mdr' as const, description: 'Clinical evidence requirements', descriptionKey: 'nuggets.protection.clinical-eval.description' as const },
  { id: 'pms', label: 'Post-Market Surveillance', labelKey: 'nuggets.protection.pms.label' as const, short: 'PMS', source: 'mdr' as const, description: 'Ongoing safety monitoring', descriptionKey: 'nuggets.protection.pms.description' as const },
  { id: 'incident', label: 'Incident Reporting', labelKey: 'nuggets.protection.incident.label' as const, short: 'INC', source: 'mdr' as const, description: 'Adverse event reporting', descriptionKey: 'nuggets.protection.incident.description' as const },
  { id: 'ifu', label: 'Instructions for Use', labelKey: 'nuggets.protection.ifu.label' as const, short: 'IFU', source: 'mdr' as const, description: 'User documentation', descriptionKey: 'nuggets.protection.ifu.description' as const },
  // AI Act protections
  { id: 'bias-testing', label: 'Bias Testing', labelKey: 'nuggets.protection.bias-testing.label' as const, short: 'BIAS', source: 'aiAct' as const, description: 'Demographic fairness checks', descriptionKey: 'nuggets.protection.bias-testing.description' as const },
  { id: 'explainability', label: 'Explainability', labelKey: 'nuggets.protection.explainability.label' as const, short: 'XAI', source: 'aiAct' as const, description: 'Model decision transparency', descriptionKey: 'nuggets.protection.explainability.description' as const },
  { id: 'drift-monitor', label: 'Drift Monitoring', labelKey: 'nuggets.protection.drift-monitor.label' as const, short: 'DRFT', source: 'aiAct' as const, description: 'Performance degradation detection', descriptionKey: 'nuggets.protection.drift-monitor.description' as const },
  { id: 'transparency', label: 'Transparency', labelKey: 'nuggets.protection.transparency.label' as const, short: 'TRNS', source: 'aiAct' as const, description: 'AI system disclosure', descriptionKey: 'nuggets.protection.transparency.description' as const },
  { id: 'human-oversight', label: 'Human Oversight', labelKey: 'nuggets.protection.human-oversight.label' as const, short: 'HUM', source: 'aiAct' as const, description: 'Human-in-the-loop requirements', descriptionKey: 'nuggets.protection.human-oversight.description' as const },
];

export function RegulationMenu({
  regState,
  onRegStateChange,
  appliedProtections,
  onProtectionToggle
}: RegulationMenuProps) {
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);

  const mdrEnabled = regState === 'both' || regState === 'mdrOnly';
  const aiActEnabled = regState === 'both' || regState === 'aiActOnly';

  const handleMdrToggle = () => {
    if (mdrEnabled && aiActEnabled) {
      onRegStateChange('aiActOnly');
    } else if (mdrEnabled && !aiActEnabled) {
      onRegStateChange('neither');
    } else if (!mdrEnabled && aiActEnabled) {
      onRegStateChange('both');
    } else {
      onRegStateChange('mdrOnly');
    }
  };

  const handleAiActToggle = () => {
    if (aiActEnabled && mdrEnabled) {
      onRegStateChange('mdrOnly');
    } else if (aiActEnabled && !mdrEnabled) {
      onRegStateChange('neither');
    } else if (!aiActEnabled && mdrEnabled) {
      onRegStateChange('both');
    } else {
      onRegStateChange('aiActOnly');
    }
  };

  const mdrProtections = allProtections.filter(p => p.source === 'mdr');
  const aiActProtections = allProtections.filter(p => p.source === 'aiAct');

  return (
    <>
      {/* Hamburger Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed top-4 right-4 z-50 p-3 bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
        aria-label="Open regulation menu"
      >
        <Menu className="w-6 h-6 text-slate-700 dark:text-slate-300" />
      </button>

      {/* No overlay - page stays fully visible when menu is open */}

      {/* Slide-out Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-80 bg-white dark:bg-slate-900 shadow-2xl z-50 overflow-y-auto"
          >
            {/* Header */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200">Regulation Controls</h2>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Main Toggles */}
            <div className="p-4 space-y-4">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Regulations</h3>

              {/* MDR Toggle */}
              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center",
                    mdrEnabled ? "bg-blue-500" : "bg-slate-300 dark:bg-slate-600"
                  )}>
                    <Shield className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">MDR</p>
                    <p className="text-xs text-slate-500">Medical Device Regulation</p>
                  </div>
                </div>
                <button
                  onClick={handleMdrToggle}
                  className={cn(
                    "relative w-12 h-6 rounded-full transition-colors",
                    mdrEnabled ? "bg-blue-500" : "bg-slate-300 dark:bg-slate-600"
                  )}
                >
                  <motion.div
                    className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow"
                    animate={{ left: mdrEnabled ? 'calc(100% - 22px)' : '2px' }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                </button>
              </div>

              {/* AI Act Toggle */}
              <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-xl">
                <div className="flex items-center gap-3">
                  <div className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center",
                    aiActEnabled ? "bg-green-500" : "bg-slate-300 dark:bg-slate-600"
                  )}>
                    <Brain className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">AI Act</p>
                    <p className="text-xs text-slate-500">EU Artificial Intelligence Act</p>
                  </div>
                </div>
                <button
                  onClick={handleAiActToggle}
                  className={cn(
                    "relative w-12 h-6 rounded-full transition-colors",
                    aiActEnabled ? "bg-green-500" : "bg-slate-300 dark:bg-slate-600"
                  )}
                >
                  <motion.div
                    className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow"
                    animate={{ left: aiActEnabled ? 'calc(100% - 22px)' : '2px' }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                </button>
              </div>
            </div>

            {/* Protection Shields */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-700">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">
                Protection Shields
                <span className="ml-2 text-xs font-normal normal-case">(click to toggle)</span>
              </h3>

              {/* MDR Protections */}
              <div className="mb-4">
                <p className={cn(
                  "text-sm font-medium mb-2 flex items-center gap-1",
                  mdrEnabled ? "text-blue-600" : "text-slate-400"
                )}>
                  <Shield className="w-4 h-4" />
                  MDR Protections
                </p>
                <div className="flex flex-wrap gap-2">
                  {mdrProtections.map((protection) => {
                    const isApplied = appliedProtections.includes(protection.id);
                    const isAvailable = mdrEnabled;

                    return (
                      <div key={protection.id} className="group relative">
                        <button
                          onClick={() => isAvailable && onProtectionToggle(protection.id)}
                          disabled={!isAvailable}
                          className={cn(
                            "relative px-3 py-2 rounded-lg text-sm font-medium transition-all",
                            isAvailable && isApplied
                              ? "bg-blue-500 text-white shadow-md hover:bg-blue-600"
                              : isAvailable && !isApplied
                              ? "bg-blue-100 text-blue-700 border-2 border-dashed border-blue-300 hover:border-blue-500"
                              : "bg-slate-100 text-slate-400 cursor-not-allowed"
                          )}
                        >
                          {protection.short}
                          {isApplied && isAvailable && (
                            <Check className="absolute -top-1 -right-1 w-4 h-4 bg-white text-blue-500 rounded-full" />
                          )}
                        </button>
                        {/* Tooltip */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-slate-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg">
                          <div className="font-bold">{t(protection.labelKey)}</div>
                          <div className="text-slate-300">{t(protection.descriptionKey)}</div>
                          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* AI Act Protections */}
              <div>
                <p className={cn(
                  "text-sm font-medium mb-2 flex items-center gap-1",
                  aiActEnabled ? "text-green-600" : "text-slate-400"
                )}>
                  <Brain className="w-4 h-4" />
                  AI Act Protections
                </p>
                <div className="flex flex-wrap gap-2">
                  {aiActProtections.map((protection) => {
                    const isApplied = appliedProtections.includes(protection.id);
                    const isAvailable = aiActEnabled;

                    return (
                      <div key={protection.id} className="group relative">
                        <button
                          onClick={() => isAvailable && onProtectionToggle(protection.id)}
                          disabled={!isAvailable}
                          className={cn(
                            "relative px-3 py-2 rounded-lg text-sm font-medium transition-all",
                            isAvailable && isApplied
                              ? "bg-green-500 text-white shadow-md hover:bg-green-600"
                              : isAvailable && !isApplied
                              ? "bg-green-100 text-green-700 border-2 border-dashed border-green-300 hover:border-green-500"
                              : "bg-slate-100 text-slate-400 cursor-not-allowed"
                          )}
                        >
                          {protection.short}
                          {isApplied && isAvailable && (
                            <Check className="absolute -top-1 -right-1 w-4 h-4 bg-white text-green-500 rounded-full" />
                          )}
                        </button>
                        {/* Tooltip */}
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-slate-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg">
                          <div className="font-bold">{t(protection.labelKey)}</div>
                          <div className="text-slate-300">{t(protection.descriptionKey)}</div>
                          <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Summary */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-slate-600 dark:text-slate-400">Active Protections</span>
                <span className="text-lg font-bold text-slate-800 dark:text-slate-200">
                  {appliedProtections.length} / {allProtections.length}
                </span>
              </div>
              <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <motion.div
                  className={cn(
                    "h-full rounded-full",
                    appliedProtections.length === allProtections.length
                      ? "bg-green-500"
                      : appliedProtections.length >= allProtections.length / 2
                      ? "bg-amber-500"
                      : "bg-red-500"
                  )}
                  animate={{ width: `${(appliedProtections.length / allProtections.length) * 100}%` }}
                  transition={{ type: 'spring', stiffness: 100, damping: 20 }}
                />
              </div>
              <p className="text-xs text-slate-500 mt-2 text-center">
                {regState === 'neither' && "No regulations active - patient at risk!"}
                {regState === 'mdrOnly' && "MDR only - missing AI-specific protections"}
                {regState === 'aiActOnly' && "AI Act only - missing medical device requirements"}
                {regState === 'both' && appliedProtections.length < allProtections.length && "Some protections disabled"}
                {regState === 'both' && appliedProtections.length === allProtections.length && "Full protection active!"}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
