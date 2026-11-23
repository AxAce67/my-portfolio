type Bundle = Record<string, unknown>;

function isObject(v: unknown): v is Bundle {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

// English underneath a locale's own strings, so a key missing in a
// translation still shows English (what i18next's fallbackLng: 'en' did).
export function mergeMessages(base: Bundle, over: Bundle): Bundle {
  const out: Bundle = { ...base };
  for (const [k, v] of Object.entries(over)) {
    out[k] = isObject(v) && isObject(out[k]) ? mergeMessages(out[k] as Bundle, v) : v;
  }
  return out;
}
