import fs from 'node:fs';
const retest=process.argv.includes('--retest');
process.chdir(retest?'QA-Reports/retest':'QA-Reports');
const rows=JSON.parse(fs.readFileSync('execution.json','utf8'));
const put=(name,data)=>fs.writeFileSync(name,data);
function csv(name,fields,lines){
 const quote=x=>'"'+String(x??'').replaceAll('"','""')+'"';
 put(name+'.csv','\ufeff'+[fields,...lines].map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n')
}
const specs={
D10:['Malformed property link returns a server error','Low','P4','listing','Invalid MongoDB ID reaches findById.','Validate ID and return 400 or 404.'],
D01:['Invalid property text and transaction types are saved','Medium','P2','listing','No trimmed length or sale/rent checks. Updates skip required fields.','Trim and require all text, enforce name length 10–62 and sale/rent enum on create and update.'],
D02:['Invalid price or room counts persist','High','P1','listing','Numbers have no range or integer checks.','Require whole prices 1000–10000000 and room counts 1–10. Validate updates too.'],
D03:['Offers can cost more than the asking price or be nonpositive','High','P1','listing','Discount comparison exists only in React.','Check 0 < discountedPrice < regularPrice on the server for offers and reset otherwise.'],
D04:['Missing listing text returns server error','Medium','P2','listing','Mongoose validation reaches generic 500 handler.','Return 400 with field errors before saving.'],
D05:['Invalid contact data enters admin inbox','Medium','P2','user','Contact fields lack email and trimmed text validation.','Trim and check fields and email before save and show actionable inline feedback.'],
D06:['Missing enquiry fields return server error','Medium','P2','user','Required-field errors fall through to generic error handler.','Map invalid enquiry fields to HTTP 400.'],
D07:['Empty article body or whitespace title publishes','Medium','P2','post','Truthiness checks accept spaces and empty Quill markup.','Check trimmed title and meaningful editor content before create and edit.'],
D08:['Duplicate blog title triggers generic outage message','Medium','P3','post','Unique title and slug conflicts are unhandled.','Map duplicate keys to 409 and show which field conflicts.'],
D09:['Marathi-only blog title produces HTTP 500','Medium','P2','post','ASCII slug conversion leaves an empty required slug.','Generate a Unicode-safe unique slug or stable ID and handle unsupported input explicitly.']
};
const manual=[
['Images','Live Cloudinary upload, retrieval and cleanup','Blocked','Requires a separately approved test cloud. No outbound storage calls allowed.'],
['Owner contact','Deliver an email to a controlled inbox','Blocked','External email prohibited. Only the mailto link was checked.'],
['Mobile','Physical Android and iOS touch, keyboard and file picker','Not executed','Only desktop Edge viewports exercised.'],
['Navigation','Cross-browser full journey in Firefox and Safari','Not executed','Use isolated browser contexts and repeat publication and profile workflows.'],
['Images','Interrupted network halfway through six uploads','Not executed','Disconnect after two successes, check retained previews and retry only remaining files.'],
['Authentication','Eight-hour natural expiration in an open browser','Not executed','Leave synthetic session open past expiry, reload and confirm protected page redirect.']
];
const all=[...rows,...manual.map(([mod,name,status,actual],i)=>({id:'M0'+(i+1),mod,name,status,actual,layer:'Manual'}))];
const modules=[...new Set(all.map(r=>r.mod))];
const failed=rows.filter(r=>r.status==='Fail');
const group=id=>failed.filter(r=>r.bug===id);
const bugs=Object.entries(specs).filter(([id])=>group(id).length);
const evidence=r=>r.evidence||(r.layer==='Manual'?'Pending':'execution.json #'+r.id);
const role=r=>['Administration','Blogs','Listing API'].includes(r.mod)?'Synthetic admin':'Isolated fixtures per run.mjs';
const actions={
'protected route':'Guest requesting dashboard reaches sign in',
'missing route message':'Unknown URL renders main content',
'profile update':'Username change displays success',
'signup/login':'Registration navigates to login, credentials open home',
'search pagination and filters':'Show more gives 11 rows, furnished sales give 5 with cheapest first',
'homepage slider':'Next moves to slide 2',
'admin login':'Synthetic admin reaches home',
'admin-only actions blocked for regular users':'Seven restricted requests return 403',
'owner contact link encoding':'Mail body preserves ampersand and hash',
'contact form':'Success message visible after submit',
'failed attempts throttled':'Missing credentials reach HTTP 429',
'credential changes, revoked sessions and current role':'Role unchanged, other session invalidated, previous password refused and updated one works',
'post creation':'Simulated image previews, article opens by slug',
'post editing':'Category restored, cover uploaded, updated title shown',
'search handles downtime':'Mock 500 displays alert',
'search reset using Properties':'All selected and search input cleared',
'delete own listing':'Owner listing count for ID becomes zero',
'sign out':'Redirect to sign in',
'delete disposable account':'No database user remains for email',
'disable offer and lower price':'Save and return to detail page',
'create listing with simulated upload':'Image preview appears and submit opens property',
'category opens matching blogs':'Category listing includes demo article'
};
const cases=all.map(r=>[r.id,r.mod,r.layer,role(r),r.name,r.expected===r.name||!r.expected?actions[r.name]||(r.mod==='Mobile'?'Page fits viewport or navigation completes':r.name.startsWith('dashboard ')?'First data cell visible and unobstructed':'Verify '+r.name):r.expected,r.actual,r.status,r.bug,evidence(r)]);
const fields=['ID','Module','Method','Precondition','Action and test data','Expected','Observed','Result','Defect','Evidence'];
csv('Functional_Test_Cases',fields,cases);
csv('Regression_Test_Suite',fields,cases.filter(r=>r[2]!=='Manual'));
csv('Functional_Defect_Report',['ID','Title','Module','Preconditions','Test data','Steps to reproduce','Expected','Actual','Severity','Priority','Evidence','Suspected cause','Affected source','Recommended fix','Status'],bugs.map(([id,[title,sev,pri,file,cause,fix]])=>{
 const g=group(id),r=g[0],unique=k=>[...new Set(g.map(x=>x[k]))].join(' | ');
 return [id,title,r.mod,role(r),unique('name'),id==='D10'?'GET /api/listing/get/invalid and check status':({listing:'POST /api/listing/create or /api/listing/update/:id with valid fixture in run.mjs and indicated field changed. Compare listing before and after.',post:'As admin POST /api/post/createpost with indicated title or body. Inspect status and posts collection.',user:'POST /api/user/contactus with fixtures.mjs enquiry modified as indicated. Count contacts.'})[file],unique('expected'),unique('actual'),sev,pri,g.map(evidence).join(', '),cause,'api/controllers/'+file+'.controller.js and corresponding model',fix,'Open']
}));
const count=(status,a=all)=>a.filter(r=>r.status===status).length;
const statuses=['Pass','Fail','Blocked','Not executed'];
const stats=a=>statuses.map(s=>count(s,a)).join(' | ');
const summary=all.length+' designed, '+rows.length+' executed, '+count('Pass')+' passed, '+failed.length+' failed, '+count('Blocked')+' blocked, '+count('Not executed')+' not executed. '+(100*count('Pass')/rows.length).toFixed(1)+'% passed among executed cases.';
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
put('Automation_Report.html','<!doctype html><meta charset=utf-8><title>PropertyNavigator QA</title><style>body{font:16px system-ui;margin:4%;color:#16304b}td,th{padding:9px;text-align:left;border-bottom:1px solid #ccd}th{position:sticky;top:0;background:#16304b;color:white}.Fail{background:#ffe2dc}.Pass td:first-child{border-left:4px solid teal}input{padding:10px;width:50%}</style><h1>PropertyNavigator · Functional QA</h1><p>'+summary+'</p><p>Edge • isolated MongoDB • simulated Cloudinary • see Test_Execution_Summary.md for limits</p><input placeholder="Filter by result, ID, module or text" oninput="for(const r of document.querySelectorAll(\'tbody tr\'))r.hidden=!r.innerText.toLowerCase().includes(this.value.toLowerCase())"><table><thead><tr>'+fields.map(f=>'<th>'+f+'</th>').join('')+'</tr></thead><tbody>'+cases.map(a=>'<tr class="'+a[7]+'">'+a.map(v=>'<td>'+(String(v).endsWith('.png')?'<a href="'+v+'">Screenshot</a>':esc(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table>');

const overview=['# PropertyNavigator functional test execution','',fs.readFileSync('isolation.txt','utf8'),'','Branch mca-final-year. Existing uncommitted application changes were the build under test. No live credentials, Atlas connection, email delivery or Cloudinary assets used.','',summary,'',modules.length+' modules. '+bugs.length+' grouped defects. '+['Critical','High','Medium','Low'].map(s=>s+' '+bugs.filter(([,v])=>v[1]===s).length).join(', ')+'.','',
'| Module | Passed | Failed | Blocked | Not run |','|---|---:|---:|---:|---:|',...modules.map(m=>'| '+m+' | '+stats(all.filter(r=>r.mod===m))+' |'),'',
'## Readiness and recommended order','',
'Core journeys are usable for controlled demonstrations. Hold release until listing integrity defects and user-visible publication failures are fixed and retested. Case counts include boundary variants and do not estimate the percentage of users affected.','',
...bugs.sort((a,b)=>a[1][2].localeCompare(b[1][2])).map(([id,[title,sev,pri]])=>'- '+pri+' '+id+' '+title+' ('+group(id).length+' failed cases)'),
'','## Scope','',
'Real built React UI in headless Edge, Express index.js and MongoDB on loopback. Each run verifies a unique empty database, then drops only that database. The browser blocks nonlocal requests. Cloudinary upload_stream is simulated with local preview URLs. Actual Multer parsing and application validation run. Search downtime is simulated. Image checks do not establish real file decoding or CDN delivery. No live user was used.',
'',
'The HTML report filters by ID or result. execution.json records outcomes after each case. Browser failure screenshots are in evidence. HTTP and persistence assertions are the evidence for API failures. Counts cover the latest full run only. The three existing Node tests and Vite build passed separately and are excluded. Pilot harness errors were corrected before rerunning.',
'',
'Checks span multiple layers. Individual cases may test a single layer, such as browser validity, while subsequent cases verify persistence. Mobile coverage uses responsive sizes and navigation, not physical devices. No exhaustive combination or every-control guarantee. Real storage, email, browser diversity, upload interruption and natural expiry remain outstanding.',
'','## Remaining manual cases','',...manual.map(([m,n,s,a])=>'- '+s+' — '+n+'. '+a),
'','See Coverage_Inventory.md, Functional_Coverage.csv, Business_Rule_Clarifications.md and README.md.'];
put('Test_Execution_Summary.md',overview.join('\n')+'\n');
if(retest){
  const baseline=JSON.parse(fs.readFileSync('../execution.json','utf8'));
  const target=baseline.filter(r=>/^D0[1-8]$/.test(r.bug));
  const recovered=target.filter(old=>rows.some(r=>r.name===old.name && r.status==='Pass'));
  const summaryLines=[
    '# D01-D08 regression results','',summary,'',
    recovered.length+' of '+target.length+' previously failing D01-D08 checks passed.',
    'This run includes three extra blog edit checks. Original reports remain in the parent directory.',
    '', '## Remaining failures','',
    ...failed.map(r=>'- '+r.id+' '+r.bug+' '+r.name+' - '+r.actual),
    '', 'Run from the project root after building the client and starting temporary MongoDB.',
    '', '    node QA-Reports/run.mjs --retest','    node QA-Reports/report.mjs --retest',
    '', 'Real Express and Edge, synthetic accounts, isolated MongoDB and simulated Cloudinary.',
    fs.readFileSync('isolation.txt','utf8')
  ];
  put('Test_Execution_Summary.md',summaryLines.join('\n')+'\n');
  console.log(summaryLines.join('\n'));
  process.exit(0);
}
const inventory=[];
for(const folder of ['client/src/pages','client/src/components','client/src','api/routes','api/models','api/controllers']){
 for(const file of fs.readdirSync('../'+folder).filter(f=>/\.jsx?$/.test(f))){
 const path=folder+'/'+file;
 const lines=fs.readFileSync('../'+path,'utf8').split(/\r?\n/);
 lines.forEach((line,i)=>{
 let kind;
 if(/router\.(get|post|put|delete)\(/.test(line))kind='API';
 else if(/<Route\s/.test(line))kind='Page';
 else if(/<(input|textarea|select|option|button|form|a |Link|Modal|Button|TextInput|Select|FileInput|ReactQuill|Swiper)\b|onClick=|window.confirm/.test(line))kind='Control';
 else if(/\.(find|findById|findOne|create|save|updateOne|findOneAndDelete|findByIdAndDelete|findOneAndUpdate|countDocuments)\(/.test(line))kind='Data operation';
 else if(folder==='api/models'&&/^    \w+:/.test(line))kind='Field';
 else if(/fetch\(|upload\(|clipboard|mailto:/.test(line))kind='Integration';
 if(kind)inventory.push([kind,path,i+1,lines.slice(i,i+(kind==='Control'?6:1)).join(' ').replace(/\s+/g,' ').trim().slice(0,240)])
 })
 }}
csv('Functional_Coverage',['Discovery only','File','Line','Source context'],inventory);
console.log(summary,bugs.length+' defects',inventory.length+' inventory entries')
