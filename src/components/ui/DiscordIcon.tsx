export function DiscordIcon({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block bg-current ${className ?? ''}`}
      style={{ mask: 'url(/brands/stack/discord.svg) center / contain no-repeat' }}
    />
  );
}
