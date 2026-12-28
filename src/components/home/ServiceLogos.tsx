'use client';

import { useMarquee } from '@/hooks/useMarquee';
import { ScrollReveal } from '@/components/ui/ScrollReveal';

// ratio: width / height of the logo file. showName: the file is only an icon, so the name is set as text.
// heavy: tall or bold letters, drawn a little smaller to look the same size as the others.
const services = [
  { name: 'Seeqk', href: 'https://seeqk.com', logo: 'seeqk', ratio: 794.4 / 212.2, heavy: true },
  { name: 'Atlas', href: 'https://atlas.aki.sh', logo: 'atlas', ratio: 693.2 / 150.4 },
  { name: 'OpenKYC-JP', href: 'https://openkyc.me', logo: 'openkyc', ratio: 888.8 / 159.2 },
  { name: 'CraftMCP', href: 'https://craftmcp.aki.sh', logo: 'craftmcp', ratio: 755.625 / 139.5 },
  { name: 'CraftShelf', href: 'https://shelf.aki.sh', logo: 'craftshelf', ratio: 764 / 154 },
  { name: 'CordPilot', href: 'https://cordpilot.aki.sh', logo: 'cordpilot', ratio: 751.875 / 148.875 },
  { name: 'PWave', href: 'https://pwave.aki.sh', logo: 'pwave', ratio: 642 / 791, showName: true },
  { name: 'Resender', href: 'https://resender.aki.sh', logo: 'resender', ratio: 125.55 / 28 },
  { name: 'MineSeeds', href: 'https://mineseeds.aki.sh', logo: 'mineseeds', ratio: 731.4 / 98.8, heavy: true },
  { name: 'net.aki.sh', href: 'https://net.aki.sh', logo: 'net', ratio: 1, showName: true },
];

// enough repeats to fill the widest layout while one copy scrolls out
const COPIES = 4;

// The logo files are single-color shapes used as masks, so they follow the text color in both themes.
export default function ServiceLogos() {
  const { boxRef, trackRef, boxProps } = useMarquee({ speed: 30, copies: COPIES });

  return (
    <ScrollReveal delay={0.15}>
      <div
        ref={boxRef}
        {...boxProps}
        className="mb-5 cursor-grab touch-pan-y select-none overflow-hidden py-1 mask-[linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] active:cursor-grabbing sm:mb-7"
      >
        <div ref={trackRef} className="flex w-max gap-10 will-change-transform sm:gap-16">
          {Array.from({ length: COPIES }, (_, copy) => (
            <ul key={copy} aria-hidden={copy > 0 || undefined} className="flex shrink-0 items-center gap-10 sm:gap-16">
              {services.map(({ name, href, logo, ratio, showName, heavy }) => {
                const mask = `url(/brands/services/${logo}.svg) center / contain no-repeat`;
                return (
                  <li key={logo} className="shrink-0">
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      tabIndex={copy > 0 ? -1 : undefined}
                      className="flex min-h-11 items-center gap-2 whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <span aria-hidden="true" className={`shrink-0 bg-current ${heavy ? 'h-[21px] sm:h-[25px]' : 'h-6 sm:h-7'}`} style={{ aspectRatio: ratio, mask, WebkitMask: mask }} />
                      <span className={showName ? 'text-[17px] font-semibold tracking-tight sm:text-[19px]' : 'sr-only'}>{name}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      </div>
    </ScrollReveal>
  );
}
