// BriefReady engine checks — run with `npm test`.
// Fails loudly: any failed check sets a non-zero exit code so CI stays red.
const { esc, analyseBrief, buildBrief, isAnalysable } = require('./engine.js');

let failures = 0;
function check(name, cond, extra) {
  console.log((cond ? 'PASS' : 'FAIL') + ': ' + name + (extra ? ' — ' + extra : ''));
  if (!cond) failures++;
}

const samples = [
  "I need a modern website for my business. It should be simple and have a few pages. I'd also like a contact form and maybe a blog. The budget is flexible. We need this done quickly — ASAP ideally. The design should feel clean and professional. Keep costs low.",
  "Hi! We need an online store for our bakery, around 40 products, with card payments and a delivery slot picker. Budget is $2,500 and we need it live by 15 March. Customers are local families ordering on phones. We'll provide photos and text. Two rounds of revisions, please.",
  "Can you build an app for booking sports courts? Something like a few screens, login, payments etc. Should be fast and look nice. Let me know the price soon.",
  'Need a WordPress site, 5 pages, hosting on my domain, done in 3 weeks, like stripe.com please.'
];
const results = samples.map(analyseBrief);
results.forEach((r, i) => {
  console.log(`S${i + 1} score=${r.score} C=${r.confirmed.length} U=${r.unclear.length} M=${r.missing.length} Q=${r.questions.length}`);
});

