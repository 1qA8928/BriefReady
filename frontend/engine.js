// ── BriefReady analysis engine ─────────────────────────────────────────────
// Single source of truth. index.html loads this file in the browser and
// test-engine.cjs requires it in Node. Edit the rules here, not in the page.
function esc(s){return String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));}
function escapeRegExp(s){return String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
// Minimum input length for a meaningful analysis. The page enforces the same
// check before running, so the UI and the tests can never disagree on it.
function isAnalysable(txt){return String(txt == null ? '' : txt).trim().length >= 12;}
function analyseBrief(raw){
  const t=' '+raw.replace(/\s+/g,' ').trim()+' ', l=t.toLowerCase();
  const C=[],U=[],M=[],Q=[];
  const has=re=>re.test(l);
  // NOTE: `has` tests the lowercased text, so every quote lookup must be
  // case-insensitive too — otherwise capitalised input loses its citation.
  const quote=re=>{const src=re instanceof RegExp?re.source:String(re);const m=t.match(new RegExp(src,'i'));return m?'"'+m[0].trim().replace(/\s+/g,' ').slice(0,72)+'"':'quoted in message';};
  const addC=(title,re)=>C.push({t:title,e:quote(re)});
  // Matches run on lowercased text; restore the client's own capitalisation for titles.
  const origCase=found=>{const m=t.match(new RegExp(escapeRegExp(found),'i'));return m?m[0]:found;};
  // Deliverables
  const DELIV=[['E-commerce / online store',/\b(online store|e-?commerce|shop|store)\b/],['Website',/\b(web ?site|web ?page|landing page|portfolio site|site)\b/],['Mobile app',/\b(mobile app|ios app|android app|iphone app)\b/],['Web application',/\b(web app|app|application|platform|portal|saas)\b/],['Dashboard / admin panel',/\b(dashboard|admin panel|analytics panel)\b/],['API / integration',/\b(api|integration|integrate)\b/],['Branding / logo',/\b(logo|brand(ing)?|identity)\b/],['Redesign',/\b(re ?design|revamp|refresh|update (the|our|my) (site|app))\b/]];
  DELIV.forEach(([n,re])=>{if(has(re))addC(n,re);});
  if(!C.length)C.push({t:'Project request (type not named)',e:'no deliverable keyword found'});
  // Features (each pattern must need its own keywords — a bare "contact" is not
  // an enquiry channel, and a delivery slot is not a booking system)
  const FEAT=[['Contact form',/\bcontact form\b/],['Blog / news section',/\b(blog|news section|articles)\b/],['Online payments',/\b(payments?|checkout|card payments?|pay online)\b/],['Booking / scheduling',/\b(booking|schedule|appointment|reservation)\b/],['Login / user accounts',/\b(login|log in|sign ?up|user accounts?|auth)\b/],['Search',/\bsearch\b/],['CMS / editable content',/\b(cms|wordpress|editable|update (it|the site) (myself|ourselves))\b/],['Contact / enquiry channel',/\b(contact us|contact page|enquiry|inquiry)\b/],['Email / newsletter',/\b(newsletter|mailing list|email signup)\b/],['Maps / location',/\b(map|directions|location page)\b/],['Photo gallery',/\b(gallery|portfolio|showcase)\b/],['Multilingual',/\b(multilingual|two languages|languages? (option|version))\b/],['SEO',/\bseo\b|search engine/],['Analytics',/\banalytics\b|google analytics/]];
  FEAT.forEach(([n,re])=>{if(has(re)&&!C.some(x=>x.t===n))addC(n,re);});
  // Hard facts
  const facts={};
  const pageN=l.match(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(pages?|screens?|sections?|products?|items?)\b/);
  if(pageN){const scope=origCase(pageN[0]);facts.scopeCount=scope;addC('Scope size: '+scope,new RegExp(escapeRegExp(scope).replace(/\s+/g,'\\s+'),'i'));}
  // \b on alpha codes only: symbols can't start inside a word, but "covers 5000"
  // must not read as "Rs 5000" (and a bound before $/£ would break them entirely).
  const money=l.match(/(\$|£|€|₹)\s?[\d,]+(\.\d+)?\s?(k|thousand|million)?\b|\b(rs\.?|inr|usd|gbp|eur)\s?[\d,]+(\.\d+)?\s?(k|thousand|million)?\b|\b[\d,]+\s?(dollars|pounds|euros|rupees)\b/);
  // Quote the literal amount found, so £/€/₹/Rs figures cite their own words.
  if(money){const spend=origCase(money[0]).trim();facts.budget=spend;addC('Budget: '+spend,new RegExp(escapeRegExp(spend),'i'));}
  // Bare figure next to a budget word ("budget is 2500", "2500 budget") — no symbol needed.
  if(!facts.budget){
    const bare=l.match(/\b(budget|price|costs?)\b.{0,25}?\b(\d[\d,]*)\b|\b(\d[\d,]*)\s+budget\b/);
    if(bare){const num=bare[2]||bare[3];facts.budget=num;addC('Budget: '+num,new RegExp(escapeRegExp(bare[0].trim()),'i'));}
  }
  // (?!24\/7\b): round-the-clock support is not a calendar date.
  const dateHit=has(/\b(?!24\/7\b)\d{1,2}(st|nd|rd|th)?[\/\-.]\d{1,2}([\/\-.]\d{2,4})?\b/)||has(/\b(by|before|on)\s+\d{1,2}(st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/)||has(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)(uary|ruary|ch|il|e|y|ust|tember|ober|ember)?\s+\d{1,2}(st|nd|rd|th)?/)||has(/\b(by|before|on|next|this|due)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/)||has(/\b(end|early|mid|middle)\s+of\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/)||has(/\bq[1-4]\b/);
  const durHit=l.match(/\b(in|within|over|take)?\s?\d+\s*(days?|weeks?|months?)\b/);
  if(dateHit){facts.deadline='date';addC('Deadline date stated',/\b(?!24\/7\b)\d{1,2}(st|nd|rd|th)?[\/\-.]\d{1,2}([\/\-.]\d{2,4})?\b|\b(by|before|on)\s+\d{1,2}(st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(st|nd|rd|th)?|\b(by|before|on|next|this|due)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|\b(end|early|mid|middle)\s+of\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\bq[1-4]\b/);}
  else if(durHit){const span=origCase(durHit[0]).trim();facts.deadline='duration';addC('Timeline: '+span,new RegExp(escapeRegExp(span).replace(/\s+/g,'\\s+'),'i'));}
  const TECH=['wordpress','react','next.js','vue','angular','shopify','webflow','wix','flutter','react native','ios','android','php','laravel','django','node','python','figma'];
  const techFound=TECH.filter(x=>l.includes(x));
  if(techFound.length){facts.tech=techFound.join(', ');C.push({t:'Tech / platform: '+techFound.join(', '),e:quote(new RegExp(techFound[0].replace('.','\\.'),'i'))});}
  if(has(/\b(customers?|users?|audience|clients?|families|students|visitors|shoppers|patients|members) (are|who|will|ordering|using|can)\b|\b(target audience|aimed at|for (local|young|small business))\b/)){facts.audience=1;C.push({t:'Target audience mentioned',e:quote(/\b(customers?|users?|audience|clients?|families)[^.]{0,40}/)});}
  if(has(/\b(we|i)('ll| will) (provide|supply|send|give)\b|\bcontent (is )?(ready|provided)\b|\bphotos? and text\b/)){facts.content=1;C.push({t:'Content / assets provided by client',e:quote(/\b(we|i)('ll| will) (provide|supply|send)[^.]{0,30}|\bphotos? and text\b/)});}
  if(has(/\bhosting\b|\bdomain\b|\bserver\b/)){facts.hosting=1;C.push({t:'Hosting / domain mentioned',e:quote(/\b(hosting|domain|server)\b/)});}
  const rev=l.match(/\b(\d+|one|two|three|four|five|six)\s+rounds? of revisions?\b|\bunlimited revisions?\b/);
  if(rev){facts.revisions=rev[0];C.push({t:'Revisions: '+rev[0].trim(),e:quote(/revisions?/)});}
  if(has(/\blike (the )?(apple|stripe|airbnb|amazon|spotify|notion)\b|\bsimilar to\b|\bexample(s)?:/)){facts.reference=1;C.push({t:'Design reference given',e:quote(/\blike [^.]{0,30}|\bsimilar to [^.]{0,30}/)});}
  // Unclear — vague language actually present in the text
  const VAGUE=[['Vague style words',/\b(modern|clean|simple|nice|beautiful|sleek|professional|stylish|elegant|minimal(ist)?)\b/,'Which sites capture the look you mean? Can you share 2–3 links you like?'],['Vague deadline',/\b(asap|as soon as possible|quickly|soon|urgent(ly)?|fast|in a hurry)\b/,'What is the exact date you need this live by — and what happens on that date?'],['Vague quantity',/\b(a few|few|some|several|a couple|a bunch|various|multiple)\b/,'Exactly how many pages / screens / items should the quote cover?'],['Vague budget',/\b(flexible|affordable|reasonable|low cost|cheap|not too expensive|keep costs low)\b/,'What budget range should we design the solution to fit?'],['Hedged / optional asks',/\b(maybe|possibly|probably|ideally|if possible|might|perhaps)\b/,'Which of the “maybe” items are must-haves, and which can wait for phase two?'],['Open-ended scope',/\b(etc\.?|and so on|and stuff|things like that|everything)\b/,'Can you list everything included, so nothing is assumed on either side?'],['Vague size',/\b(simple|basic|small|large|big|full[- ]featured)\b/,'What does that size include in practice — which pages, features and content?']];
  VAGUE.forEach(([n,re,q])=>{if(has(re)){U.push({t:n+' — '+quote(re),e:'no concrete definition given'});Q.push(q);}});
  if(has(/\bmodern|clean|simple\b/)&&!facts.reference)Q.push('Is there a website whose look we should match? “Modern” means different things to different people.');
  // Missing — essentials never mentioned. A vague word is never cover:
  // "website and app" with no counts still misses deliverable detail, and
  // revision rounds describe process, not what counts as done.
  const MISS=[['Deliverable detail',!!pageN,'What exactly should be delivered — pages, screens and features, itemised?'],['Specific deadline',!!facts.deadline,'What exact date must this be finished by?'],['Budget figure',!!facts.budget,'What is the budget (or ceiling) for this project?'],['Scope count (pages / screens / items)',!!pageN,'How many pages / screens / items are in scope?'],['Target audience',!!facts.audience,'Who is this for, and what should they do on it?'],['Content & copy (who provides it)',!!facts.content,'Who provides text, photos and logos — and by when?'],['Design reference / brand assets',!!facts.reference,'Can you share examples you like, plus logo and brand colours if they exist?'],['Acceptance criteria / sign-off',has(/\b(sign.?off|approve|approval|acceptance)\b/),'How will we know it is done — who reviews and signs off?'],['Hosting & domain',!!facts.hosting,'Who owns hosting and the domain, and who sets them up?'],['Maintenance after launch',has(/\b(maintenance|support|updates?|look after|ongoing)\b/),'Who maintains it after launch, and is that in scope?']];
  MISS.forEach(([n,ok,q])=>{if(!ok){M.push({t:n,e:'not stated in the message'});if(!Q.includes(q))Q.push(q);}});
  // Score: start at 100, lose 8 per missing essential and 3 per vague phrase.
  // No hard floor above 1, so a vaguer brief always scores lower than a clearer one.
  const covered=MISS.filter(x=>x[1]).length;
  const score=Math.max(1,Math.min(100,100-M.length*8-U.length*3));
  const verdict=score>=75?'Strong brief — only a few gaps to close before quoting.':score>=45?'Usable starting point — clarify the items below before agreeing scope or price.':'High risk of misunderstanding — do not quote until the questions below are answered.';
  // Every question is returned — essentials are never silently dropped by a cap.
  return{confirmed:C,unclear:U,missing:M,questions:Q,score,verdict,covered,total:MISS.length};
}
function buildBrief(r, original){
  // In the browser the caller passes the analysed text; older callers relied on
  // a page-level `lastText` global, which is still honoured as a fallback.
  const srcText = original !== undefined ? original : (typeof lastText !== 'undefined' ? lastText : '');
  const lines=['# Project brief — generated by BriefReady','','**Clarity score:** '+r.score+'/100 ('+r.covered+' of '+r.total+' essentials covered)','', '## Confirmed'];
  r.confirmed.forEach(i=>lines.push('- '+i.t+'  \n  Source: '+i.e));
  if(r.unclear.length){lines.push('','## Unclear — needs a decision');r.unclear.forEach(i=>lines.push('- '+i.t));}
  if(r.missing.length){lines.push('','## Missing — not in the message');r.missing.forEach(i=>lines.push('- '+i.t));}
  if(r.questions.length){lines.push('','## Questions for the client');r.questions.forEach((q,i)=>lines.push((i+1)+'. '+q));}
  lines.push('','## Original message','',srcText);
  return lines.join('\n');
}

if(typeof module !== 'undefined' && module.exports){module.exports={esc,escapeRegExp,isAnalysable,analyseBrief,buildBrief};}
