import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {startAmbient,wireTabs} from '../public/assets/home-interactions.js';
import {evaluateStatuses,lookupApp} from '../scripts/check-app-store-status.mjs';
const {JSDOM}=createRequire(import.meta.url)('jsdom');
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
function environment(){
 const dom=new JSDOM(html,{url:'https://synthetic.invalid/',runScripts:'outside-only'}),win=dom.window,doc=win.document;
 const frames=new Map();let sequence=0,observer,measurements=0;
 const query=new win.EventTarget();query.matches=false;win.matchMedia=()=>query;
 win.requestAnimationFrame=callback=>{frames.set(++sequence,callback);return sequence;};win.cancelAnimationFrame=id=>frames.delete(id);
 win.IntersectionObserver=class{constructor(callback){observer=callback;}observe(){}disconnect(){observer=undefined;}};
 const context={setTransform(){},clearRect(){},createRadialGradient(){return{addColorStop(){}};},beginPath(){},arc(){},fill(){}};
 const canvas=doc.getElementById('darkroom-canvas');canvas.getContext=()=>context;canvas.getBoundingClientRect=()=>{measurements++;return{width:400,height:300};};
 Object.defineProperty(doc,'hidden',{value:false,writable:true,configurable:true});
 return{dom,win,doc,frames,query,canvas,intersection:value=>observer?.([{isIntersecting:value}]),flush:()=>{const callbacks=[...frames.values()];frames.clear();callbacks.forEach(callback=>callback(0));},measurements:()=>measurements};
}

test('ambient lifecycle owns one loop, pauses offscreen/hidden, follows live Reduce Motion and caches layout',()=>{
 const e=environment();let moving=0,still=0;const dispose=startAmbient(e.canvas,(_size,animate)=>{if(animate)moving++;else still++;},e.win,e.doc);
 assert.equal(e.frames.size,0);e.intersection(true);assert.equal(e.frames.size,1);e.intersection(true);assert.equal(e.frames.size,1);
 for(let i=0;i<100;i++)e.flush();assert.equal(moving,100);assert.equal(e.measurements(),1);
 e.intersection(false);assert.equal(e.frames.size,0);e.flush();assert.equal(moving,100);
 e.intersection(true);e.doc.hidden=true;e.doc.dispatchEvent(new e.win.Event('visibilitychange'));assert.equal(e.frames.size,0);
 e.doc.hidden=false;e.doc.dispatchEvent(new e.win.Event('visibilitychange'));assert.equal(e.frames.size,1);
 e.query.matches=true;e.query.dispatchEvent(new e.win.Event('change'));assert.equal(e.frames.size,0);assert.equal(still,1);e.flush();assert.equal(still,1);
 e.query.matches=false;e.query.dispatchEvent(new e.win.Event('change'));assert.equal(e.frames.size,1);
 e.win.dispatchEvent(new e.win.Event('resize'));assert.equal(e.measurements(),2);assert.equal(e.frames.size,1);
 dispose();assert.equal(e.frames.size,0);e.win.dispatchEvent(new e.win.Event('resize'));assert.equal(e.measurements(),2);e.dom.window.close();
});

test('actual homepage keys change only their focused tablist with roving focus and panel labels',()=>{
 const e=environment();e.win.wireTabs=wireTabs;e.win.startAmbient=(canvas,draw)=>startAmbient(canvas,draw,e.win,e.doc);
 const script=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1].replace(/import \{ startAmbient, wireTabs \} from '[^']+';/,'');e.win.eval(script);
 const key=(element,value)=>{element.focus();element.dispatchEvent(new e.win.KeyboardEvent('keydown',{key:value,bubbles:true,cancelable:true}));};
 const deck=e.doc.getElementById('deck-name').textContent;
 const apps=e.doc.querySelectorAll('#lt-dock [role="tab"]');key(apps[0],'ArrowRight');assert.equal(e.doc.activeElement,apps[1]);assert.equal(apps[1].getAttribute('aria-selected'),'true');assert.equal(e.doc.getElementById('deck-name').textContent,deck);
 key(apps[1],'End');assert.equal(e.doc.activeElement,apps[apps.length-1]);key(e.doc.activeElement,'Home');assert.equal(e.doc.activeElement,apps[0]);
 const modes=e.doc.querySelectorAll('.ltToggle [role="tab"]');key(modes[0],'ArrowRight');assert.equal(e.doc.activeElement,modes[1]);assert.equal(e.doc.getElementById('lt-detail').getAttribute('aria-labelledby'),modes[1].id);assert.equal(e.doc.getElementById('deck-name').textContent,deck);
 const pills=e.doc.querySelectorAll('#deck-pills [role="tab"]');key(pills[0],'End');assert.equal(e.doc.activeElement,pills[pills.length-1]);assert.notEqual(e.doc.getElementById('deck-name').textContent,deck);
 for(const list of e.doc.querySelectorAll('[role="tablist"]')){assert.equal(list.querySelectorAll('[tabindex="0"]').length,1);for(const tab of list.querySelectorAll('[role="tab"]'))assert.ok(e.doc.getElementById(tab.getAttribute('aria-controls')));}
 e.doc.getElementById('deck-prev').click();assert.equal(e.doc.getElementById('deck-feature-content').getAttribute('aria-labelledby'),e.doc.querySelector('#deck-pills [aria-selected="true"]').id);
 const selected=e.doc.getElementById('deck-name').textContent;key(e.doc.querySelector('#lt-primary-cta'),'ArrowLeft');assert.equal(e.doc.getElementById('deck-name').textContent,selected);
 e.dom.window.close();
});

test('monitor flags version and numeric storefront-price drift without fabricating missing matches',async()=>{
 const app={key:'synthetic',name:'Synthetic',storefrontName:'Synthetic',appleId:'123',stage:'live',publicVersion:'1.0',expectedDownloadPrice:{amount:0,currency:'GBP',storefront:'gb'}};
 const observed={name:'Synthetic',version:'1.0',price:'Free',downloadPrice:0,currency:'GBP',storefront:'gb'};
 const check=value=>evaluateStatuses({apps:[app]},{123:value});
 assert.equal(check(observed).alerts.length,0);
 assert.deepEqual(check({...observed,version:'2.0'}).alerts.map(a=>a.type),['storefront-version-changed']);
 for(const change of [{downloadPrice:1.99},{currency:'USD'},{storefront:'us'}])assert.ok(check({...observed,...change}).alerts.some(a=>a.type==='download-price-changed'));
 assert.ok(check({...observed,downloadPrice:null}).alerts.some(a=>a.type==='download-price-unavailable'));
 assert.ok(check({...observed,version:null}).alerts.some(a=>a.type==='storefront-version-unavailable'));
 assert.ok(check(null).alerts.some(a=>a.type==='live-listing-missing'));
 const copy=JSON.stringify(app);check({...observed,version:'2.0',downloadPrice:2});assert.equal(JSON.stringify(app),copy);
 const looked=await lookupApp('123','gb',async()=>Response.json({resultCount:1,results:[{trackName:'Synthetic',version:'1.0',price:0,currency:'GBP',formattedPrice:'Free',trackViewUrl:'https://synthetic.invalid/'}]}));assert.equal(looked.downloadPrice,0);assert.equal(looked.currency,'GBP');assert.equal(looked.storefront,'gb');
 await assert.rejects(lookupApp('123','gb',async()=>new Response('',{status:503})),/503/);
});
