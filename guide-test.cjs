const {chromium}=require('playwright'),assert=require('assert')
;(async()=>{let b=await chromium.launch({channel:'chrome'});try{
let p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});p.on('pageerror',console.error)
p.setDefaultTimeout(4000);await p.goto('file://'+process.cwd()+'/index.html');await p.waitForSelector('.chapter')
for(let width of [1440,390]){
await p.setViewportSize({width,height:900})
for(let name of ['France','Japan']){
await p.click('#browse');await p.fill('#directory input',name);await p.click('#countryRows button')
await p.waitForSelector('#leader');await p.waitForTimeout(250)
assert.equal(await p.innerText('#profile h2'),name)
assert.equal(await p.locator('dialog[open]').count(),0)
assert(await p.locator('#leader path').getAttribute('d'))
await p.screenshot({path:'/tmp/'+name+width+'.png'})
}
await p.click('.returnAtlas');await p.waitForSelector('#leader',{state:'hidden'})
}}finally{await b.close()}})()
