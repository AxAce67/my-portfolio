export type ServerStatus = 'online' | 'offline' | 'maintenance' | 'unknown';

export type SelfHostedServer = {
  id: string;
  name: string;
  description: string;
  category: 'web' | 'game' | 'bot' | 'infra';
  specs?: string;
  url?: string;
  /** Tailscale device name used to match the live observation. */
  tailscaleHostname?: string;
  /** Beszel system name; defaults to `tailscaleHostname` or `id`. */
  beszelName?: string;
  city: ServerCity;
};

export type ServerCity = 'tokyo' | 'osaka' | 'singapore' | 'amsterdam' | 'phoenix';

// city centres, not the machines' real addresses
export const serverCities: Record<ServerCity, { name: string; flag: string; lat: number; lon: number }> = {
  tokyo: { name: 'Tokyo', flag: '🇯🇵', lat: 35.68, lon: 139.69 },
  osaka: { name: 'Osaka', flag: '🇯🇵', lat: 34.69, lon: 135.5 },
  singapore: { name: 'Singapore', flag: '🇸🇬', lat: 1.35, lon: 103.82 },
  amsterdam: { name: 'Amsterdam', flag: '🇳🇱', lat: 52.37, lon: 4.9 },
  phoenix: { name: 'Phoenix', flag: '🇺🇸', lat: 33.45, lon: -112.07 },
};

export const selfHostedServers: SelfHostedServer[] = [
  {
    id: 'home-server',
    city: 'tokyo',
    name: 'Home Server',
    description: '自宅（東京）で運用しているサーバー。',
    category: 'infra',
    tailscaleHostname: 'home-server',
    beszelName: 'home-server',
  },
  {
    id: 'home-nas',
    city: 'tokyo',
    name: 'Home NAS',
    description: '自宅（東京）で運用している NAS。',
    category: 'infra',
    tailscaleHostname: 'home-nas',
    beszelName: 'home-nas',
  },
  {
    id: 'jp-server',
    city: 'osaka',
    name: 'JP Server',
    description: '日本（大阪）リージョンで運用しているサーバー。',
    category: 'infra',
    tailscaleHostname: 'jp-server',
    beszelName: 'jp-server',
  },
  {
    id: 'jp-server-2',
    city: 'tokyo',
    name: 'JP Server 2',
    description: '日本（東京）リージョンで運用している2台目のサーバー。',
    category: 'infra',
    tailscaleHostname: 'jp-server-2',
    beszelName: 'jp-server-2',
  },
  {
    id: 'jp-server-3',
    city: 'tokyo',
    name: 'JP Server 3',
    description: '日本（東京）リージョンで運用している3台目のサーバー。',
    category: 'infra',
    tailscaleHostname: 'jp-server-3',
    beszelName: 'jp-server-3',
  },
  {
    id: 'sg-server',
    city: 'singapore',
    name: 'SG Server',
    description: 'シンガポールリージョンで運用しているサーバー。',
    category: 'infra',
    tailscaleHostname: 'sg-server',
    beszelName: 'sg-server',
  },
  {
    id: 'sg-server-2',
    city: 'singapore',
    name: 'SG Server 2',
    description: 'シンガポールリージョンで運用している2台目のサーバー。',
    category: 'infra',
    tailscaleHostname: 'sg-server-2',
    beszelName: 'sg-server-2',
  },
  {
    id: 'nl-server',
    city: 'amsterdam',
    name: 'NL Server',
    description: 'オランダ（アムステルダム）リージョンで運用しているサーバー。',
    category: 'infra',
    tailscaleHostname: 'nl-server',
    beszelName: 'nl-server',
  },
  {
    id: 'us-server',
    city: 'phoenix',
    name: 'US Server',
    description: '米国（フェニックス）リージョンで運用しているサーバー。',
    category: 'infra',
    tailscaleHostname: 'us-server',
    beszelName: 'us-server',
  },
];
