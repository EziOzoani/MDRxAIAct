/**
 * Purpose:
 *   Step 1: asks for the visitor's name.
 *
 * Changes:
 *   2026-12-22: Visible text moved to the i18n layer (src/i18n/en/flow.ts).
 */
import { motion } from 'framer-motion';
import { useState } from 'react';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { ArrowRight, FileText, Eye, Shield, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { allProtections, type RegState } from '../RegulationMenu';
import { useI18n } from '@/i18n/LanguageContext';

// Helper to get protection info
const getProtectionInfo = (id: string) => allProtections.find(p => p.id === id);

interface NameInputSectionProps {
  onSubmit: (name: string) => void;
  regState?: RegState;
  appliedProtections?: string[];
}

export function NameInputSection({ onSubmit, regState = 'both', appliedProtections = [] }: NameInputSectionProps) {
  const { t } = useI18n();
  const [name, setName] = useState('');

  // Check protections relevant to this step
  const hasIfu = appliedProtections.includes('ifu');
  const hasTransparency = appliedProtections.includes('transparency');
  const sectionProtections = ['ifu', 'transparency'];
  const activeCount = sectionProtections.filter(p => appliedProtections.includes(p)).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onSubmit(name.trim());
    }
  };

  return (
    <section className="min-h-screen bg-background relative flex flex-col">
      {/* Space for bear peeking from top */}
      <div className="h-32" />

      {/* Sheet/Form held by bear */}
      <div className="flex-1 flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          viewport={{ once: true }}
          className="w-full max-w-lg relative z-[26] mt-20"
        >
          {/* Paper sheet effect */}
          <div className="glass-card p-8 md:p-12 relative bg-card/95 backdrop-blur-md">
            {/* Paper fold effect */}
            <div className="absolute top-0 right-0 w-12 h-12 bg-gradient-to-bl from-muted to-transparent rounded-bl-2xl" />
            
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <motion.div
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.5 }}
                  viewport={{ once: true }}
                  className="inline-block px-3 py-1 bg-accent/10 rounded-full text-accent text-sm font-semibold"
                >
                  {t('flow.name.step')}
                </motion.div>
                <h2 className="text-2xl md:text-3xl font-bold text-foreground">
                  {t('flow.name.title')}
                </h2>
                <p className="text-muted-foreground">
                  {t('flow.name.intro')}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="name" className="text-sm font-medium text-foreground">
                    {t('flow.name.label')}
                  </label>
                  <Input
                    id="name"
                    type="text"
                    placeholder={t('flow.name.placeholder')}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-14 text-lg bg-background border-2 border-border focus:border-primary transition-colors rounded-xl"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={!name.trim()}
                  className="w-full h-14 text-lg font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl shadow-soft hover:shadow-medium transition-all duration-300 disabled:opacity-50"
                >
                  {t('flow.name.cta')}
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </form>

            </div>
          </div>
        </motion.div>
      </div>

      {/* Decorative elements */}
      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-secondary/30 to-transparent pointer-events-none" />
    </section>
  );
}
