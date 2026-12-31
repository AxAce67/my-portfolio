import { useTranslations } from '@/hooks/useTranslations';
import { ArrowUpRight, Copy } from 'lucide-react';
import { ScrollReveal, StaggerContainer, StaggerItem } from '@/components/ui/ScrollReveal';
import { toast } from 'sonner';
import type { MutualLink } from '@/lib/content/publicContent';

export default function MutualLinksSection({ links }: { links: MutualLink[] }) {
  const t = useTranslations('MutualLinks');
  const contactT = useTranslations('Contact');

  return (
    <section id="links" className="py-10 sm:py-12 lg:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal delay={0.1}>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight mb-2">{t('heading')}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mb-5 sm:mb-6">{t('subtitle')}</p>
        </ScrollReveal>

        {links.length > 0 ? (
          <StaggerContainer className="grid grid-cols-1 gap-2.5 md:grid-cols-2" staggerDelay={0.04}>
            {links.map((link) => (
              <StaggerItem key={link.id} className="h-full">
                <a
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-3 transition-colors hover:border-border-hover min-[420px]:flex-row min-[420px]:items-center"
                >
                  {/* link banners are 200x40 by convention; show them at that size so they stay sharp */}
                  <span className="relative flex h-10 w-[200px] shrink-0 items-center justify-center overflow-hidden rounded-[3px] bg-muted">
                    {link.banner_url ? (
                      <img src={link.banner_url} alt={link.name} width={200} height={40} className="h-10 w-[200px] object-contain" loading="lazy" />
                    ) : (
                      <span className="truncate px-3 font-mono text-[11px] text-muted-foreground">{link.name}</span>
                    )}
                    <span className="pointer-events-none absolute inset-0 rounded-[3px] ring-1 ring-inset ring-foreground/8" />
                  </span>
                  <span className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold tracking-tight">{link.name}</span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {link.description || link.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                      </span>
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-colors group-hover:text-foreground" strokeWidth={1.7} />
                  </span>
                </a>
              </StaggerItem>
            ))}
          </StaggerContainer>
        ) : null}

        <ScrollReveal delay={links.length > 0 ? 0.22 : 0.15}>
          <div className={`rounded-[1.25rem] border border-dashed border-border-hover/70 p-5 sm:p-6 ${links.length > 0 ? 'mt-5' : ''}`}>
            <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-center md:gap-10">
              <div>
                <p className="text-[15px] font-semibold tracking-tight">{t('ctaTitle')}</p>
                <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-muted-foreground">{t('empty')}</p>
                <a
                  href="#contact"
                  onClick={(event) => {
                    event.preventDefault();
                    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="btn-outline mt-4 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs"
                >
                  {t('ctaContact')}
                  <ArrowUpRight className="h-3.5 w-3.5 rotate-90" strokeWidth={1.7} />
                </a>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-[11px] font-mono uppercase tracking-wider text-muted-foreground">{t('siteInfo')}</p>
                <dl className="mt-3 space-y-2 text-[13px]">
                  {([['Name', "Aki's Portfolio"], ['URL', 'https://aki.sh'], ['Banner', 'https://aki.sh/banner.png']] as const).map(([label, value]) => (
                    <div key={label} className="flex items-center gap-3">
                      <dt className="w-12 shrink-0 font-mono text-[11px] text-muted-foreground">{label}</dt>
                      <dd className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => void navigator.clipboard.writeText(value).then(() => toast.success(contactT('copied', { value })))}
                          className="group/copy flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-2.5 py-1.5 font-mono text-[12px] transition-colors hover:border-border-hover"
                        >
                          <span className="truncate">{value}</span>
                          <Copy aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover/copy:text-foreground" />
                        </button>
                      </dd>
                    </div>
                  ))}
                </dl>
                <img src="/banner.png" loading="lazy" alt="aki.sh — Aki's Portfolio" width={200} height={40} className="mt-3 ml-[3.75rem] block h-10 w-[200px] rounded-[3px]" />
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
