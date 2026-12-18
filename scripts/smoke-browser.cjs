'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.BS_TEST_URL||'http://localhost:8767/';
const pin=process.env.BS_TEST_PIN;
if(!pin)throw Error('Set BS_TEST_PIN before running the browser smoke test.');
async function unlock(page){
 await page.goto(base,{waitUntil:'domcontentloaded'});
 await page.locator('#sitePin').fill(pin);
 await page.getByRole('button',{name:'Unlock map'}).click();
 await page.locator('#list article').first().waitFor({timeout:22000});
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
 const desk=await browser.newContext({viewport:{width:1440,height:960},geolocation:{latitude:33.2077,longitude:-87.5744},permissions:['geolocation']});
 const page=await desk.newPage();const errors=[];page.on('pageerror', e=>errors.push(e.message));
 await unlock(page);
 assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex, nofollow');
 assert.equal(await page.locator('[data-id=bs-0062]').count(),0);
 assert(await page.locator('[data-id=bs-0048]').isVisible());
 await page.locator('[data-id=bs-0048]').click();
 await page.getByRole('heading',{name:'Then and now',exact:true}).waitFor();
 assert(await page.locator('#detail a[href*="map_action=pano"]').count());
 assert(await page.getByRole('heading',{name:'Property history',exact:true}).count());
 await page.locator('#closeDetail').click();
 await page.getByRole('button',{name:'Nearby public history'}).click();
 await page.locator('#nearbyStatus').filter({hasText:/sorted by distance/}).waitFor({timeout:12000});
 assert.match(await page.locator('#list article').first().innerText(),/straight-line distance/);
 assert.equal(await page.locator('[data-id=bs-0033]').count(),0);
 await page.locator('#fullMap').click();assert.equal(await page.locator('#listPanel').isVisible(),false);
 await page.locator('#fullMap').click();
 await page.locator('#resetFilters').click();
 await page.locator('#category').selectOption('aviation');
 assert.match(await page.locator('#list article').first().innerText(),/Aviation/);
 await page.locator('#period').selectOption('2000:2100');
 assert.equal(await page.locator('#fromYear').inputValue(),'2000');
 await page.locator('#areaSearch').click();
 assert.equal(await page.locator('#areaSearch').getAttribute('aria-pressed'),'true');
 await page.locator('#resetFilters').click();
 await page.locator('#researchOnly').check();
 assert.equal(await page.locator('[data-id=bs-0056]').count(),1);
 await page.getByRole('button',{name:'Lock website'}).click();
 await page.locator('#pinForm').waitFor();
 assert.deepEqual(errors,[]);
 const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2,hasTouch:true});
 const m=await mobile.newPage();await unlock(m);
 assert.equal(await m.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
 await m.locator('[data-id=bs-0048]').click();
 const h=await m.locator('#detail').evaluate(e=>e.clientHeight);await m.getByRole('button',{name:'Expand or shrink story sheet'}).click();
 assert(await m.locator('#detail').evaluate(e=>e.clientHeight)>h);
 await m.locator('#closeDetail').click();
 console.log('Passed desktop and mobile map, PIN, category/era, area, nearby, detail, archive and research filters.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
