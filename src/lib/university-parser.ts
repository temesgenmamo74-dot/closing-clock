import { parseHTML } from 'linkedom';
import { amharicSummary, parseDate, MIN_DAYS_LEFT, type ParsedTender } from '@/lib/tender-parser';
import { classifyTender, daysRemaining } from '@/lib/tender-rules';
import { amharicTitle } from '@/lib/title-translate';

const clean = (text: string | null | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
const organizations: Record<string, string> = { 'www.dmu.edu.et': 'Debre Markos University', 'uog.edu.et': 'University of Gondar' };

export function universityLinks(html: string, base: string): string[] {
  const { document } = parseHTML(html);
  return [...new Set(Array.from(document.querySelectorAll('article a[href], .elementor-post a[href]')).flatMap(a => {
    try {
      const url = new URL(a.getAttribute('href') ?? '', base);
      const supported = url.hostname === new URL(base).hostname && !!organizations[url.hostname];
      const post = /^\d+$/.test(url.searchParams.get('p') ?? '') || (url.hostname === 'uog.edu.et' && /tender|bid|ጨረታ/i.test(`${a.textContent} ${decodeURIComponent(url.pathname)}`));
      return url.protocol === 'https:' && supported && post ? [url.href.split('#')[0] ?? url.href] : [];
    } catch { return []; }
  }))];
}

// A dated post is not a deadline. Only explicitly labelled Gregorian closing dates qualify.
export function parseUniversityNotice(html: string, link: string, now = Date.now()): ParsedTender | null {
  const { document } = parseHTML(html);
  const title = clean(document.querySelector('h1.entry-title')?.textContent);
  const text = clean(document.querySelector('.entry-content')?.textContent);
  if (!title || !/tender|bid|ጨረታ/i.test(`${title} ${text}`)) return null;
  const dates = [...text.matchAll(/(?:submission deadline|closing date|bid deadline|የመዝጊያ ቀን)\s*[:：-]?\s*((?:20\d{2}-\d{2}-\d{2})|(?:\d{1,2}\s+[A-Za-z]+\s+20\d{2})|(?:[A-Za-z]+\.?\s+\d{1,2},?\s+20\d{2}))/gi)].map(m => parseDate(m[1] ?? ''));
  const deadline = dates[0];
  if (!deadline || dates.some(d => d !== deadline) || (daysRemaining(deadline, now) ?? -1) < MIN_DAYS_LEFT) return null;
  const organization = organizations[new URL(link).hostname];
  if (!organization) return null;
  const phone = text.match(/(?:\+251|0[179])(?:[\s().-]*\d){7,12}/g)?.join(' / ') ?? null;
  const translated = amharicTitle(title);
  return { title: `${translated} — ${organization}`, organization, category: classifyTender(`${title} ${text}`), summary: amharicSummary(translated, organization, deadline, text, { phone }), posted_date: null, deadline, address: null, phone, email: text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? null, link, reference: null };
}