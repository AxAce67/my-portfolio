export type ServerStatus = 'online' | 'offline' | 'maintenance';

export type SelfHostedServer = {
  id: string;
  name: string;
  description: string;
  category: 'web' | 'game' | 'bot' | 'infra';
  status: ServerStatus;
  specs?: string;
  url?: string;
  /**
   * Device `name` (or `hostname`) as it appears in the Tailscale admin
   * console / API response. When set, ServersPage overrides `status` above
   * with live online/offline info from /api/server-status — edit this to
   * match your actual tailnet device name.
   */
  tailscaleHostname?: string;
  /**
   * System name as it appears in Beszel. Defaults to `tailscaleHostname`/`id`
   * when omitted.
   */
  beszelName?: string;
  /** where it runs, for the pin on the map (city level only) */
  city: ServerCity;
};

export type ServerCity = 'tokyo' | 'osaka' | 'singapore' | 'stockholm' | 'bishkek' | 'phoenix';

// City centres, not the machines' real addresses (the home ones are just "Tokyo").
export const serverCities: Record<ServerCity, { name: string; flag: string; lat: number; lon: number }> = {
  tokyo: { name: 'Tokyo', flag: '🇯🇵', lat: 35.68, lon: 139.69 },
  osaka: { name: 'Osaka', flag: '🇯🇵', lat: 34.69, lon: 135.5 },
  singapore: { name: 'Singapore', flag: '🇸🇬', lat: 1.35, lon: 103.82 },
  stockholm: { name: 'Stockholm', flag: '🇸🇪', lat: 59.33, lon: 18.07 },
  bishkek: { name: 'Bishkek', flag: '🇰🇬', lat: 42.87, lon: 74.59 },
  phoenix: { name: 'Phoenix', flag: '🇺🇸', lat: 33.45, lon: -112.07 },
};

// `status` below is the fallback shown if /api/server-status is
// unavailable (no TAILSCALE_API_KEY configured, or no match found for
// `tailscaleHostname`). Edit this list to match your real machine(s).
export const selfHostedServers: SelfHostedServer[] = [
  {
    id: 'home-server',
    city: 'tokyo',
    name: 'Home Server',
    description: '自宅（東京）で運用しているサーバー。',
    category: 'infra',
    status: 'online',
    tailscaleHostname: 'home-server',
    beszelName: 'home-server',
  },
  {
    id: 'home-nas',
    city: 'tokyo',
    name: 'Home NAS',
    description: '自宅（東京）で運用している NAS。',
    category: 'infra',
    status: 'online',
    tailscaleHostname: 'home-nas',
    beszelName: 'home-nas',
  },
  {
    id: 'jp-server',
    city: 'osaka',
    name: 'JP Server',
    description: '日本（大阪）リージョンで運用しているサーバー。',
    category: 'infra',
    status: 'online',
    tailscaleHostname: 'jp-server',
    beszelName: 'jp-server',
  },
  {
    id: 'jp-server-2',
    city: 'tokyo',
    name: 'JP Server 2',
    description: '日本（東京）リージョンで運用している2台目のサーバー。',
    category: 'infra',
    status: 'online',
    tailscaleHostname: 'jp-server-2',
    beszelName: 'jp-server-2',
  },
  {
    id: 'jp-server-3',
    city: 'tokyo',
    name: 'JP Server 3',
    description: '日本（東京）リージョンで運用している3台目のサーバー。',
    category: 'infra',
    status: 'online',
    tailscaleHostname: 'jp-server-3',
    beszelName: 'jp-server-3',
  },
  {
    id: 'sg-server',
    city: 'singapore',
    name: 'SG Server',
    description: 'シンガポールリージョンで運用しているサーバー。',
    category: 'infra',
    status: 'online',
    tailscaleHostname: 'sg-server',
    beszelName: 'sg-server',
  },
  {
    id: 'se-server',
    city: 'stockholm',
    name: 'SE Server',
    description: 'スウェーデン（ストックホルム）リージョンで運用しているサーバー。',
    category: 'infra',
    status: 'online',
    tailscaleHostname: 'se-server',
    beszelName: 'se-server',
  },
  {
    id: 'kg-server',
    city: 'bishkek',
    name: 'KG Server',
    description: 'キルギス（ビシュケク）リージョンで運用しているサーバー。',
    category: 'infra',
    status: 'online',
    tailscaleHostname: 'kg-server',
    beszelName: 'kg-server',
  },
  {
    id: 'us-server',
    city: 'phoenix',
    name: 'US Server',
    description: '米国（フェニックス）リージョンで運用しているサーバー。',
    category: 'infra',
    status: 'online',
    tailscaleHostname: 'us-server',
    beszelName: 'us-server',
  },
];
