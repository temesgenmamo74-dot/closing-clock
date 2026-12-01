export const PRIORITY_CATEGORIES = ["ኬሚካል እና ላብራቶሪ ዕቃዎች", "የመኪና ኪራይ፣ ሽያጭ እና ሊዝ", "የመኪና መለዋወጫ", "ኮንስትራክሽን", "ጠቅላላ ግዥ"] as const;

export const STATIONERY_CATEGORY = "የጽሕፈት መሣሪያዎች";
const stationery = /station[ae]r(?:y|ies)|office\s*(supplies|consumables)|\btoner\b|printing|የ?[ጽፅ]ሕ?ፈት|[ጽፅ]ህፈት|ስቴሽነሪ|ቶነር|ሕትመት|ህትመት/i;
const laboratory = /chemical|reagent|laborator|glassware|lab\s*equipment|water\s*(test|kit)|ኬሚካል|ላብራ|ሬጀንት|ሪኤጀንት|የውሃ መፈተሻ/i;

export type TenderSignals = { title: string; organization?: string | null; category?: string | null; summary?: string | null; address?: string | null; source_name?: string | null; source_url?: string | null };

export function isAmharaTender(t: TenderSignals): boolean {
  if (t.source_url) {
    try { if (new URL(t.source_url).searchParams.get("regionId") === "4") return true; } catch { /* invalid URL is not region evidence */ }
  }
  return /amhara|bah[ia]r\s*dar|gond[ae]r|dessie|kombolcha|debre\s*(markos|b[ie]rhan)|w[oe]ld[iy]a|injibara|finote\s*selam|g[oa]jjam|wollo|አማራ|ባህር\s*ዳር|ጎንደር|ደሴ|ኮምቦልቻ|ደብረ\s*(ማርቆስ|ብርሃን)|ወልድያ|ወልዲያ|እንጅባራ|ኢንጅባራ|ፍኖተ\s*ሰላም|ጎጃም|ወሎ/i.test([t.title, t.organization, t.address, t.summary, t.source_name].filter(Boolean).join(" "));
}

export function isCommercialBank(t: TenderSignals): boolean {
  const issuer = t.organization ?? t.title;
  return !/blood\s*bank|ደም\s*ባንክ/i.test(issuer) && /\bbank\b|ባንክ/i.test(issuer);
}

// Multi-lot announcements may belong to both priority product groups.
export function tenderCategories(category: string | null, text: string): string[] {
  const groups = [tenderCategory(category, text)];
  if (laboratory.test(text)) groups.push(PRIORITY_CATEGORIES[0]);
  if (stationery.test(text)) groups.push(STATIONERY_CATEGORY);
  return [...new Set(groups)];
}

export function tenderPriority(t: TenderSignals): number {
  if (isCommercialBank(t)) return -1;
  const products = laboratory.test(t.title) || stationery.test(t.title) || t.category === STATIONERY_CATEGORY || t.category === PRIORITY_CATEGORIES[0];
  const buyer = /universit|college|hospital|health|agricultur|bureau|woreda|ዩኒቨርሲቲ|ኮሌጅ|ሆስፒታል|ጤና|ግብርና|ቢሮ|ወረዳ/i.test(`${t.organization ?? ""} ${t.title}`);
  return (products ? 4 : 0) + (isAmharaTender(t) ? 2 : 0) + (buyer ? 1 : 0);
}

export function classifyTender(text: string): string {
  if (stationery.test(text) && !laboratory.test(text)) return STATIONERY_CATEGORY;
  if (/chemical|reagent|laborator|water\s*(test|kit)|ኬሚካል|ላብራ|ሬጀንት|የውሃ መፈተሻ/i.test(text)) return PRIORITY_CATEGORIES[0];
  if (/spare\s*part|መለዋወጫ/i.test(text)) return PRIORITY_CATEGORIES[2];
  if (/vehicle|car\s*(rental|sale)|lease|ተሽከርካሪ|መኪና|ሊዝ/i.test(text)) return PRIORITY_CATEGORIES[1];
  if (/construction|building|cement|ኮንስትራክሽን|ግንባታ|ሲሚንቶ/i.test(text)) return PRIORITY_CATEGORIES[3];
  if (/medical|ሕክምና|ህክምና/i.test(text)) return "ሕክምና";
  return PRIORITY_CATEGORIES[4];
}

export function tenderCategory(category: string | null, text = ""): string {
  if (category === STATIONERY_CATEGORY || stationery.test(text)) return classifyTender(`${category ?? ""} ${text}`);
  if (category && PRIORITY_CATEGORIES.some(c => c === category)) return category;
  if (/ኬሚካል|ላብራ|መለዋወጫ|ተሽከርካሪ/.test(category ?? "")) return classifyTender(`${category} ${text}`);
  if (category === "ህክምና") return "ሕክምና";
  return category ?? classifyTender(text);
}

export function daysRemaining(deadline: string | null, now = Date.now()): number | null {
  if (!deadline || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return null;
  // Calendar-day countdown in Ethiopia, not the browser's local timezone.
  const today = new Date(now + 3 * 3600000).toISOString().slice(0, 10);
  return Math.round((Date.parse(`${deadline}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
}

export function formatEthiopianDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value.length === 10 ? `${value}T12:00:00+03:00` : value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("am-ET-u-ca-ethiopic", { year: "numeric", month: "long", day: "numeric", timeZone: "Africa/Addis_Ababa" }).format(date);
}

export function subscriptionStatus(profile: { paid_until: string | null; trial_ends_at: string }, now = Date.now()): "paid" | "trial" | "expired" {
  if (profile.paid_until && Date.parse(profile.paid_until) > now) return "paid";
  return Date.parse(profile.trial_ends_at) > now ? "trial" : "expired";
}