const [vague, detailed, inbetween, wpsite] = results;
check('vague scores lower than detailed', vague.score < detailed.score, `${vague.score} < ${detailed.score}`);
check('similarly vague briefs still differentiate (no score floor tie)', results[0].score !== results[2].score, `${results[0].score} vs ${results[2].score}`);
check('scores stay in range', results.every(r => r.score >= 1 && r.score <= 100));
check('ESC escapes markup', esc('<b>"x"</b>') === '&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
check('ESC escapes XSS payload', esc('<img src=x onerror="alert(1)">').includes('&lt;img') && !esc('<img src=x>').includes('<img'));
check('brief mentions confirmed budget + header', buildBrief(detailed, samples[1]).includes('## Confirmed') && buildBrief(detailed, samples[1]).includes('$2,500'));
check('brief carries the original message', buildBrief(detailed, samples[1]).includes(samples[1]));

// Length gate shared with the page (11 chars rejected, 12 accepted, empty rejected)
check('empty input is not analysable', !isAnalysable(''));
check('11 chars is too short', !isAnalysable('12345678901'));
check('12 chars is enough', isAnalysable('123456789012'));
check('short input still analyses without crashing', analyseBrief('Hi there!').confirmed.length >= 1);

// Huge paste: must not crash and must return a bounded score
const huge = analyseBrief('Website needed. ' + 'Please add a contact page with details. '.repeat(900));
check('25k-char paste analyses without crashing', huge.score >= 1 && huge.score <= 100, `score=${huge.score}`);

// Non-English input: no crash, structured result
const french = analyseBrief("J'ai besoin d'un site vitrine pour ma boulangerie, budget 2000 euros, livraison avant mars.");
check('non-English input returns a structured result', Array.isArray(french.confirmed) && Array.isArray(french.unclear) && Array.isArray(french.missing) && french.score >= 1);

// Currencies beyond $ must be detected AND cited in their own words
[['Budget is £3,000 for the shop site.', 'Budget: £3,000'], ['Budget \u20AC2,500 for the shop site.', 'Budget: \u20AC2,500'], ['Budget \u20B950,000 for the shop site.', 'Budget: \u20B950,000'], ['Budget Rs. 5,000 for the shop site.', 'Budget: Rs. 5,000']].forEach(([s, want]) => {
  const r = analyseBrief(s + ' We need a website with 4 pages by June.');
  const b = r.confirmed.find(i => i.t.startsWith('Budget:'));
  check('budget cited: ' + s.slice(0, 22), !!b && b.t === want && !b.e.includes('quoted in message'), b ? b.t + ' / ' + b.e : 'none');
});

// Both date orders must count as a stated deadline
['Need a website with 3 pages, launch by March 15 please.', 'Need a website with 3 pages, launch by 15 March please.'].forEach(s => {
  const r = analyseBrief(s);
  check('deadline covered: ' + s.slice(-22), !r.missing.some(i => i.t === 'Specific deadline'));
});

// Ordinals, weekdays, end-of-month and quarters all count as stated deadlines
['Need a website with 3 pages, launch by March 15th please.', 'Need a website with 3 pages, launch by 15th March please.', 'Need a website with 3 pages, deliver by next Friday please.', 'Need a website with 3 pages, ship at the end of March please.', 'Need a website with 3 pages, targeting Q1 please.'].forEach(s => {
  const r = analyseBrief(s);
  const hit = r.confirmed.find(i => i.t === 'Deadline date stated');
  check('deadline form: ' + s.slice(-24), !!hit && !hit.e.includes('quoted in message'), hit ? hit.e : 'none');
});

// Bare figures next to a budget word count — no currency symbol needed
['Our budget is 2500 for a 4 page site.', '2500 budget for a 3 page site.'].forEach(s => {
  const r = analyseBrief(s);
  const b = r.confirmed.find(i => i.t.startsWith('Budget:'));
  check('bare budget: ' + s.slice(0, 24), !!b && !b.e.includes('quoted in message'), b ? b.t + ' / ' + b.e : 'none');
});
check('symbol budget still wins over bare figure', analyseBrief('Budget is $2,500 for a 4 page site.').confirmed.some(i => i.t === 'Budget: $2,500'));
check('vague cost words without figures stay uncovered', analyseBrief('Keep costs low on this website.').missing.some(i => i.t === 'Budget figure'));
['Need a website with 3 pages, ship at the end of Mar please.', 'Need a website with 3 pages, due Friday please.'].forEach(s => {
  const r = analyseBrief(s);
  check('deadline form: ' + s.slice(-22), r.confirmed.some(i => i.t === 'Deadline date stated'));
});

// Alpha-code budgets need a word boundary: "covers 5000" is not "Rs 5000"
check('covers-figure is not a budget', (() => { const r = analyseBrief('Our site covers 5000 users with 3 pages please.'); return !r.confirmed.some(i => i.t.startsWith('Budget:')) && r.missing.some(i => i.t === 'Budget figure'); })());
// 24/7 support is availability, not a calendar date
check('24/7 is not a deadline', (() => { const r = analyseBrief('We need a website with 3 pages and 24/7 support please.'); return r.missing.some(i => i.t === 'Specific deadline') && !r.missing.some(i => i.t === 'Maintenance after launch'); })());
check('real date survives next to 24/7', analyseBrief('Launch by 15 March with 24/7 support, 3 pages please.').confirmed.some(i => i.t === 'Deadline date stated'));
check('four rounds of revisions detected', analyseBrief('Need a website with 3 pages and four rounds of revisions please.').confirmed.some(i => i.t.startsWith('Revisions:')));

// Capitalised input must keep its citation (quote lookup is case-insensitive)
const caps = analyseBrief('We Need A Modern Website With 4 Pages. Contact Form Required. Budget Is Flexible.');
const modernCite = caps.unclear.find(i => i.t.startsWith('Vague style words'));
check('capitalised words keep citations', !!modernCite && modernCite.t.includes('Modern'), modernCite ? modernCite.t : 'none');

// "contact form" must not also fire a second enquiry-channel finding
const contactTitles = vague.confirmed.map(i => i.t);
check('no duplicate contact finding', !(contactTitles.includes('Contact form') && contactTitles.includes('Contact / enquiry channel')), contactTitles.join(' | '));

// A delivery slot is not a booking system
check('delivery slot is not tagged as booking', !detailed.confirmed.some(i => i.t === 'Booking / scheduling'));
check('real booking still detected', inbetween.confirmed.some(i => i.t === 'Booking / scheduling'));

// Revision rounds describe process, not sign-off
check('revisions do not cover acceptance criteria', detailed.missing.some(i => i.t === 'Acceptance criteria / sign-off'));
check('explicit sign-off covers acceptance', analyseBrief('Need a website, 3 pages. You will sign off the design before launch.').missing.every(i => i.t !== 'Acceptance criteria / sign-off'));

// Scope counts decide deliverable detail — naming two things without counts is not detail
check('no scope count means deliverable detail is missing', vague.missing.some(i => i.t === 'Deliverable detail'));
check('stated page count covers deliverable detail', wpsite.missing.every(i => i.t !== 'Deliverable detail'));

// No missing essential may lose its question to a cap
results.forEach((r, i) => {
  check(`S${i + 1}: every missing essential keeps a question`, r.questions.length >= r.missing.length, `Q=${r.questions.length} M=${r.missing.length}`);
});

if (failures) {
  console.log(failures + ' failing check(s)');
  process.exitCode = 1;
} else {
  console.log('All checks passed.');
}
