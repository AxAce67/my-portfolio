import { NextResponse, type NextRequest } from 'next/server';
import { readJson } from '@/lib/server/readJson';
import { contactLimits as LIMITS } from '@/lib/contact';
import { isAppLocale } from '@/i18n/locales';
import { deliverContact, verifyTurnstile } from '@/lib/server/contact';

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 5;

let nextCleanup = 0;
const recentSubmissions = new Map<string, number[]>();

function clientIp(request: NextRequest): string {
  return (
    request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    request.headers.get('x-real-ip') ??
    'unknown'
  );
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (now >= nextCleanup) {
    for (const [key, times] of recentSubmissions) {
      if (now - times[times.length - 1] >= RATE_LIMIT_WINDOW_MS) recentSubmissions.delete(key);
    }
    nextCleanup = now + RATE_LIMIT_WINDOW_MS;
  }
  const recent = (recentSubmissions.get(ip) ?? []).filter((at) => now - at < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    recentSubmissions.set(ip, recent);
    return true;
  }
  recent.push(now);
  recentSubmissions.set(ip, recent);
  return false;
}

function field(body: Record<string, unknown>, key: keyof typeof LIMITS): string | null {
  const value = typeof body[key] === 'string' ? (body[key] as string).trim() : '';
  return value.length <= LIMITS[key] ? value : null;
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await readJson(request, 48 * 1024)) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 });
  }
  const name = field(body, 'name');
  const email = field(body, 'email');
  const subject = field(body, 'subject');
  const message = field(body, 'message');
  const token = typeof body.token === 'string' ? body.token : '';
  const locale = typeof body.locale === 'string' && isAppLocale(body.locale) ? body.locale : '';

  if (!name || email === null || !subject || !message || !token || token.length > 2048) {
    return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 });
  }

  const ip = clientIp(request);
  if (isRateLimited(ip)) {
    return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 });
  }

  try {
    if (!(await verifyTurnstile(token, ip))) {
      return NextResponse.json({ ok: false, error: 'turnstile' }, { status: 403 });
    }
    const input = { name, email, subject, message, locale };
    if (!(await deliverContact(input))) {
      return NextResponse.json({ ok: false, error: 'delivery' }, { status: 502 });
    }
  } catch {
    return NextResponse.json({ ok: false, error: 'delivery' }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
