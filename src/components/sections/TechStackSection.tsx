'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from '@/hooks/useTranslations';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { BrandLogo } from '@/components/ui/BrandLogo';

type TechItem = {
  name: string;
  logo: string;
  hasDarkVariant?: boolean;
  brandColor: string;
};

const stack = (slug: string) => `/brands/stack/${slug}.svg`;

const techStack: TechItem[] = [
  { name: 'TypeScript', logo: stack('typescript'), brandColor: '#3178C6' },
  { name: 'JavaScript', logo: stack('javascript'), brandColor: '#F7DF1E' },
  { name: 'Python', logo: stack('python'), brandColor: '#3776AB' },
  { name: 'PHP', logo: stack('php'), hasDarkVariant: true, brandColor: '#777BB4' },
  { name: 'Dart', logo: stack('dart'), brandColor: '#0175C2' },
  { name: 'Swift', logo: stack('swift'), brandColor: '#F05138' },
  { name: 'Java', logo: stack('java'), brandColor: '#E76F00' },
  { name: 'SQL', logo: stack('sql'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'HTML', logo: stack('html'), brandColor: '#E34F26' },
  { name: 'CSS', logo: stack('css'), brandColor: '#1572B6' },
  { name: 'Bash', logo: stack('bash'), hasDarkVariant: true, brandColor: '#4EAA25' },
  { name: 'YAML', logo: stack('yaml'), brandColor: '#CB171E' },
  { name: 'Markdown', logo: stack('markdown'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'React', logo: stack('react'), hasDarkVariant: true, brandColor: '#61DAFB' },
  { name: 'Next.js', logo: stack('nextjs'), brandColor: '#999999' },
  { name: 'Astro', logo: stack('astro'), hasDarkVariant: true, brandColor: '#BC52EE' },
  { name: 'Node.js', logo: stack('nodejs'), brandColor: '#5FA04E' },
  { name: 'Vite', logo: stack('vite'), brandColor: '#9135FF' },
  { name: 'Tailwind CSS', logo: stack('tailwindcss'), brandColor: '#06B6D4' },
  { name: 'Three.js', logo: stack('threejs'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'Framer Motion', logo: stack('motion'), hasDarkVariant: true, brandColor: '#FFF312' },
  { name: 'BlockNote', logo: stack('blocknote'), brandColor: '#7C5CFC' },
  { name: 'i18next', logo: stack('i18next'), brandColor: '#26A69A' },
  { name: 'MapLibre', logo: stack('maplibre'), brandColor: '#396CB2' },
  { name: 'OpenStreetMap', logo: stack('openstreetmap'), brandColor: '#7EBC6F' },
  { name: 'Flutter', logo: stack('flutter'), brandColor: '#02569B' },
  { name: 'FastAPI', logo: stack('fastapi'), brandColor: '#009688' },
  { name: 'Flask', logo: stack('flask'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'Appwrite', logo: stack('appwrite'), brandColor: '#FD366E' },
  { name: 'Supabase', logo: stack('supabase'), brandColor: '#3FCF8E' },
  { name: 'PostgreSQL', logo: stack('postgresql'), brandColor: '#4169E1' },
  { name: 'MySQL', logo: stack('mysql'), hasDarkVariant: true, brandColor: '#4479A1' },
  { name: 'MariaDB', logo: stack('mariadb'), brandColor: '#C0765A' },
  { name: 'SQLite', logo: stack('sqlite'), brandColor: '#0F80CC' },
  { name: 'Redis', logo: stack('redis'), brandColor: '#FF4438' },
  { name: 'MongoDB', logo: stack('mongodb'), brandColor: '#47A248' },
  { name: 'ClickHouse', logo: stack('clickhouse'), brandColor: '#FFCC01' },
  { name: 'DuckDB', logo: stack('duckdb'), brandColor: '#FFC107' },
  { name: 'Docker', logo: stack('docker'), brandColor: '#2496ED' },
  { name: 'Dokploy', logo: stack('dokploy'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'Nginx', logo: stack('nginx'), brandColor: '#009639' },
  { name: 'Traefik', logo: stack('traefik'), brandColor: '#24A1C1' },
  { name: 'Cloudflare', logo: stack('cloudflare'), brandColor: '#F38020' },
  { name: 'Vercel', logo: stack('vercel'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'AWS', logo: stack('aws'), hasDarkVariant: true, brandColor: '#FF9900' },
  { name: 'Google Cloud', logo: stack('googlecloud'), brandColor: '#4285F4' },
  { name: 'Oracle Cloud', logo: stack('oracle'), brandColor: '#F80000' },
  { name: 'Contabo', logo: stack('contabo'), brandColor: '#00A6E0' },
  { name: 'Let\'s Encrypt', logo: stack('letsencrypt'), brandColor: '#FFA400' },
  { name: 'GitHub Actions', logo: stack('githubactions'), brandColor: '#2088FF' },
  { name: 'Tailscale', logo: stack('tailscale'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'WireGuard', logo: stack('wireguard'), brandColor: '#88171A' },
  { name: 'wg-easy', logo: '/brands/stack/wgeasy.png', brandColor: '#88171A' },
  { name: 'BIRD', logo: stack('bird'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'chrony', logo: stack('chrony'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'NSD', logo: stack('nsd'), brandColor: '#2F5BA7' },
  { name: 'Immich', logo: stack('immich'), brandColor: '#4250AF' },
  { name: 'Pterodactyl', logo: stack('pterodactyl'), brandColor: '#0E4688' },
  { name: 'Kener', logo: '/brands/stack/kener.png', brandColor: '#999999' },
  { name: 'Homarr', logo: stack('homarr'), brandColor: '#FA5252' },
  { name: 'Beszel', logo: stack('beszel'), brandColor: '#7C3AED' },
  { name: 'Umami', logo: stack('umami'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'ntfy', logo: stack('ntfy'), brandColor: '#338574' },
  { name: 'Vaultwarden', logo: stack('vaultwarden'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'AdGuard Home', logo: stack('adguard-home'), brandColor: '#68BC71' },
  { name: 'CrowdSec', logo: stack('crowdsec'), brandColor: '#F0A32F' },
  { name: 'rclone', logo: stack('rclone'), brandColor: '#3F79AD' },
  { name: 'Authentik', logo: stack('authentik'), brandColor: '#FD4B2D' },
  { name: 'Filestash', logo: stack('filestash'), brandColor: '#8BC4E3' },
  { name: 'OpenMediaVault', logo: stack('openmediavault'), brandColor: '#5DACDF' },
  { name: 'Linux', logo: stack('linux'), brandColor: '#FCC624' },
  { name: 'Ubuntu', logo: stack('ubuntu'), brandColor: '#E95420' },
  { name: 'Debian', logo: stack('debian'), brandColor: '#A81D33' },
  { name: 'Raspberry Pi', logo: stack('raspberrypi'), brandColor: '#A22846' },
  { name: 'macOS', logo: stack('apple'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'iOS', logo: stack('ios'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'Windows', logo: stack('windows'), brandColor: '#0078D4' },
  { name: 'Git', logo: stack('git'), brandColor: '#F05032' },
  { name: 'GitHub', logo: stack('github'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'npm', logo: stack('npm'), brandColor: '#CB3837' },
  { name: 'ESLint', logo: stack('eslint'), hasDarkVariant: true, brandColor: '#4B32C3' },
  { name: 'Playwright', logo: stack('playwright'), brandColor: '#2EAD33' },
  { name: 'VS Code', logo: stack('vscode'), brandColor: '#007ACC' },
  { name: 'Cursor', logo: stack('cursor'), hasDarkVariant: true, brandColor: '#999999' },
  { name: 'Antigravity', logo: stack('antigravity'), brandColor: '#4285F4' },
  { name: 'JetBrains', logo: stack('jetbrains'), brandColor: '#999999' },
  { name: 'Xcode', logo: stack('xcode'), brandColor: '#147EFB' },
  { name: 'Android Studio', logo: stack('androidstudio'), brandColor: '#3DDC84' },
  { name: 'Figma', logo: stack('figma'), brandColor: '#F24E1E' },
  { name: 'Blender', logo: stack('blender'), brandColor: '#F5792A' },
  { name: 'ChatGPT', logo: stack('openai'), hasDarkVariant: true, brandColor: '#10A37F' },
  { name: 'Claude', logo: stack('claude'), brandColor: '#D97757' },
  { name: 'Gemini', logo: stack('gemini'), brandColor: '#8E75B2' },
  { name: 'Discord', logo: stack('discord'), brandColor: '#5865F2' },
  { name: 'Minecraft', logo: '/brands/minecraft.svg', brandColor: '#62B47A' },
];

export const techStackCount = techStack.length;

function TechCard({ item, idx, prefix, fluid = false }: { item: TechItem; idx: number; prefix: string; fluid?: boolean }) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      key={`${prefix}-${idx}`}
      className={`tech-card group transition-all duration-300 hover:transform-none ${fluid ? 'w-full' : 'shrink-0 min-w-[104px] sm:min-w-[120px]'}`}
      // mouse only: a tap on a phone would leave the card lit as it scrolls away
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setIsHovered(true); }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') setIsHovered(false); }}
      style={{
        borderColor: isHovered && item.brandColor ? `${item.brandColor}40` : undefined,
        boxShadow: isHovered && item.brandColor ? `0 0 20px ${item.brandColor}15, inset 0 0 20px ${item.brandColor}08` : undefined,
      }}
    >
      <div className="relative flex flex-col items-center gap-3 py-5 px-4">
        <div className="tech-icon-wrapper">
          <BrandLogo src={item.logo} alt={`${item.name} logo`} size={28} hasDarkVariant={item.hasDarkVariant} className="h-7 w-7" />
        </div>
        <span
          className="text-[12px] font-mono text-muted-foreground transition-colors duration-300 text-center leading-tight whitespace-nowrap"
          style={{ color: isHovered && item.brandColor ? item.brandColor : undefined }}
        >
          {item.name}
        </span>
      </div>
    </div>
  );
}

// moved from JS, not CSS, so it can pause on hover and be dragged; items render twice and the offset wraps at half the track
const SPEED = 45; // px per second

function MarqueeRow({ items, reverse, rowKey }: { items: TechItem[]; reverse: boolean; rowKey: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const applyRef = useRef<() => void>(() => {});
  const state = useRef({ offset: 0, hover: false, drag: null as null | { x: number; offset: number; id: number }, visible: true });

  useEffect(() => {
    const box = boxRef.current;
    const track = trackRef.current;
    if (!box || !track) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const st = state.current;
    let half = track.scrollWidth / 2;
    const apply = () => {
      const h = half;
      if (h > 0) st.offset = ((st.offset % h) - h) % h; // keep it in (-h, 0]
      track.style.transform = `translate3d(${st.offset}px,0,0)`;
    };
    if (reverse) st.offset = -half / 2;
    apply();

    const resize = new ResizeObserver(() => {
      half = track.scrollWidth / 2;
      apply();
    });
    resize.observe(track);

    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!st.hover && !st.drag) {
        st.offset += (reverse ? SPEED : -SPEED) * dt;
        apply();
      }
      raf = requestAnimationFrame(tick);
    };
    const syncAnimation = () => {
      cancelAnimationFrame(raf);
      if (!st.visible || motion.matches || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      st.visible = entry.isIntersecting;
      syncAnimation();
    });
    io.observe(box);
    motion.addEventListener('change', syncAnimation);
    document.addEventListener('visibilitychange', syncAnimation);

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      st.offset -= e.deltaX;
      apply();
    };
    box.addEventListener('wheel', onWheel, { passive: false });
    applyRef.current = apply;

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      resize.disconnect();
      motion.removeEventListener('change', syncAnimation);
      document.removeEventListener('visibilitychange', syncAnimation);
      box.removeEventListener('wheel', onWheel);
    };
  }, [reverse]);

  return (
    <div
      ref={boxRef}
      className="cursor-grab touch-pan-y select-none overflow-hidden py-2 active:cursor-grabbing"
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') state.current.hover = true; }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') state.current.hover = false; }}
      onPointerDown={(e) => {
        state.current.drag = { x: e.clientX, offset: state.current.offset, id: e.pointerId };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const drag = state.current.drag;
        if (!drag || drag.id !== e.pointerId) return;
        state.current.offset = drag.offset + (e.clientX - drag.x);
        applyRef.current();
      }}
      onPointerUp={() => { state.current.drag = null; }}
      onPointerCancel={() => { state.current.drag = null; }}
      onDragStart={(e) => e.preventDefault()}
    >
      <div ref={trackRef} className="flex w-max gap-4 will-change-transform">
        {[...items, ...items].map((item, idx) => (
          <TechCard key={`${rowKey}-${idx}`} item={item} idx={idx} prefix={rowKey} />
        ))}
      </div>
    </div>
  );
}

export default function TechStackSection({ embedded = false }: { embedded?: boolean } = {}) {
  const t = useTranslations('TechStack');
  const rowSize = Math.ceil(techStack.length / 3);
  const rows = [0, 1, 2].map((row) => techStack.slice(row * rowSize, (row + 1) * rowSize));
  const marquee = rows.map((row, rowIdx) => (
    <div key={rowIdx} className={rowIdx < rows.length - 1 ? 'mb-1 sm:mb-2' : ''}>
      <MarqueeRow items={row} reverse={rowIdx % 2 === 1} rowKey={`r${rowIdx}`} />
    </div>
  ));

  if (embedded) {
    return (
      <div id="tech-stack" className="scroll-mt-24 overflow-hidden mask-[linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
        {marquee}
      </div>
    );
  }
  return (
    <section id="tech-stack" className="py-10 sm:py-12 lg:py-16 overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal delay={0.1}>
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight mb-2">{t('heading')}</h2>
          <p className="text-xs sm:text-sm text-muted-foreground mb-5 sm:mb-6">{t('subtitle')}</p>
        </ScrollReveal>
      </div>

      {marquee}
    </section>
  );
}
