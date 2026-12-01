import { describe, it, expect } from 'vitest';
import { universityLinks, parseUniversityNotice } from '@/lib/university-parser';

const now = Date.parse('2026-12-01T03:00:00Z');
const page = '<h1 class="entry-title">Tender for laboratory equipment</h1><div class="entry-content">Submission deadline: 2026-12-04. Reagents for university laboratories.</div>';

describe('Direct university source integrity', () => {
  it('accepts an explicit deadline with three days left', () => {
    expect(parseUniversityNotice(page, 'https://www.dmu.edu.et/?p=5756', now)?.deadline).toBe('2026-12-04');
  });
  it('rejects two-day, relative, missing and conflicting deadlines', () => {
    expect(parseUniversityNotice(page.replace('2026-12-04', '2026-12-03'), 'https://www.dmu.edu.et/?p=5756', now)).toBeNull();
    expect(parseUniversityNotice(page.replace('2026-12-04', 'within 15 days'), 'https://www.dmu.edu.et/?p=5756', now)).toBeNull();
    expect(parseUniversityNotice(page.replace('Submission deadline: 2026-12-04.', 'Posted on 2026-12-04.'), 'https://www.dmu.edu.et/?p=5756', now)).toBeNull();
    expect(parseUniversityNotice(page.replace('</div>', ' Closing date: 2026-12-05.</div>'), 'https://www.dmu.edu.et/?p=5756', now)).toBeNull();
  });
  it('only reads HTTPS university post links on the supported host', () => {
    expect(universityLinks('<article><a href="?p=5756">Tender</a><a href="https://localhost/?p=1">B</a><a href="http://www.dmu.edu.et/?p=2">C</a></article>', 'https://www.dmu.edu.et/?cat=11')).toEqual(['https://www.dmu.edu.et/?p=5756']);
  });
});