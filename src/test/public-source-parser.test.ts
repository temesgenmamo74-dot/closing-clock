import { describe, expect, it } from 'vitest';
import { epssLinks, parseEPSS, parseWorldBank } from '../lib/public-source-parser';

const now = Date.parse('2026-12-02T06:00:00Z');
const epss = `<title>Laboratory reagents - EPSS Tender</title><div class="row"><h1>Laboratory reagents</h1><span class="badge">Open</span></div><div class="info-box"><small>Submission Deadline</small><span>December 10, 2026</span></div><div class="card"><div class="card-header">Tender Description</div><div class="card-body">Bids delivered on or before December 10, 2026. Laboratory reagents.</div></div>`;
const wb = { id: 'OP123', project_ctry_name: 'Ethiopia', contact_ctry_name: 'Ethiopia', notice_type: 'Invitation for Bids', notice_status: 'Published', submission_deadline_date: '2026-12-05T00:00:00Z', bid_description: 'Laboratory equipment', notice_text: '<p>Laboratory equipment for Bahir Dar University</p>', contact_organization: 'Bahir Dar University' };

describe('Official source eligibility', () => {
  it('accepts EPSS only when open with a consistent deadline', () => {
    expect(parseEPSS(epss, 'https://epss.gov.et/epss/tenders/1', now)?.deadline).toBe('2026-12-10');
    expect(parseEPSS(epss.replace('>Open<', '>Closed<'), 'https://epss.gov.et/epss/tenders/1', now)).toBeNull();
    expect(parseEPSS(epss.replace('before December 10', 'before December 11'), 'https://epss.gov.et/epss/tenders/1', now)).toBeNull();
  });
  it('extracts only HTTPS EPSS detail links', () => {
    expect(epssLinks('<a href="/epss/tenders/15">A</a><a href="https://localhost/epss/tenders/1">B</a>')).toEqual(['https://epss.gov.et/epss/tenders/15']);
  });
  it('accepts three days remaining but rejects two days', () => {
    expect(parseWorldBank({ procnotices: [wb] }, now)[0]?.deadline).toBe('2026-12-05');
    expect(parseWorldBank({ procnotices: [{ ...wb, submission_deadline_date: '2026-12-04' }] }, now)).toEqual([]);
  });
  it('rejects other countries, contract awards and unpublished notices', () => {
    expect(parseWorldBank({ procnotices: [{ ...wb, project_ctry_name: 'Bangladesh', contact_ctry_name: 'Bangladesh' }, { ...wb, notice_type: 'Contract Award' }, { ...wb, notice_status: 'Cancelled' }] }, now)).toEqual([]);
  });
});