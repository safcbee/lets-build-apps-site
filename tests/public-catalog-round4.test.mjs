import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
const root = new URL('../',import.meta.url);
const read = path => readFileSync(new URL(path,root),'utf8');
const catalog = JSON.parse(read('marketing/apps.json'));
const versions = {
  sentences:'1.2.2', 'my-world':'1.1.2', countdowns:'1.2',
  'better-pictures':'1.1', 'better-coffee':'1.0.1',
};
test('confirmed UK releases agree between catalogue and product-page software metadata',()=>{
  for(const [key,version] of Object.entries(versions)){
    const app=catalog.apps.find(item=>item.key===key);
    assert.equal(app.publicVersion,version,key);
    const html=read('public'+app.sitePath+'index.html');
    const schemas=[...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>(.*?)<\/script>/gs)].map(match=>JSON.parse(match[1]));
    const software=schemas.find(value=>value['@type']==='SoftwareApplication');
    assert.equal(software.softwareVersion,version,key);
    assert.equal(software.downloadUrl,app.appStoreUrl,key);
  }
});
test('Travel Plans free tier and £3.99 UK one-time unlock agree across all purchase and privacy surfaces',()=>{
  const travel=catalog.apps.find(app=>app.key==='travel-plans');
  assert.match(travel.commercialModel,/One trip is free/i);
  assert.match(travel.commercialModel,/£3\.99.*one.time.*Full Version/i);
  for(const path of ['public/index.html','public/travel-plans/index.html','public/travel-plans/privacy/index.html','public/privacy/index.html','public/press/index.html']){
    const text=read(path);
    assert.match(text,/£3\.99/,path);
    assert.match(text,/one.time.*Full Version|Full Version.*one.time/i,path);
    assert.match(text,/Previous paid buyers keep full access/i,path);
  }
  for(const path of ['public/travel-plans/index.html','public/travel-plans/privacy/index.html']){
    assert.doesNotMatch(read(path),/Travel Plans Plus|£2\.99|£19\.99/,path);
  }
});
test('published text surfaces use only the current domain while rejection fixtures retain the old domain',()=>{
  const files=[];
  function walk(directory){
    for(const entry of readdirSync(directory,{withFileTypes:true})){
      const path=join(directory,entry.name);
      if(entry.isDirectory())walk(path);
      else if(/\.(?:html|xml|txt|json|js|css)$/.test(entry.name))files.push(path);
    }
  }
  walk(fileURLToPath(new URL('../public/',import.meta.url)));
  for(const path of files)assert.doesNotMatch(readFileSync(path,'utf8'),/apps\.leary\.cloud/i,path);
  assert.match(read('public/sitemap.xml'),/https:\/\/letsbuildappshq\.com\//);
  assert.match(read('tests/fixtures/stale-campaign.md'),/apps\.leary\.cloud/);
});
