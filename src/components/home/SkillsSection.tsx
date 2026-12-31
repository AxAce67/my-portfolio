import { useTranslations } from '@/hooks/useTranslations';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Code2, Globe, Sparkles, Server } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import TechStackSection from '@/components/sections/TechStackSection';

type SkillCategory = 'Languages' | 'Web' | 'Infra' | 'AI';
type SkillItem = {
  name: string;
  category: SkillCategory;
  featured?: boolean;
  logo: string;
  hasDarkVariant?: boolean;
  level?: 'main' | 'familiar' | 'learning';
};

const brandLogo = (slug: string) => `/brands/stack/${slug}.svg`;

const sampleSkills: SkillItem[] = [
  { name: 'TypeScript', category: 'Languages', featured: true, logo: brandLogo('typescript'), level: 'main' },
  { name: 'Python', category: 'Languages', featured: true, logo: brandLogo('python'), level: 'main' },
  { name: 'Bash', category: 'Languages', logo: brandLogo('bash'), hasDarkVariant: true, level: 'familiar' },
  { name: 'SQL', category: 'Languages', logo: brandLogo('sql'), hasDarkVariant: true, level: 'familiar' },
  { name: 'HTML / CSS', category: 'Languages', logo: brandLogo('html'), level: 'familiar' },

  { name: 'Next.js', category: 'Web', featured: true, logo: brandLogo('nextjs'), level: 'main' },
  { name: 'React', category: 'Web', featured: true, logo: brandLogo('react'), hasDarkVariant: true, level: 'main' },
  { name: 'Tailwind CSS', category: 'Web', logo: brandLogo('tailwindcss'), level: 'familiar' },
  { name: 'Appwrite', category: 'Web', logo: brandLogo('appwrite'), level: 'familiar' },
  { name: 'Framer Motion', category: 'Web', logo: brandLogo('motion'), hasDarkVariant: true, level: 'familiar' },

  { name: 'Docker', category: 'Infra', featured: true, logo: brandLogo('docker'), level: 'main' },
  { name: 'Linux', category: 'Infra', featured: true, logo: brandLogo('linux'), level: 'main' },
  { name: 'Dokploy', category: 'Infra', logo: brandLogo('dokploy'), hasDarkVariant: true, level: 'familiar' },
  { name: 'Cloudflare', category: 'Infra', logo: brandLogo('cloudflare'), level: 'familiar' },
  { name: 'BIRD (dn42)', category: 'Infra', logo: brandLogo('bird'), hasDarkVariant: true, level: 'familiar' },

  { name: 'Claude Code', category: 'AI', featured: true, logo: brandLogo('claude'), level: 'main' },
  { name: 'ChatGPT / Codex', category: 'AI', featured: true, logo: brandLogo('openai'), hasDarkVariant: true, level: 'main' },
  { name: 'Gemini', category: 'AI', logo: brandLogo('gemini'), level: 'familiar' },
  { name: 'Cursor', category: 'AI', logo: brandLogo('cursor'), hasDarkVariant: true, level: 'familiar' },
  { name: 'Antigravity', category: 'AI', logo: brandLogo('antigravity'), level: 'familiar' },
];

export default function SkillsSection() {
  const t = useTranslations('Skills');
  const techT = useTranslations('TechStack');
  const categories: SkillCategory[] = ['Languages', 'Web', 'Infra', 'AI'];
  const [selectedCategory, setSelectedCategory] = useState<SkillCategory>('Languages');
  const categoryLabels: Record<SkillCategory, string> = {
    Languages: t('categories.languages'),
    Web: t('categories.web'),
    Infra: t('categories.infra'),
    AI: t('categories.ai'),
  };
  const categoryDescriptions: Record<SkillCategory, string> = {
    Languages: t('descriptions.languages'),
    Web: t('descriptions.web'),
    Infra: t('descriptions.infra'),
    AI: t('descriptions.ai'),
  };
  const categoryIcons: Record<SkillCategory, ReactNode> = {
    Languages: <Code2 className="w-4 h-4" strokeWidth={1.5} />,
    Web: <Globe className="w-4 h-4" strokeWidth={1.5} />,
    Infra: <Server className="w-4 h-4" strokeWidth={1.5} />,
    AI: <Sparkles className="w-4 h-4" strokeWidth={1.5} />,
  };
  const levelLabels: Record<string, string> = {
    main: t('levels.main'),
    familiar: t('levels.familiar'),
    learning: t('levels.learning'),
  };

  const selectedSkills = sampleSkills.filter((s) => s.category === selectedCategory);

  return (
    <section id="skills" className="py-10 sm:py-12 lg:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal delay={0.1}>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight mb-2">{t('heading')} &amp; {techT('heading')}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mb-5 sm:mb-6">{t('subtitle')}</p>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        <div className="lg:col-span-5">
          <div className="grid grid-cols-4 gap-1 w-full rounded-xl border border-border p-1 bg-muted mb-4">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex w-full items-center justify-center gap-1 px-1 py-2.5 rounded-lg text-[12px] font-mono transition-all duration-200 ${selectedCategory === cat
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-foreground/70 hover:text-foreground'
                  }`}
                aria-label={categoryLabels[cat]}
                aria-pressed={selectedCategory === cat}
              >
                <span className={`transition-colors ${selectedCategory === cat ? 'text-foreground' : 'text-foreground/60'}`}>
                  {categoryIcons[cat]}
                </span>
                <span className="min-w-0 [overflow-wrap:anywhere] leading-tight hidden min-[380px]:inline">{categoryLabels[cat]}</span>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={selectedCategory}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {/* animate a wrapper: bento-card's own transform transition makes the motion run twice */}
              <div className="bento-card bento-card--static p-4 hover:border-border">
              <p className="text-[11px] text-muted-foreground font-mono mb-4">{categoryDescriptions[selectedCategory]}</p>
              <div className="space-y-2">
                {selectedSkills.map(({ name, logo, hasDarkVariant, featured }) => (
                  <div
                    key={name}
                    className={`skill-item-card flex items-center gap-3 rounded-xl border px-3.5 py-3 transition-all duration-200 ${featured
                      ? 'border-border-hover bg-muted/80'
                      : 'border-border bg-muted/40'
                      }`}
                  >
                    <span className="shrink-0 w-8 h-8 rounded-lg bg-background border border-border flex items-center justify-center">
                      <BrandLogo src={logo} alt="" size={18} hasDarkVariant={hasDarkVariant} className="w-[18px] h-[18px]" />
                    </span>
                    <span className="flex-1 text-[13px] font-mono text-foreground/95 tracking-tight">{name}</span>
                        {featured && (
                          <span className="text-[9px] font-mono tracking-wider uppercase px-2 py-0.5 rounded-full bg-foreground/10 text-foreground/80">
                            {levelLabels['main']}
                          </span>
                        )}
                  </div>
                ))}
              </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="lg:col-span-7 min-w-0">
          <TechStackSection embedded />
        </div>
        </div>
      </div>
    </section>
  );
}
