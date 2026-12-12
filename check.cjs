const {chromium}=require('playwright');
(async()=>{let b=await chromium.launch({channel:'chrome'});try{
let p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});p.setDefaultTimeout(4000);p.on('pageerror',console.error);await p.goto('file://'+process.cwd()+'/index.html');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/new.png',fullPage:true})
await p.evaluate(()=>localStorage.meridian=JSON.stringify([['Oslo','NO',10.74609,59.91273]]));await p.reload();await p.waitForSelector('#cards h3');console.log(await p.innerText('#stats'))
await p.click('header .add');await p.fill('#finder input','Oslo');await p.click('#results button');await p.fill('textarea','Another visit');await p.setInputFiles('#photo','assets/338515.jpg');await p.click('form .gold');await p.waitForSelector('#cards img[src^="data:"]');await p.reload();await p.waitForSelector('#cards img[src^="data:"]');console.log(await p.innerText('#stats'))
await p.click('#cards .placeHead button');await p.selectOption('#status','wish');await p.click('form .gold');await p.waitForSelector('#wish.active');console.log(await p.innerText('#stats'))
for(let sel of ['#share','#backup']){let d=p.waitForEvent('download');await p.click(sel);let path=await (await d).path();if(sel==='#backup'){p.once('dialog',d=>d.accept());await p.setInputFiles('#json',{name:'test.json',mimeType:'application/json',buffer:require('fs').readFileSync(path)});await p.waitForTimeout(300)}}
await p.setViewportSize({width:390,height:844});console.log(await p.evaluate(()=>document.body.scrollWidth));await p.screenshot({path:'/tmp/mob.png',fullPage:true})
}finally{await b.close()}})()
