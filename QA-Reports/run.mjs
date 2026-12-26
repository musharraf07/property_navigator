import express from 'express';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import User from '../api/models/user.model.js';
import Listing from '../api/models/listing.model.js';
import Post from '../api/models/post.model.js';
import auth from '../api/routes/auth.route.js';
import users from '../api/routes/user.routes.js';
import posts from '../api/routes/post.route.js';
import listings from '../api/routes/listing.route.js';
import path from 'node:path';
import assert from 'node:assert/strict';
process.env.JWT_SECRET=randomUUID();
const db='qa_'+randomUUID().replaceAll('-','');
import {createRequire} from 'node:module';
import {photo,png,flatData,enquiry} from './fixtures.mjs';
import fs from 'node:fs';
import dotenv from 'dotenv';
import {v2 as cloud} from 'cloudinary';
import {Writable} from 'node:stream';
import Contact from '../api/models/contact.model.js';
const require=createRequire(import.meta.url);
const {chromium,request}=require(require.resolve('playwright-core',{paths:['QA-Reports','.local']}));
const dir=process.argv.includes('--retest')?'QA-Reports/retest/':'QA-Reports/', rows=[];
fs.mkdirSync(dir+'evidence',{recursive:true});
const save=()=>fs.writeFileSync(dir+'execution.json',JSON.stringify(rows,null,2));
dotenv.config=()=>({});
Object.assign(process.env,{MONGO:'mongodb://127.0.0.1:27018/'+db+'?directConnection=true',PORT:'0',NODE_ENV:'test',RENDER:'',CLOUDINARY_CLOUD_NAME:'mock',CLOUDINARY_API_KEY:'mock',CLOUDINARY_API_SECRET:'mock'});
let server,browser,base,serial=0,failed=0,simulate=0;
cloud.uploader.upload_stream=(_,cb)=>new Writable({write(chunk,enc,done){
 setTimeout(()=>{cb(simulate?{http_code:simulate}:null,{secure_url:base+'/image-unavailable.svg?mock='+ ++serial});done()},100)
}});
const listen=express.application.listen;
express.application.listen=function(port,host){
 assert.equal(host,'127.0.0.1');assert.equal(port,'0');
 return server=listen.call(this,0,host)
};
try{
await import('../index.js');
await mongoose.connection.asPromise();
while(!server)await new Promise(r=>setTimeout(r,10));
const c=mongoose.connection;
assert.equal(c.host,'127.0.0.1');assert.equal(c.port,27018);assert.equal(c.name,db);
assert.equal((await c.db.command({ping:1})).ok,1);
assert.equal(await User.countDocuments()+await Listing.countDocuments()+await Post.countDocuments()+await Contact.countDocuments(),0);
base='http://127.0.0.1:'+server.address().port;
fs.writeFileSync(dir+'isolation.txt',[new Date().toISOString(),c.host,c.port,c.name,'ping OK, empty collections, dotenv disabled, Cloudinary stubbed'].join(' '));
await Promise.all([User.init(),Post.init()]);
browser=await chromium.launch({channel:'msedge',headless:true});
const p=await browser.newPage();
p.setDefaultTimeout(3500);
await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
p.on('pageerror',e=>{console.log('runtime error',e.name);failed++});
let dismiss=false;p.on('dialog',d=>dismiss?d.dismiss():d.accept());
const go=async url=>{await p.goto(base+url,{waitUntil:'domcontentloaded'});await p.waitForSelector('header')};
let mod='Navigation';
const check=async(name,fn,expected=name,bug='',layer='Edge')=>{
 const id='T'+String(rows.length+1).padStart(3,'0');
 let actual='Verified',status='Pass',evidence='';
 try{actual=(await fn())||actual;if(typeof actual!=='string')actual='Verified'}
 catch(e){
   failed++;status='Fail';actual=e.message.split('\n')[0].slice(0,160);
   if(layer==='Edge'){evidence='evidence/'+id+'.png';await p.screenshot({path:dir+evidence,fullPage:true,mask:[p.locator('input[type=password]')]}).catch(()=>{evidence=''})}
   if(!bug)console.log(id,name,actual)
 }
 rows.push({id,mod,name,layer,expected,status,actual,bug:status==='Fail'?bug:'',evidence});save()
};
const api=(...args)=>check(args[0],args[1],args[2],args[3],'API + MongoDB');
const eq=(actual,expected)=>assert.deepEqual(actual,expected,'Observed '+JSON.stringify(actual)?.slice(0,100)+' expected '+JSON.stringify(expected)?.slice(0,100));
const body=async()=>p.locator('body').innerText();
const seen=async s=>p.getByText(s).first().waitFor();
const read=async path=>(await p.request.get(base+'/api/'+path)).json();
const send=async(path,data,method='POST')=>p.request.fetch(base+'/api/'+path,{method,data});
const file=async(selector='input[type=file]',files=photo())=>p.setInputFiles(selector,files);
const upload=async()=>{await file();await click('text=Upload Image');await wait('form img[src*="mock="]')};
const wait=s=>p.locator(s).first().waitFor();
const click=s=>p.locator(s).first().click();
const password=randomUUID();
async function signin(email){await go('/sign-in');await p.fill('#email',email);await p.fill('#password',password);await click('#signin-btn');await p.waitForURL(base+'/')}
const register=async username=>{const r=await fetch(base+'/api/auth/signup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,email:username+'@example.invalid',password})});assert.ok(r.ok);return User.findOne({username})};
const admin=await register('qaadmin');admin.isAdmin=true;await admin.save();
const img=base+'/image-unavailable.svg';
const flat={...flatData,userRef:admin.id,imageUrls:[img,img+'?b']};
const list=await Listing.create(Array.from({length:11},(_,i)=>({...flat,name:flat.name+' '+i,type:i<6?'rent':'sale',regularPrice:50000+i})));
const post=await Post.create({title:'Demo post',slug:'demo-post',category:'Buying and selling',content:'<p>Sample article</p>',image:img,userId:admin.id});
await check('signed-out small screens',async()=>{
for(const width of [320,375,768]){
await p.setViewportSize({width,height:800});await go('/sign-in');
const w=await p.evaluate(()=>document.body.scrollWidth);
if(w>width){console.log('signed-out width',width,w);throw Error()}
}
});
await p.setViewportSize({width:1280,height:850});
await check('protected route',async()=>{await go('/dashboard');await p.waitForURL('**/sign-in')});
await check('missing route message',async()=>{await go('/missing');await wait('main')});
await check('Guest opens rental section and property without owner action',async()=>{
 await go('/');await click('a[href="/search?type=rent"]');await click('a[href^="/listing/"]');await seen(/month/);eq(await p.getByText('Contact landlord').count(),0)
});
mod='Authentication';
for(const [label,patch,status] of [['duplicate email',{email:admin.email},409],['duplicate username',{username:admin.username},409],['blank username',{username:'   '},400],['bad email',{email:'a@b'},400],['11 characters',{password:'x'.repeat(11)},400],['73 bytes',{password:'x'.repeat(73)},400],['12 characters',{password:'x'.repeat(12)},200],['72 bytes',{password:'x'.repeat(72)},200]]){
 await api('Signup '+label,async()=>{const before=await User.countDocuments(),username='owner'+before;
 const r=await send('auth/signup',{username,email:username+'@example.invalid',password,...patch});eq(r.status(),status);eq(await User.countDocuments(),before+Number(status===200));return 'HTTP '+status+' and user count verified'},'HTTP '+status+' with matching record count')
}
await api('Signup padded username and email',async()=>{eq((await send('auth/signup',{username:'  Asha  ',email:' asha@example.invalid ',password})).status(),200);eq(await User.countDocuments({username:'Asha',email:enquiry.email}),1)},'Persist trimmed name and email once');
await check('empty signup is blocked',async()=>{await go('/sign-up');assert.ok(await p.locator('#username').evaluate(e=>!e.checkValidity()))});
await check('signup/login',async()=>{await go('/sign-up');await p.fill('#username','newuser');await p.fill('#email','test@example.invalid');await p.fill('#password',password);await click('form:has(#username) button');await p.waitForURL('**/sign-in');await signin('test@example.invalid')});
await check('admin-only actions blocked for regular users',async()=>{
  for (const [method,url] of [['GET','user/getallusers/'+admin.id],['GET','listing/getcontacts'],['DELETE','user/deleteusers/'+admin.id],['DELETE','listing/deletebyadmin/'+list[0].id],['DELETE','listing/deletecontact/000000000000000000000000'],['PUT','post/updatepost/'+post.id+'/'+admin.id],['DELETE','user/delete/'+admin.id]]) {
    assert.equal((await p.request.fetch(base+'/api/'+url,{method})).status(),403);
  }
});
mod='Home and details';await check('homepage slider',async()=>{await go('/');await click('.swiper-button-next');await p.waitForFunction(()=>document.querySelector('.swiper').swiper.activeIndex===1)});
mod='Search';await check('search pagination and filters',async()=>{await go('/search');await p.getByText('Show more',{exact:true}).click();await p.waitForFunction(()=>document.querySelectorAll('a[href^="/listing/"]').length===11);await p.check('#sale');await p.check('#furnished');await p.selectOption('#sort_order','regularPrice_asc');await click('form:has(#sale) button');await p.waitForFunction(()=>document.querySelectorAll('a[href^="/listing/"]').length===5);assert.equal(await p.locator('a[href^="/listing/"]').first().getAttribute('href'),'/listing/'+list[6].id)});
await check('search reset using Properties',async()=>{await go('/search?type=sale&searchTerm=flat');await wait('a[href^="/listing/"]');await click('header a[href="/search"]');await p.waitForSelector('#all:checked');assert.equal(await p.inputValue('#searchTerm'),'')});
await check('special characters in search',async()=>{await go('/search?searchTerm=%5B');await p.getByText('No listing found!').waitFor()});
await check('search handles downtime',async()=>{await p.route('**/api/listing/get?*',r=>r.fulfill({status:500,json:{success:false}}));await go('/search');await wait('[role=alert]');await p.unroute('**/api/listing/get?*')});
mod='Owner contact';await check('owner contact link encoding',async()=>{await go('/listing/'+list[0].id);await p.getByText('Contact landlord').click();await p.fill('#message','Hello & #1');const href=await p.locator('a[href^="mailto:"]').getAttribute('href');assert.equal(new URL(href).searchParams.get('body'),'Hello & #1')});
mod='Enquiries';await check('contact form',async()=>{await go('/contact');await p.fill('[name=name]','test');await p.fill('[name=email]','test@example.invalid');await p.fill('textarea','test enquiry');await click('#update-btn');await p.getByText('Message sent successfully!').waitFor()});
mod='Profile';await check('empty personal listings feedback',async()=>{await go('/profile');await click('#show-lisitngs');await p.getByText(/no listings|no properties/i).waitFor()});
await check('profile update',async()=>{await p.fill('#username','changed');await click('#update-btn');await p.getByText(/updated successfully/).waitFor()});
const owner=await User.findOne({username:'changed'});
mod='Profile';
for(const url of ['/profile','/dashboard?tab=profile'])await check('Replace avatar and refresh '+url,async()=>{
 await go(url);const before=(await User.findById(owner.id)).avatar;await file();await wait('form img[src*="mock="]');await click('#update-btn');await seen(/updated successfully/);await p.reload();await wait('header img[src*="mock="]');const saved=(await User.findById(owner.id)).avatar;assert.notEqual(saved,before);eq(await p.locator('header img').getAttribute('src'),saved)
});
await check('Save unchanged profile',async()=>{await go('/profile');await click('#update-btn');await seen(/updated successfully/);eq((await User.findById(owner.id)).username,'changed')});
mod='Listing form';
await go('/create-listing');
await check('Empty create form required controls',async()=>{for(const id of ['name','description','address','bedrooms','bathrooms','regularPrice'])eq(await p.locator('#'+id).evaluate(e=>e.checkValidity()),false)});
for(const [field,values] of Object.entries({bedrooms:[0,1,10,11,1.5,-1],bathrooms:[0,1,10,11,2.5,-1],regularPrice:[0,999,1000,10000000,10000001,999999999999,-1,1000.5],name:[9,10,62,63]}))
for(const n of values){
 const valid=field==='name'?n>=10:Number.isInteger(n)&&n>=(field==='regularPrice'?1000:1)&&n<=(field==='regularPrice'?10000000:10);
 await check('Enter '+field+' '+n+(field==='name'?' characters':''),async()=>{const el=p.locator('#'+field);await el.fill(field==='name'?'a'.repeat(n):String(n));if(field==='name'&&n===63)eq((await el.inputValue()).length,62);eq(await el.evaluate(e=>e.checkValidity()),valid)},n===63?'Truncate at 62':valid?'Native validation accepts':'Native validation rejects')
}
await check('Refresh unsaved listing',async()=>{await p.reload();eq(await p.inputValue('#name'),'');eq(await Listing.countDocuments({userRef:owner.id}),0)});
mod='Images';
for(const [label,mimeType,buffer,status] of [['PNG','image/png',png,201],['empty','image/png',Buffer.alloc(0),415],['broken','image/jpeg',png,415],['unsupported','text/plain',png,415],['2 MiB','image/png',Buffer.concat([png],2097152),201],['2 MiB + 1','image/png',Buffer.concat([png],2097153),413],...await p.evaluate(()=>['jpeg','webp'].map(t=>document.createElement('canvas').toDataURL('image/'+t))).then(a=>a.map((s,i)=>[i?'WebP':'JPEG',i?'image/webp':'image/jpeg',Buffer.from(s.split(',')[1],'base64'),201]))]){
 await check('Upload '+label,async()=>{const r=await p.request.post(base+'/api/upload',{headers:{'X-Requested-With':'PropertyNavigator'},multipart:{image:{name:'sample',mimeType,buffer}}});eq(r.status(),status);const b=await r.json();assert.ok(status===201?b.url.startsWith(base):b.message);return 'HTTP '+status},'HTTP '+status+' and URL or message','','Multipart API + mock')
}
const images=async n=>{await file('#images',Array.from({length:n},(_,i)=>photo(i)));await click('#upload-btn')};
await check('Seven files rejected before upload',async()=>{await images(7);await seen(/at most 6/);eq(await p.locator('form img').count(),0)});
for(const [code,msg] of [[400,/rejected this image/],[401,/authentication failed/],[500,/storage is unavailable/]])await check('Simulate Cloudinary '+code,async()=>{simulate=code;try{await images(1);await seen(msg)}finally{simulate=0}},'Show '+msg);
await check('Six duplicate photos and submit lock',async()=>{await images(6);assert.ok(await p.isDisabled('#submit-btn'));await p.locator('form img').nth(5).waitFor();eq(await p.locator('form img').count(),6)});
await check('Remove and replace sixth preview',async()=>{await click('form button:has-text("Delete")');eq(await p.locator('form img').count(),5);await images(1);await p.locator('form img').nth(5).waitFor()});
mod='Pricing';
for(const [id,v] of Object.entries({name:'Malabar Hill flat',description:'Sunny',address:'Mumbai',bedrooms:2,bathrooms:1,regularPrice:50000}))await p.fill('#'+id,String(v));
await p.check('#offer');
for(const price of [0,-1,50000,50001])await check('Rent 50000 discount price '+price,async()=>{await p.fill('#discountedPrice',String(price));await click('#submit-btn');if(price>0)await seen(/below the regular/);else eq(await p.locator('#discountedPrice').evaluate(e=>e.checkValidity()),false);eq(await Listing.countDocuments({userRef:owner.id}),0)},'Invalid discount blocked and zero saved');
mod='Property lifecycle';
await check('create listing with simulated upload',async()=>{await go('/create-listing');for(const [id,val] of Object.entries({name:'New test apartment',description:'Sample home',address:'Test',bedrooms:'2',bathrooms:'1',regularPrice:'50000'}))await p.fill('#'+id,val);
await p.check('#offer');await p.fill('#discountedPrice','45000');
await p.setInputFiles('#images',{name:'test.png',mimeType:'image/png',buffer:png});await click('#upload-btn');await wait('form img');await click('#submit-btn');await p.waitForURL('**/listing/*')});
const created=await Listing.findOne({name:'New test apartment'});
await check('Refresh new rental and verify detail price, discount and persisted image',async()=>{await p.reload();await seen(/45,000/);assert.match(await body(),/5000 OFF/);eq(created.userRef,owner.id);eq(created.regularPrice,50000);eq(created.discountedPrice,45000);eq(created.imageUrls.length,1);eq(await Listing.countDocuments({userRef:owner.id}),1)});
await check('Offer visible on home, search and owner profile',async()=>{for(const url of ['/','/search?offer=true','/profile']){await go(url);if(url==='/profile')await click('#show-lisitngs');await wait('a[href="/listing/'+created.id+'"]');if(url!=='/profile')await seen(/45,000/)}})
await check('Edit rental to sale with second photo',async()=>{await go('/update-listing/'+created.id);await wait('form img');await p.check('#sale');await images(1);await p.locator('form img').nth(1).waitFor();await click('#submit-btn');await p.waitForURL('**/listing/*');await seen(/45,000/);eq((await Listing.findById(created.id)).imageUrls.length,2);eq((await read('listing/get?type=sale'))[0]._id,created.id);assert.ok(!(await body()).includes('/ month'))})
await check('Cancel own listing deletion',async()=>{await go('/profile');await click('#show-lisitngs');dismiss=true;try{await p.getByRole('button',{name:'Delete',exact:true}).click();await p.waitForTimeout(200);eq(await Listing.countDocuments({_id:created.id}),1)}finally{dismiss=false}});
await check('disable offer and lower price',async()=>{await go('/update-listing/'+created.id);await wait('form img');await p.uncheck('#offer');await p.fill('#regularPrice','30000');await click('#submit-btn');await p.waitForURL('**/listing/*')});
await check('Offer removed from results and new price saved',async()=>{eq((await Listing.findById(created.id)).discountedPrice,0);eq((await read('listing/get?offer=true')).some(x=>x._id===created.id),false);await seen(/30,000/)});
await check('missing edit record feedback',async()=>{await go('/update-listing/000000000000000000000000');await wait('[role=alert]')});
await check('edit someone else listing blocked',async()=>{await go('/update-listing/'+list[0].id);await wait('[role=alert]')});
await check('delete own listing',async()=>{await go('/dashboard?tab=profile');await click('#show-lisitngs');await p.getByRole('button',{name:'Delete',exact:true}).click();await p.waitForTimeout(200);assert.equal(await Listing.countDocuments({_id:created.id}),0)});
await check('Deleted property not searchable or viewable',async()=>{eq(await read('listing/get?searchTerm=New%20test'),[]);await go('/listing/'+created.id);await seen(/Something went wrong/)});
mod='Authentication';await check('sign out',async()=>{await go('/profile');await click('#signout-btn');await p.waitForURL('**/sign-in')});
await check('Back after signout cannot restore private page',async()=>{await p.goBack();await p.waitForTimeout(300);eq(await p.locator('#currentPassword').count(),0);eq(await read('auth/session'),null)});
await check('delete disposable account',async()=>{await signin('test@example.invalid');await go('/profile');await p.fill('#currentPassword',password);await p.getByText('Delete account',{exact:true}).click();await p.waitForTimeout(250);assert.equal(await User.countDocuments({email:'test@example.invalid'}),0)});
mod='Administration';await check('admin login',async()=>await signin('qaadmin@example.invalid'));
mod='Blogs';await check('missing post editor feedback',async()=>{await go('/update-post/000000000000000000000000');await wait('[role=alert]')});
await check('category opens matching blogs',async()=>{await go('/post/demo-post');await p.getByText('Buying and selling',{exact:true}).click();await p.waitForURL('**/blogs?category=*');await wait('a[href="/post/demo-post"]')});
await check('post creation',async()=>{await go('/create-post');await upload();await p.fill('#title','Test article');await p.locator('.ql-editor').fill('Example body');await click('form:has(#title) button[type=submit]');await p.waitForURL('**/post/test-article')});
await check('post editing',async()=>{await go('/dashboard?tab=posts');await click('a[href="/update-post/'+post.id+'"]');await wait('#title');assert.equal(await p.inputValue('select'),'Buying and selling');await upload();await p.fill('#title','Edited title');await click('form:has(#title) button[type=submit]');await p.waitForURL('**/post/*');await p.getByText('Edited title',{exact:true}).waitFor()});
mod='Administration';for(const tab of ['posts','users','contactdetails','listings'])await check('dashboard '+tab,async()=>{await go('/dashboard?tab='+tab);await wait('td');assert.ok(await p.locator('td').first().evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}))});
await check('Dashboard listings show more equals database',async()=>{await go('/dashboard?tab=listings');await click('text=Show more');await p.locator('tbody tr').nth(10).waitFor();eq(await p.locator('tbody tr').count(),await Listing.countDocuments())});
for(const [tab,label,model,query] of [['posts','Test article',Post,{slug:'test-article'}],['contactdetails','test enquiry',Contact,{message:'test enquiry'}],['users','Asha',User,{username:'Asha'}],['listings','Local Mumbai flat 9',Listing,{_id:list[9].id}]]){
 await check('Compare '+tab+' row count and cancel deletion of '+label,async()=>{
 await go('/dashboard?tab='+tab);await wait('td');const row=p.locator('tr').filter({hasText:label}).first();await row.waitFor();eq(await p.locator('tbody tr').count(),Math.min(tab==='listings'?9:999,await model.countDocuments()));await row.getByText('Delete',{exact:true}).click();await click('text=No, cancel');eq(await model.countDocuments(query),1)
 });
 await check('Confirm admin deletion of '+label,async()=>{await go('/dashboard?tab='+tab);const row=p.locator('tr').filter({hasText:label}).first();await row.getByText('Delete',{exact:true}).click();await click('text=Yes, I');await row.waitFor({state:'hidden'});eq(await model.countDocuments(query),0);await p.reload();await p.waitForTimeout(350);eq(await row.count(),0)})
}
mod='Search';
const mixed=await Listing.create(Array.from({length:24},(_,i)=>({...flat,name:'Seawoods Vista '+String(i).padStart(2,'0'),offer:i%2===0,discountedPrice:i%2===0?40000:0,parking:i%3!==0,furnished:i%4!==0,type:i%5?'sale':'rent',regularPrice:60000-i,createdAt:new Date(2025,1,1+i)})));
for(const term of ['Seawoods Vista 04','SEAwoods','vista',' ','[','NoneHere',''])await api('Search literal '+JSON.stringify(term),async()=>{const expected=(await Listing.find().sort({createdAt:-1,_id:-1})).filter(l=>l.name.toLowerCase().includes(term.toLowerCase()));const got=await read('listing/get?limit=100&searchTerm='+encodeURIComponent(term));eq(got.map(r=>r._id),expected.map(l=>l.id));return got.length+' exact IDs in order'},'Exact database matches in newest order');
for(const filter of ['type=sale','type=rent','type=all','offer=true','parking=true','furnished=true','type=sale&parking=true&offer=true&furnished=true']){
 for(const sort of ['regularPrice','createdAt'])for(const order of ['asc','desc']){
 await api('Seawoods '+filter+' '+sort+' '+order,async()=>{
 const want=mixed.filter(l=>[...new URLSearchParams(filter)].every(([k,v])=>v==='all'||String(l[k])===v)).sort((a,b)=>(a[sort]-b[sort])*(order==='asc'?1:-1)).map(l=>l.id);
 const got=[];for(let start=0;start<want.length+1;start+=9)got.push(...(await read('listing/get?searchTerm=Seawoods&'+filter+'&sort='+sort+'&order='+order+'&startIndex='+start)).map(l=>l._id));eq(got,want);return got.length+' ordered IDs matched'
 },'All pages match independently filtered and sorted fixture IDs exactly')
 }}
await check('Header search, two more pages, refresh and history',async()=>{await go('/');await p.fill('header input','Seawoods');await p.press('header input','Enter');for(const count of [18,24]){await click('text=Show more');await p.locator('a[href^="/listing/"]').nth(count-1).waitFor()}
 eq(await p.locator('a[href^="/listing/"]').evaluateAll(a=>a.map(x=>x.pathname.split('/').pop())),mixed.map(l=>l.id).reverse());await p.reload();await wait('#searchTerm');await wait('a[href^="/listing/"]');eq(await p.inputValue('#searchTerm'),'Seawoods');await p.goBack();await p.waitForURL(base+'/');await p.goForward();await wait('a[href^="/listing/"]')});
mod='Home and details';
await check('Slider next then previous and share feedback',async()=>{await go('/listing/'+list[0].id);for(const [button,index] of [['next',1],['prev',0]]){await click('.swiper-button-'+button);await p.waitForFunction(i=>document.querySelector('.swiper').swiper.activeIndex===i,index);await p.waitForTimeout(400)}await click('[aria-label="Copy property link"]');await seen(/Link copied|Unable to copy/)});
await check('Broken and legacy photo fallback',async()=>{const demo=await Listing.create({...flat,imageUrls:[base+'/missing.png','https://firebasestorage.googleapis.com/qa']});await go('/listing/'+demo.id);await p.locator('.swiper img[src="/image-unavailable.svg"]').nth(1).waitFor();await demo.deleteOne()});
mod='Enquiries';
for(const [label,patch] of [['invalid email',{email:'bad'}],['blank message',{message:'  '}],['missing name',{name:''}],['empty message',{message:''}],['long message',{message:'visit '.repeat(1000)}]]){
 await api('Submit '+label,async()=>{const n=await Contact.countDocuments(),r=await send('user/contactus',{...enquiry,...patch}),delta=await Contact.countDocuments()-n;if(label!=='long message'&&(Math.floor(r.status()/100)!==4||delta))throw Error('HTTP '+r.status()+', inserted '+delta);if(label==='long message')eq([r.status(),delta],[200,1]);return 'HTTP '+r.status()+', inserted '+delta},label==='long message'?'2xx, one record':'4xx, no record',label.includes('missing')||label.includes('empty')?'D06':'D05')
}
mod='Listing API';
const valid={...flat,name:'Powai Garden apartment'};
for(const [field,values,bug] of [['name',['short',' '.repeat(10),'a'.repeat(63)],'D01'],['description',['','  '],'D01'],['address',['','  '],'D01'],['type',['lease'],'D01'],['regularPrice',[0,999,-1,10000001,999999999999,1000.5],'D02'],['bedrooms',[0,11,1.5],'D02'],['bathrooms',[-1,11,1.5],'D02'],['discountedPrice',[50000,51000,-1,0],'D03'],['imageUrls',[[],Array(7).fill(img),['bad']],'']]){
for(const v of values)for(const mode of ['create','update']){
 const value=field==='imageUrls'?v.length+' images '+(v[0]==='bad'?'bad URL':''):JSON.stringify(v);
 await api(mode+' '+field+' = '+value,async()=>{
 const doc=mode==='update'?await Listing.create(valid):null;
 const n=await Listing.countDocuments();
 const r=await send('listing/'+mode+(doc?'/'+doc.id:''),{...valid,[field]:v});
 const after=doc?await Listing.findById(doc.id):null;
 const changed=doc?JSON.stringify(after[field])!==JSON.stringify(doc[field]):await Listing.countDocuments()!==n;
 await Listing.deleteMany({name:valid.name});if(!doc&&r.ok()){const b=await r.json();await Listing.deleteOne({_id:b._id})}
 if(doc)await Listing.deleteOne({_id:doc.id});
 if(changed||r.status()<400||r.status()>=500)throw Error('HTTP '+r.status()+', database '+(changed?'changed':'unchanged'));
 return 'HTTP '+r.status()+', unchanged'
 },'4xx and database unchanged',v===''&&mode==='create'?'D04':bug)
}}
mod='Blogs';
for(const [label,patch,bug] of [['empty title',{title:''},''],['empty content',{content:''},''],['whitespace title',{title:'   '},'D07'],['empty editor',{content:'<p><br></p>'},'D07'],['duplicate title',{title:'Edited title'},'D08'],['Marathi title',{title:'मुंबई'},'D09'],['long formatted article',{content:'<strong>Market</strong>'.repeat(500)},'']]){
await api('Publish '+label,async()=>{const data={title:'Mumbai '+label,content:'Article',...patch},r=await send('post/createpost',data),doc=await Post.findOne({title:data.title,content:data.content});if(doc)await doc.deleteOne();if(label==='Marathi title'||label.startsWith('long'))eq([r.status(),!!doc],[200,true]);else if(r.status()<400||r.status()>=500||doc)throw Error('HTTP '+r.status()+', saved '+!!doc);return 'HTTP '+r.status()},label==='Marathi title'||label.startsWith('long')?'200 and persisted':'4xx and no insertion',bug)
}
await api('Blog totals and edited cover',async()=>{const b=await read('post/getposts');eq(b.totalPosts,await Post.countDocuments());assert.ok(b.posts.find(x=>x.title==='Edited title').image.includes('mock='))});
mod='Administration';
await api('Repeated deletion of removed records',async()=>{const id='000000000000000000000000',out=[];for(const path of ['listing/deletebyadmin/'+id,'listing/deletecontact/'+id,'user/deleteusers/'+id,'post/deletepost/'+id+'/'+admin.id])out.push((await send(path,undefined,'DELETE')).status());assert.ok(out.every(x=>[200,204,404].includes(x)));return 'Observed HTTP '+out.join(', ')},'Record repeated delete semantics for clarification');

mod='Enquiries';
await check('Contact form missing fields and malformed address',async()=>{await go('/contact');eq(await p.locator('form:has(textarea) :invalid').count(),3);await p.fill('[name=email]','bad');assert.ok(await p.locator('[name=email]').evaluate(e=>e.validity.typeMismatch))});
await check('Submit only spaces as enquiry message',async()=>{await go('/contact');await p.fill('[name=name]',enquiry.name);await p.fill('[name=email]',enquiry.email);await p.fill('textarea','   ');await click('#update-btn');await p.waitForTimeout(450);if(await Contact.countDocuments({message:'   '}))throw Error('Saved three spaces and confirmed success')},'Reject blank message without saving','D05');
await check('Double click a valid enquiry',async()=>{await go('/contact');for(const [k,v] of Object.entries(enquiry))await p.fill('[name='+k+']',v);await p.dblclick('#update-btn');await seen(/Message sent successfully/);eq(await Contact.countDocuments(enquiry),1);eq(await p.inputValue('textarea'),'')},'Persist once and clear form');
mod='Blogs';
for(const [title,content,bug] of [['   ','Example','D07'],['Mumbai homes','','D07'],['Edited title','Duplicate','D08'],['मुंबई','Local article','D09']]){
await check('Editor title '+JSON.stringify(title)+' body '+JSON.stringify(content),async()=>{
 await go('/create-post');await p.fill('#title',title);const editor=p.locator('.ql-editor');await editor.fill('Temporary');await editor.fill(content);
 const res=p.waitForResponse(r=>r.url().endsWith('/createpost'),{timeout:1600}).catch(()=>null);await click('form:has(#title) button[type=submit]');const r=await res;await p.waitForTimeout(450);
 const saved=await Post.findOne({title,content:{$ne:post.content}});if(bug==='D09'||bug==='D08'){if(r?.status()===500)throw Error('HTTP 500, generic service error');if(bug==='D09')assert.ok(saved);else eq(r?.status(),409)}
 else if(saved)throw Error('Published empty field and navigated to article')
},bug==='D09'?'Publish nonempty Marathi title':bug==='D08'?'Show title conflict':'Do not publish empty fields',bug)
}
await check('Missing blog feedback',async()=>{await go('/post/no-such-article');await seen(/Post not found/)});
await Post.create(Array.from({length:11},(_,i)=>({title:'Guide '+i,slug:'guide-'+i,category:'Invest',image:img,userId:admin.id,content:'<p>Market guide</p>'})));
for(const route of ['/blogs?category=Invest','/dashboard?tab=posts'])await check('More posts '+route,async()=>{await go(route);await click('text=Show more');await p.locator('a[href^="/post/guide-"]').nth(route.startsWith('/blogs')?21:10).waitFor({state:'attached'});eq(new Set(await p.locator('a[href^="/post/guide-"]').evaluateAll(a=>a.map(x=>x.pathname))).size,11)});
mod='Property lifecycle';
const createForm=async name=>{await go('/create-listing');for(const [id,v] of Object.entries({name,description:'Near station & park',address:'Bandra (West)',bedrooms:10,bathrooms:10,regularPrice:10000000}))await p.fill('#'+id,String(v));await p.check('#sale');await p.check('#parking');await p.check('#furnished');await images(1);await wait('form img')};
await check('Whitespace listing title from browser',async()=>{const name=' '.repeat(10);await createForm(name);await click('#submit-btn');await p.waitForTimeout(550);if(await Listing.countDocuments({name}))throw Error('Published listing with ten spaces as name')},'Block blank listing name','D01');
const saleName='Bandra Park View & Co';
await check('Double click Publish at maximum room and price boundaries',async()=>{await createForm(saleName);await p.dblclick('#submit-btn');await p.waitForURL('**/listing/*');const docs=await Listing.find({name:saleName});eq(docs.length,1);const d=docs[0];eq([d.bedrooms,d.bathrooms,d.regularPrice,d.parking,d.furnished,d.type,d.discountedPrice,d.offer],[10,10,10000000,true,true,'sale',0,false])});
await check('Edit unchanged then convert sale to discounted rent at minimums',async()=>{const doc=await Listing.findOne({name:saleName});const edit=async()=>{await go('/update-listing/'+doc.id);await wait('form img')};await edit();await click('#submit-btn');await p.waitForURL('**/listing/*');eq((await Listing.findById(doc.id)).regularPrice,10000000);await edit();await p.check('#rent');await p.check('#offer');for(const [id,v] of Object.entries({name:'Bandra rent home',address:'Nerul',description:'Sea view',bedrooms:1,bathrooms:1,regularPrice:1000,discountedPrice:1}))await p.fill('#'+id,String(v));await p.uncheck('#parking');await p.uncheck('#furnished');await click('#submit-btn');await p.waitForURL('**/listing/*');await seen(/month/);const saved=await Listing.findById(doc.id);eq([saved.name,saved.address,saved.description,saved.bedrooms,saved.bathrooms,saved.regularPrice,saved.discountedPrice,saved.type,saved.offer,saved.parking,saved.furnished],['Bandra rent home','Nerul','Sea view',1,1,1000,1,'rent',true,false,false])});
mod='Ownership';
await api('Two sellers publish and retrieve separate inventories',async()=>{
const pairs=[];for(const username of ['sellerone','sellertwo']){
const u=await register(username),ctx=await request.newContext({baseURL:base});pairs.push([u,ctx]);eq((await ctx.post('/api/auth/signin',{data:{email:u.email,password}})).status(),200);
eq((await ctx.post('/api/listing/create',{data:{...valid,name:'Vashi apartment '+username}})).status(),201)
}
for(const [u,ctx] of pairs){const docs=await (await ctx.get('/api/user/listings/'+u.id)).json();eq(docs.length,1);eq(docs[0].userRef,u.id);eq(await Listing.countDocuments({userRef:u.id}),1);await ctx.dispose()}
});
await check('Delete seller and inspect remaining property contact',async()=>{const u=await User.findOne({username:'sellerone'});eq((await send('user/deleteusers/'+u.id,undefined,'DELETE')).status(),200);eq(await User.countDocuments({_id:u.id}),0);const docs=await read('listing/get?searchTerm=sellerone');if(!docs.length)return 'Delisted';await go('/listing/'+docs[0]._id);await click('text=Contact landlord');await seen(/contact details are unavailable/);return 'Listing still searchable, contact unavailable. Clarify retention.'},'Observe owner removal and contact state');
mod='Mobile';
await check('375px navigate header and search from About',async()=>{await p.setViewportSize({width:375, height:820});await go('/');await click('header a[href="/about"]');await p.waitForURL('**/about');await p.fill('header input','Seawoods');await p.press('header input','Enter');await click('a[href^="/listing/"]');await seen(/Seawoods Vista/)});
await p.setViewportSize({width:1280,height:850});

mod='Navigation';
for(const url of ['/about','/blogs','/search','/contact','/'])await check('Header link '+url,async()=>{await go('/profile');await click('header a[href="'+url+'"]');await p.waitForURL(base+url);await wait('header')});
mod='Search';
await check('Combined filters persist then clear',async()=>{await go('/search?searchTerm=Seawoods');await wait('a[href^="/listing/"]');for(const id of ['sale','offer','parking','furnished'])await p.check('#'+id);await p.selectOption('#sort_order','regularPrice_desc');await click('form:has(#sale) button');await p.waitForURL('**/*regularPrice*');await p.reload();await wait('a[href^="/listing/"]');for(const id of ['sale','offer','parking','furnished'])eq(await p.isChecked('#'+id),true);eq(await p.inputValue('#sort_order'),'regularPrice_desc');eq(await p.locator('a[href^="/listing/"]').evaluateAll(a=>a.map(x=>x.pathname.split('/').pop())),mixed.filter(l=>l.type==='sale'&&l.offer&&l.parking&&l.furnished).map(l=>l.id));for(const id of ['offer','parking','furnished'])await p.uncheck('#'+id);await p.check('#all');await click('form:has(#sale) button');await p.locator('a[href^="/listing/"]').nth(8).waitFor()});
mod='Images';
for(const [label,payload,re] of [['unsupported',{...photo(),mimeType:'text/plain',name:'note.txt'},/Choose JPEG/],['oversized',{...photo(),buffer:Buffer.alloc(2097153)},/exceeds the 2 MB/],['corrupt',{...photo(),buffer:Buffer.from('broken')},/valid JPEG/]])await check('Listing file error '+label,async()=>{await go('/create-listing');await file('#images',payload);await click('#upload-btn');await seen(re);eq(await p.locator('form img').count(),0)},'Show '+re+' and no preview');
await check('No photo prevents create and navigation discards form',async()=>{await go('/create-listing');for(const [id,v] of Object.entries({name:'No image property',description:'Near park',address:'Mumbai',bedrooms:1,bathrooms:1,regularPrice:2000}))await p.fill('#'+id,String(v));await click('#submit-btn');await seen(/at least one image/);await click('header a[href="/about"]');await p.goBack();eq(await p.inputValue('#name'),'');eq(await Listing.countDocuments({name:'No image property'}),0)});
mod='Home and details';
await check('Malformed property link shows failure',async()=>{await go('/listing/invalid');await seen(/Something went wrong/)});
await api('Invalid property identifier',async()=>{const status=(await p.request.get(base+'/api/listing/get/invalid')).status();if(![400,404].includes(status))throw Error('HTTP '+status);return 'HTTP '+status},'400 or 404 for malformed identifier','D10');
if(process.argv.includes('--retest')){
  mod='Blogs';
  for(const [title,content,status] of [['   ','Body',400],['Guide revised','<p>&nbsp;<br></p>',400],['Guide 1','Body',409]]){
    await api('Edit blog with '+JSON.stringify({title,content}),async()=>{
      const before=await Post.findOne({slug:'guide-0'}).lean();
      const r=await send('post/updatepost/'+before._id+'/'+admin.id,{title,content},'PUT');
      eq(r.status(),status);
      assert.deepEqual(await Post.findById(before._id).lean(),before);
      return 'HTTP '+status+', unchanged';
    },'Reject edit and preserve original',status===409?'D08':'D07');
  }
}
mod='Mobile';for(const url of ['/','/about','/contact','/search','/sign-in','/sign-up','/profile','/blogs','/create-post','/create-listing','/dashboard?tab=users','/listing/'+list[0].id,'/post/demo-post']){
 await check('375px body fits '+url,async()=>{await p.setViewportSize({width:375,height:820});await go(url);await p.waitForTimeout(120);
 const w=await p.evaluate(()=>document.body.scrollWidth);eq(w<=375,true)})
}
await p.setViewportSize({width:1280,height:800});mod='Authentication';await check('sidebar sign out',async()=>{await go('/dashboard');await p.getByText('Sign Out',{exact:true}).first().click();await p.waitForURL('**/sign-in')});mod='Profile';
await check('Change email username password then login again',async()=>{const u=await register('vashiseller');await signin(u.email);await go('/profile');const newEmail='vashi@example.invalid',newPassword=randomUUID();for(const [id,value] of Object.entries({email:newEmail,username:'newvashi',currentPassword:password,password:newPassword}))await p.fill('#'+id,value);await click('#update-btn');await seen(/updated successfully/);await click('#signout-btn');await p.waitForURL('**/sign-in');await p.fill('#email',newEmail);await p.fill('#password',newPassword);await click('#signin-btn');await p.waitForURL(base+'/');await go('/profile');eq(await p.inputValue('#username'),'newvashi');eq(await p.inputValue('#email'),newEmail);eq((await User.findById(u.id)).email,newEmail);eq((await send('user/update/'+u.id,{email:admin.email,currentPassword:newPassword})).status(),409);eq((await User.findById(u.id)).email,newEmail)});
mod='Authentication';await check('credential changes, revoked sessions and current role', async()=>{

 const a=await request.newContext({baseURL:base}),b=await request.newContext({baseURL:base});
 const account=await register('securitycheck');
 const data={email:account.email,password};
 for (const ctx of [a,b]) {
  const r=await ctx.post('/api/auth/signin',{data});
  assert.ok(r.ok());const body=await r.json();assert.ok(!body.password&&!body.sessionIds);
 }
 const url='/api/user/update/'+account.id;
 const next=randomUUID();
 assert.equal((await a.post(url,{data:{password:next}})).status(),403);
 assert.equal((await a.post(url,{data:{email:'changed@example.invalid',currentPassword:'wrong'}})).status(),403);
 assert.equal((await a.post(url,{data:{username:'updatetest',isAdmin:true}})).status(),200);
 assert.equal((await (await a.get('/api/auth/session')).json()).isAdmin,false);
 assert.equal((await a.post(url,{data:{password:next,currentPassword:password}})).status(),200);
 assert.equal((await b.get('/api/auth/session')).status(),401);
 assert.equal((await a.get('/api/auth/session')).status(),200);
 assert.equal((await b.post('/api/auth/signin',{data})).status(),401);
 assert.equal((await b.post('/api/auth/signin',{data:{...data,password:next}})).status(),200);
 const saved=await b.storageState();
 assert.ok((await b.post('/api/auth/signout')).ok());
 const restored=await request.newContext({baseURL:base,storageState:saved});
 assert.equal((await restored.get('/api/auth/session')).status(),401);
 await restored.dispose();await a.dispose();await b.dispose();
});
await check('failed attempts throttled', async()=>{

 const ctx=await request.newContext({baseURL:base});
 let status;
 for(let i=0;i<16;i++) {status=(await ctx.post('/api/auth/signin',{data:{}})).status();if(status===429)break;}
 assert.equal(status,429);await ctx.dispose();
});
console.log('checks',rows.length);console.log('failures',failed);process.exitCode=failed?1:0;
} finally{
await browser?.close();
if(mongoose.connection.name===db && mongoose.connection.host==='127.0.0.1' && db.startsWith('qa_'))await mongoose.connection.dropDatabase();
await mongoose.disconnect();server?.close()
}
