import { PublicAnchor, PublicEmail } from '@/components/content/PublicEmail';
import { ArrowUpRight, Copy, Mail } from 'lucide-react';
import { Twitter } from '@/components/ui/brandIcons';
import { DiscordIcon } from '@/components/ui/DiscordIcon';
import { useCopyText } from '@/hooks/useCopyText';
import { contactEmail } from '@/lib/contact';
import { useTranslations } from '@/hooks/useTranslations';

type ContactMethodsProps = {
  className?: string;
  thirdMethod?: 'form' | 'email';
};

export function ContactMethods({ className = '', thirdMethod = 'form' }: ContactMethodsProps) {
  const t = useTranslations('Contact');

  const copy = useCopyText();
  const copyDiscordUsername = () => {
    void copy('@xaki67', t('discordCopied'));
  };

  const scrollToContactForm = () => {
    document.getElementById('contact-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const itemClass =
    'group flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-3 text-left transition-colors hover:border-border-hover hover:bg-muted/50';
  const badge = 'flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground transition-colors group-hover:text-foreground';
  const hint = 'ml-auto size-3.5 shrink-0 text-muted-foreground/60 transition-[color,transform] group-hover:text-foreground';

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-3 gap-2.5 ${className}`.trim()}>
      <a
        href="https://x.com/real_Aki"
        target="_blank"
        rel="noopener noreferrer"
        className={itemClass}
        aria-label="X @real_Aki"
      >
        <span className={badge}><Twitter className="size-4" strokeWidth={1.5} /></span>
        <span className="min-w-0">
          <span className="block text-[10px] font-mono uppercase tracking-wider text-muted-foreground">X</span>
          <span className="block truncate text-[13px] text-foreground">@real_Aki</span>
        </span>
        <ArrowUpRight aria-hidden="true" className={`${hint} group-hover:-translate-y-0.5 group-hover:translate-x-0.5`} />
      </a>

      <button type="button" onClick={copyDiscordUsername} className={itemClass} aria-label="Discord @xaki67">
        <span className={badge}><DiscordIcon aria-hidden="true" className="size-4" /></span>
        <span className="min-w-0">
          <span className="block text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Discord</span>
          <span className="block truncate text-[13px] text-foreground">@xaki67</span>
        </span>
        <Copy aria-hidden="true" className={hint} />
      </button>

      {thirdMethod === 'email' ? (
        <PublicAnchor href={`mailto:${contactEmail}`} className={itemClass}>
          <span className={badge}><Mail className="size-4" strokeWidth={1.5} /></span>
          <span className="min-w-0">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-muted-foreground">Email</span>
            <span className="block truncate text-[13px] text-foreground"><PublicEmail text={contactEmail} /></span>
          </span>
          <ArrowUpRight aria-hidden="true" className={`${hint} group-hover:-translate-y-0.5 group-hover:translate-x-0.5`} />
        </PublicAnchor>
      ) : (
        <button type="button" onClick={scrollToContactForm} className={itemClass}>
          <span className={badge}><Mail className="size-4" strokeWidth={1.5} /></span>
          <span className="min-w-0">
            <span className="block text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{t('formLabel')}</span>
            <span className="block truncate text-[13px] text-foreground">{t('formContact')}</span>
          </span>
        </button>
      )}
    </div>
  );
}
