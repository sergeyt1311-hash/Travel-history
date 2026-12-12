const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{let b=await chromium.launch({channel:'chrome'});try{
for(let width of [1440,390]){
let p=await b.newPage({viewport:{width,height:900},hasTouch:true,reducedMotion:'reduce'});p.setDefaultTimeout(3500);p.on('pageerror',console.error)
await p.goto('file://'+process.cwd()+'/index.html');await p.waitForSelector('.chapter')
async function tap(){let r=await p.locator('canvas').boundingBox();await p.touchscreen.tap(r.x+r.width*.55,r.y+r.height*.5);await p.waitForSelector('#profile h2');console.log(await p.innerText('#profile h2'))}
await tap();await p.screenshot({path:'/tmp/callout'+width+'.png'});let r=await p.locator('canvas').boundingBox()
let tip=await p.locator('#nation').boundingBox()
assert(tip.x+tip.width<r.x+r.width*.06||tip.y+tip.height<r.y+r.height*.06)
await p.touchscreen.tap(r.x+r.width*.60,r.y+r.height*.61)
assert.notEqual(await p.innerText('#profile h2'),'Algeria')
await tap()
await p.click('#profile .gold');await p.waitForSelector('.journalTip');await p.reload();await p.waitForSelector('.journalTip')
async function scrollStop(index,name){
 await p.locator('.chapter').nth(index).evaluate(el=>window.scrollTo({top:el.getBoundingClientRect().top+scrollY-innerHeight*.35,behavior:'instant'}))
 await p.waitForFunction(name=>document.querySelector('#location').textContent.startsWith(name)&&!document.querySelector('#location').hidden,name)
}
async function top(){await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.waitForSelector('#location',{state:'hidden'})}
await scrollStop(0,'Algeria')
await p.click('.chapter .placeHead button');await p.fill('textarea','Country note');await p.click('form .gold')
await p.getByText('Country note').waitFor();await top()
console.log(await p.innerText('#stats'));assert.deepEqual(await p.locator('#stats em').allTextContents(),['0','1','1'])
await tap();await p.getByText('Remove from visited').click();await p.waitForFunction(()=>document.querySelectorAll('#stats em')[1].textContent==='0')
await p.click('#browse');await p.fill('#directory input','Norway');await p.click('#countryRows button');await p.click('#profile .gold');await p.waitForFunction(()=>document.querySelectorAll('#stats em')[1].textContent==='1')
await p.click('header .add');await p.fill('#finder input','Oslo');await p.click('#results button');await p.click('form .gold');await p.waitForFunction(()=>document.querySelectorAll('.chapter').length===2)
await scrollStop(0,'Oslo');await scrollStop(1,'Norway')
assert(await p.locator('.chapter').nth(1).locator('.lead img').count())
await top();assert.deepEqual(await p.locator('#stats em').allTextContents(),['1','1','1']);console.log(width,'OK')
}}finally{await b.close()}})()
