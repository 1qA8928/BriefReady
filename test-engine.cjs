const fs = require('fs');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const src = html.slice(html.indexOf('function esc('), html.indexOf('function render('));
let lastText = '';
eval(src);

const samples = [
  "I need a modern website for my business. It should be simple and have a few pages. I'd also like a contact form and maybe a blog. The budget is flexible. We need this done quickly — ASAP ideally. The design should feel clean and professional. Keep costs low.",
  "Hi! We need an online store for our bakery, around 40 products, with card payments and a delivery slot picker. Budget is $2,500 and we need it live by 15 March. Customers are local families ordering on phones. We'll provide photos and text. Two rounds of revisions, please.",
  "Can you build an app for booking sports courts? Something like a few screens, login, payments etc. Should be fast and look nice. Let me know the price soon.",
  'Need a WordPress site, 5 pages, hosting on my domain, done in 3 weeks, like stripe.com please.'
];
samples.forEach((s, i) => {
  const r = analyseBrief(s);
  console.log(`S${i + 1} score=${r.score} C=${r.confirmed.length} U=${r.unclear.length} M=${r.missing.length} Q=${r.questions.length}`);
  console.log('  C:', r.confirmed.map(x => x.t).join(' | '));
  console.log('  U:', r.unclear.map(x => x.t).join(' | '));
  console.log('  M:', r.missing.map(x => x.t).join(' | '));
});
const vague = analyseBrief(samples[0]).score, detailed = analyseBrief(samples[1]).score;
console.log(vague < detailed ? `PASS: vague (${vague}) < detailed (${detailed})` : `FAIL: vague=${vague} detailed=${detailed}`);
console.log('ESC:', esc('<b>"x"</b>') === '&lt;b&gt;&quot;x&quot;&lt;/b&gt;' ? 'PASS' : 'FAIL');
lastText = samples[1];
const brief = buildBrief(analyseBrief(samples[1]));
console.log('BRIEF:', brief.includes('## Confirmed') && brief.includes('$2,500') ? 'PASS' : 'FAIL');
