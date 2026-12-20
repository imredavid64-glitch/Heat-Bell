import { isLang, type Lang } from "@/lib/i18n/alerts";

export type SP = Record<string, string | string[] | undefined>;

export const one = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v);

export const langParam = (v: string | string[] | undefined, fallback: Lang = "en"): Lang => {
  const s = one(v);
  return isLang(s) ? s : fallback;
};

/** Build "/path?a=1&b=2" skipping empty values. */
export function link(path: string, params: Record<string, string | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}
