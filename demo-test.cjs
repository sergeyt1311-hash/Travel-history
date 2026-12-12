const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({reducedMotion:'reduce'})
p.setDefaultTimeout(5000)
const url=require('node:url').pathToFileURL(process.cwd()+'/index.html').href
await p.goto(url);await p.waitForSelector('.chapter')
const saved=await p.evaluate(()=>Object.keys(countries).slice(0,35).map(k=>[countries[k][0],k,0,0,'country','','','']))
await p.setInputFiles('#json',{name:'35.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(saved))})
await p.waitForFunction(()=>document.querySelectorAll('.chapter').length===35)
await p.click('#preview50')
await p.waitForURL('**/index.html?demo=50')
await p.waitForFunction(()=>document.querySelectorAll('.chapter').length===80)
assert.deepEqual(await p.locator('#stats em').allTextContents(),['80','50','6'])
await p.click('#simulate');await p.waitForURL(url)
await p.waitForFunction(()=>document.querySelectorAll('.chapter').length===35)
console.log('35 saved countries → 80 demo cities in 50 countries → original 35 saved countries')
}finally{await browser.close()}
})()
