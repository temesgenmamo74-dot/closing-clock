import { parseHTML } from 'linkedom';
import { amharicSummary, MIN_DAYS_LEFT, parseDate, type ParsedTender } from './tender-parser';
import { classifyTender, daysRemaining } from './tender-rules';
import { amharicTitle } from './title-translate';

const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
const eligible = (d: string | null, now: number): d is string => !!d && (daysRemaining(d, now) ?? -1) >= MIN_DAYS_LEFT;

export function epssLinks(html: string): string[] {
  const { document } = parseHTML(html);
  return [...new Set(Array.from(document.querySelectorAll('a[href]')).flatMap(a => {
    try {
      const u = new URL(a.getAttribute('href') ?? '', 'https://epss.gov.et');
      return u.protocol === 'https:' && u.hostname === 'epss.gov.et' && /^\/epss\/tenders\/\d+$/.test(u.pathname) ? [u.href] : [];
    } catch { return []; }
  }))];
}

export function parseEPSS(html: string, link: string, now = Date.now()): ParsedTender | null {
  const { document } = parseHTML(html);
  // Status in the detail header is authoritative, not a sidebar countdown.
  const header = document.querySelector('h1')?.closest('.row');
  if (!header || Array.from(header.querySelectorAll('.badge')).some(b => /closed|awarded|cancelled|canceled/i.test(clean(b.textContent)))) return null;
  const fields = new Map<string, string>();
  for (const label of Array.from(document.querySelectorAll('.info-box small'))) {
    fields.set(clean(label.textContent), clean(label.parentElement?.querySelector('span')?.textContent));
  }
  const description = Array.from(document.querySelectorAll('.card')).find(c => /Tender Description/i.test(clean(c.querySelector('.card-header')?.textContent)));
  const original = clean(description?.querySelector('.card-body')?.textContent);
  const deadline = parseDate(fields.get('Submission Deadline') ?? '');
  if (!original || !eligible(deadline, now)) return null;
  const stated = [...original.matchAll(/on or before\s+(?:\d{1,2}:\d{2}\s*(?:AM|PM)\s*)?([A-Za-z]+\.?\s+\d{1,2},?\s+20\d{2})/gi)].map(m => parseDate(m[1] ?? ''));
  if (stated.some(d => d !== deadline)) return null;
  const reference = fields.get('Reference No.') ?? null;
  const rawTitle = document.querySelector('title')?.textContent?.replace(/\s*-\s*EPSS Tender.*$/i, '') ?? '';
  const organization = 'Ethiopian Pharmaceuticals Supply Service (EPSS)';
  const title = [amharicTitle(clean(rawTitle)), organization, reference].filter(Boolean).join(' — ');
  const phoneSection = original.match(/(?:Telephone|Phone|Tel)\s*:?\s*([+\d\s/().-]+)/i)?.[1] ?? '';
  const phone = phoneSection.match(/(?:\+251|0[179])(?:[\s().-]*\d){7,12}/g)?.join(' / ') ?? null;
  return { title, organization, category: classifyTender(`${rawTitle} ${original}`), summary: amharicSummary(title, organization, deadline, original, { phone }), posted_date: parseDate(fields.get('Published Date') ?? ''), deadline, address: null, phone, email: original.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? null, link, reference };
}

export function parseWorldBank(payload: unknown, now = Date.now()): ParsedTender[] {
  if (!payload || typeof payload !== 'object' || !('procnotices' in payload) || !Array.isArray(payload.procnotices)) return [];
  return payload.procnotices.flatMap((row: unknown) => {
    if (!row || typeof row !== 'object') return [];
    const r = row as Record<string, unknown>;
    const str = (key: string) => typeof r[key] === 'string' ? String(r[key]) : '';
    // Search results include awards and other countries: never trust the search term alone.
    if (str('project_ctry_name') !== 'Ethiopia' && str('contact_ctry_name') !== 'Ethiopia') return [];
    if (str('notice_type') !== 'Invitation for Bids' || str('notice_status') !== 'Published') return [];
    const deadline = parseDate(str('submission_deadline_date').slice(0, 10));
    if (!eligible(deadline, now) || !/^OP\d+$/.test(str('id'))) return [];
    const { document } = parseHTML(str('notice_text'));
    const original = clean(document.documentElement?.textContent);
    const rawTitle = str('bid_description');
    if (!rawTitle || !original) return [];
    const organization = str('contact_organization') || null;
    const reference = str('bid_reference_no') || null;
    const title = [amharicTitle(rawTitle), organization, reference].filter(Boolean).join(' — ');
    const address = str('contact_address') || null;
    const phone = str('contact_phone_no') || null;
    return [{ title, organization, category: classifyTender(`${rawTitle} ${original}`), summary: amharicSummary(title, organization, deadline, original, { address, phone }), deadline, posted_date: parseDate(str('noticedate')), address, phone, email: str('contact_email') || null, reference, link: `https://projects.worldbank.org/en/projects-operations/procurement-detail/${str('id')}` }];
  });
}