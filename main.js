import {geoArea,geoContains,geoBounds,geoOrthographic,geoPath,geoDistance,geoInterpolate,geoGraticule10} from 'd3-geo'
import {feature} from 'topojson-client'
import quick from 'world-atlas/countries-110m.json'
import map from 'world-atlas/countries-50m.json'
const $=s=>document.querySelector(s),canvas=$('canvas'),c=canvas.getContext('2d'),projection=geoOrthographic().translate([400,400]),path=geoPath(projection,c),land=feature(map,map.objects.countries).features,grid=geoGraticule10(),tip=$('output')
// One fictional dated stop per destination. The order also defines the route.
const itinerary=`2017-03-14 Buenos Aires AR
2017-03-23 Santiago CL
2017-04-09 Rio de Janeiro BR
2017-04-14 São Paulo BR
2017-07-12 Cartagena CO
2017-12-08 Santo Domingo DO
2018-02-15 Mexico City MX
2018-05-22 New York City US
2018-05-25 Miami US
2018-05-28 Las Vegas US
2018-05-30 San Francisco US
2018-06-02 Seattle US
2018-06-04 Toronto CA
2018-06-07 Montréal CA
2018-09-10 London GB
2018-09-12 Manchester GB
2018-09-16 Amsterdam NL
2019-04-20 Copenhagen DK
2019-05-01 Stockholm SE
2019-05-08 Helsinki FI
2019-06-15 Oslo NO
2019-06-18 Bergen NO
2019-08-12 Berlin DE
2019-08-15 Munich DE
2019-08-21 Warsaw PL
2019-08-24 Kraków PL
2022-04-05 Vienna AT
2022-04-08 Salzburg AT
2022-04-13 Budapest HU
2022-04-25 Bucharest RO
2022-05-02 Sofia BG
2022-05-12 Istanbul TR
2022-05-16 Antalya TR
2022-05-21 Tbilisi GE
2022-07-09 Almaty KZ
2022-09-15 Samarkand UZ
2022-11-18 Jaipur IN
2022-11-21 Agra IN
2023-01-11 Bangkok TH
2023-01-14 Chiang Mai TH
2023-01-19 Kuala Lumpur MY
2023-02-03 Singapore SG
2023-06-16 Ubud ID
2023-07-08 Sydney AU
2023-07-12 Melbourne AU
2023-10-18 Taipei TW
2023-10-26 Seoul KR
2023-11-06 Tokyo JP
2023-11-09 Kyoto JP
2023-11-12 Osaka JP
2024-01-17 Manama BH
2024-01-23 Riyadh SA
2024-04-04 Amman JO
2024-04-14 Cairo EG
2024-04-18 Luxor EG
2024-12-07 Cape Town ZA
2025-03-18 Marrakesh MA
2025-03-22 Fes MA
2025-04-08 Tunis TN
2025-05-13 Athens GR
2025-05-20 Tirana AL
2025-06-04 Dubrovnik HR
2025-06-07 Split HR
2025-06-11 Ljubljana SI
2025-09-19 Rome IT
2025-09-21 Florence IT
2025-09-23 Milan IT
2025-09-26 Venice IT
2026-04-12 Lisbon PT
2026-04-16 Porto PT
2026-04-21 Madrid ES
2026-04-25 Sevilla ES
2026-04-28 Barcelona ES
2026-06-10 Zürich CH
2026-06-13 Geneva CH
2026-09-05 Brussels BE
2026-09-08 Brugge BE
2026-09-10 Nice FR
2026-09-13 Lyon FR
2026-09-16 Paris FR`.split('\n')
const sample=itinerary.map(line=>{
 const destination=line.slice(11)
 return cities.find(a=>a[0]+' '+a[1]===destination&&
   (destination!=='Las Vegas US'||a[2]<-114)&&
   (destination!=='Miami US'||a[2]>-81))
})
const examples=sample.map((place,i)=>[...place,'visited',itinerary[i].slice(0,10),'',''])
let saved,visits=[],visited=new Set(),lon=-6,lat=24,zoom=1,pins=[],drag,mode
const grain=document.createElement('canvas');grain.width=grain.height=600
const g=grain.getContext('2d'),im=g.createImageData(600,600)
for(let i=0;i<im.data.length;i+=4){im.data.fill(Math.random()*255,i,i+3);im.data[i+3]=29}
g.putImageData(im,0,0)
function circle(x,y,r,fill,stroke,w=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
function gradient(x,y,r,...colors){let a=c.createRadialGradient(x,y,0,x,y,r);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a}
const simple=feature(quick,quick.objects.countries).features
let moving=false,focusCity=null,chapters=[],inStory=false,restore,queued=false
let journalEntries=[]
let targetCountry=null
function draw(){
tip.hidden=true
let r=350*zoom
projection.rotate([-lon,-lat]).scale(r)
c.clearRect(0,0,800,800)
c.save();c.translate(400,400)
for(let i=0;i<360;i++){c.rotate(Math.PI/180);c.fillStyle=i%10?'#e3cb9655':'#e3cb96aa';c.fillRect(0,376,1,i%10?4:10)}
c.restore()
circle(400,400,370,null,'#e8c89244')
c.save();circle(400,400,351);c.clip()
circle(400,400,352,gradient(280,190,610,'#21415e','#10283f','#030b17'))
for(let f of moving?simple:land){
let hit=visited.has(f.id),active=(targetCountry?.code||(inStory&&focusCity?.[4]==='country'?focusCity[1]:null))===codes.get(f.id)
c.beginPath();path(f);c.fillStyle=active?'#f8d394':hit?'#c49d65':'#354e65';c.fill();c.strokeStyle=active?'#fff7d9':hit?'#ffda93':'#7890a48c';c.lineWidth=active?2:hit?1.1:.75;c.stroke()
}
if(!moving)relief(r);c.beginPath();path(grid);c.strokeStyle='#bddaff24';c.lineWidth=.7;c.stroke()
circle(400,400,352,gradient(240,185,595,'#e4f4ff24','#07152615','#000412dc'))
c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,800,800)
let rim=gradient(400,400,352,'transparent','transparent');rim.addColorStop(.87,'transparent');rim.addColorStop(.98,'#78baff20');rim.addColorStop(.998,'#9acaff88')
circle(400,400,352,rim)
pins=[]
for(let a of visits){let point=a.slice(2,4),[x,y]=projection(point)
if(geoDistance([lon,lat],point)<Math.PI/2&&Math.hypot(x-400,y-400)<351)pins.push({x,y,a})}
if(!targetCountry)routes();for(let {x,y,a} of pins){
if(inStory&&a!==focusCity){circle(x,y,3,'#ffe8a979');continue}
if(inStory){circle(x,y,30,'#ffcc6c40','#fff0bdba',2);circle(x,y,16,'#182237','#ffe0a8',3)}
const tight=!inStory&&pins.some(p=>p.a!==a&&Math.hypot(p.x-x,p.y-y)<26)
const halo=tight?11:19
circle(x,y,halo,gradient(x,y,halo,'#ffdf93cc','#ffaf3944','transparent'))
circle(x,y,tight?5:7,'#74502d99','#ffdf9bbd');circle(x,y,tight?2.7:3.7,'#fff8d5','#f4aa42',1)}
if(pulse>0)circle(400,400,8+60*(1-pulse),null,'rgba(255,221,144,'+pulse+')',2)
c.restore()
c.shadowColor='#74bfff';c.shadowBlur=15;circle(400,400,351,null,'#a2cbefaa',1.7);c.shadowBlur=0
 positionLeader()
}
new ResizeObserver(()=>{let n=canvas.clientWidth*devicePixelRatio;canvas.width=canvas.height=n;c.setTransform(n/800,0,0,n/800,0,0);draw()}).observe(canvas)
function rotate(x,y){lon=(x+540)%360-180;lat=Math.max(-90,Math.min(90,y));draw()}
canvas.onpointerdown=e=>{stop();canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,lon,lat]}
canvas.onlostpointercapture=()=>drag=null
canvas.onpointerleave=()=>tip.hidden=true
canvas.onpointermove=e=>{
let scale=800/canvas.clientWidth
if(drag){if(Math.hypot(e.clientX-drag[0],e.clientY-drag[1])>5)closeCountry();velocity=(drag[4]??e.clientX)-e.clientX;drag[4]=e.clientX;rotate(drag[2]-(e.clientX-drag[0])*scale*.16/zoom,drag[3]+(e.clientY-drag[1])*scale*.16/zoom);return}
hover(e)}
const codes=new Map(Object.keys(countries).map(k=>[countries[k][2],k]))
const regions=land.map(f=>({f,b:geoBounds(f),code:codes.get(f.id)||({'Kosovo':'XK','N. Cyprus':'CY','Somaliland':'SO'})[f.properties.name]}))
function pick(x,y){
 if(Math.hypot(x-400,y-400)>350)return
 const pt=projection.invert([x,y]),[lng,lat]=pt
 return regions.find(({f,b:[[w,s],[e,n]],code})=>code&&lat>=s&&lat<=n&&(w>e?lng>=w||lng<=e:lng>=w&&lng<=e)&&geoContains(f,pt))?.code
}
let hovered
function hover(e){
let d=canvas.getBoundingClientRect(),dist=p=>Math.hypot(p.x-e.offsetX*800/d.width,p.y-e.offsetY*800/d.width),pin=pins.slice().sort((a,b)=>dist(a)-dist(b))[0]
let x=e.offsetX*800/d.width,y=e.offsetY*800/d.width
selected=pin&&dist(pin)<9?pin.a:null
hovered=selected?.[1]||pick(x,y)
canvas.style.cursor=hovered?'pointer':'grab'
tip.hidden=!hovered||!!targetCountry
if(!tip.hidden){tip.textContent=(selected?selected[0]+', ':'')+countries[hovered][0];tip.style.left=Math.min(78,Math.max(22,x/8))+'%';tip.style.top=y/8+'%'}}
let pendingCountry
canvas.onclick=()=>{if(pendingCountry)countryPanel(...pendingCountry);pendingCountry=null}
canvas.onpointerup=e=>{pendingCountry=null;if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<4){hover(e);if(hovered)pendingCountry=[hovered,selected,projection.invert([e.offsetX*800/canvas.clientWidth,e.offsetY*800/canvas.clientHeight])]}else if(!reduced)coast()}
canvas.onkeydown=e=>{let delta={ArrowUp:[0,10],ArrowDown:[0,-10],ArrowLeft:[-10,0],ArrowRight:[10,0]}[e.key];if(delta){e.preventDefault();closeCountry();stop();rotate(lon+delta[0],lat+delta[1])}}
let paused=matchMedia('(prefers-reduced-motion:reduce)').matches,reduced=paused,pulse=0,velocity=0,selected,frame,texture,wishlist=false
const surface=document.createElement('canvas'),ctx=surface.getContext('2d'),img=new Image()
img.onload=()=>{surface.width=5400;surface.height=2700;ctx.drawImage(img,0,0);texture=ctx.getImageData(0,0,5400,2700).data;surface.width=surface.height=700;draw()}
img.src=terrainURL
let lookup,prev
function relief(r){
 if(!texture)return
 if(prev!==lat+':'+r){
 prev=lat+':'+r;lookup=new Int32Array(490000);lookup.fill(-1)
 let t=lat*Math.PI/180,s=Math.sin(t),k=Math.cos(t)
 for(let j=0;j<700;j++)for(let i=0;i<700;i++){
 let x=(i-350)/r,y=(350-j)/r,z=1-x*x-y*y;if(z<0)continue
 z=Math.sqrt(z)
 let row=Math.min(2699,Math.max(0,Math.floor(1350-Math.asin(y*k+z*s)*2700/Math.PI)))
 lookup[j*700+i]=row*5400+Math.floor(2700+Math.atan2(x,z*k-y*s)*2700/Math.PI)%5400
 }}
 let out=ctx.createImageData(700,700),shift=Math.round(lon*15)
 for(let i=0;i<lookup.length;i++){let v=lookup[i];if(v<0)continue
 let x=v%5400,a=texture[4*(v-x+(x+shift+5400)%5400)]
 out.data[4*i]=out.data[4*i+1]=out.data[4*i+2]=a;out.data[4*i+3]=230}
 ctx.putImageData(out,0,0);c.save();c.globalCompositeOperation='overlay';c.drawImage(surface,50,50);c.restore()
}
function routes(){
 if(wishlist||journalEntries.length<2)return
 const line=journalEntries
 c.save()
 c.lineJoin='round';c.lineCap='round'
 for(let i=line.length-1;i>0;i--){
 const from=line[i],to=line[i-1]
 const focus=inStory&&(focusCity===to||focusCity===from)
 const a=from.slice(2,4),b=to.slice(2,4),d=geoDistance(a,b)
 if(d<.0001)continue
 const interpolate=geoInterpolate(a,b)
 // Bow each leg perpendicular to its projected chord. Fade the bend at the horizon.
 const [ax,ay]=projection(a),[bx,by]=projection(b)
 const dx=bx-ax,dy=by-ay,length=Math.hypot(dx,dy)
 if(length<1)continue
 const bend=Math.min(.21*length,58*Math.sqrt(zoom))
 const steps=Math.max(18,Math.ceil(d*70))
 const route=new Path2D()
 let start=true,bead
 for(let j=0;j<=steps;j++){
 const t=j/steps,p=interpolate(t)
 const depth=Math.cos(geoDistance([lon,lat],p))
 if(depth<=0){start=true;continue}
 let [x,y]=projection(p)
 const lift=4*t*(1-t)*bend*depth*depth
 x+=dy/length*lift;y-=dx/length*lift
 if(start)route.moveTo(x,y);else route.lineTo(x,y)
 start=false
 if(j===Math.round(steps*.58)&&depth>.2)bead=[x,y]
 }
 const muted=inStory&&!focus
 c.lineWidth=focus?5:3;c.strokeStyle=muted?'#101a2822':'#edac4826';c.stroke(route)
 c.setLineDash(length>75&&!focus?[3,4]:[])
 c.lineWidth=focus?2.1:1.45
 c.strokeStyle=focus?'#fff1bd':muted?'#efc88948':'#ffe2a7ed'
 c.stroke(route);c.setLineDash([])
 if(bead&&!muted&&length>105){
 const [x,y]=bead
 circle(x,y,10,gradient(x,y,10,'#fff4bdca','#ffba4844','transparent'))
 circle(x,y,focus?2.8:2,'#fffae0')
 }
 }
 c.restore()
}
function spin(){ $('#spin').textContent=paused?'▷':'Ⅱ';$('#spin').ariaLabel=paused?'Resume rotation':'Pause rotation'}
function stop(){moving=false;cancelAnimationFrame(frame);paused=true;pulse=velocity=0;tip.hidden=true;spin()}
function coast(){velocity*=.9;if(Math.abs(velocity)<.2)return;rotate(lon+velocity*.17/zoom,lat);frame=requestAnimationFrame(coast)}
function fly(a){
 exitStory();
 stop();window.scrollTo({top:innerWidth<=850?$('#earth').getBoundingClientRect().top+scrollY-20:0,behavior:'instant'})
 let from=lon,y=lat,z=zoom,dx=(a[2]-lon+540)%360-180,time=performance.now()
 function step(now){let t=reduced?1:Math.min(1,(now-time)/1050),f=t*t*(3-2*t)
 zoom=z+(1.65-z)*f;pulse=t>.7&&t<1?(1-t)/.3:0;rotate(from+dx*f,y+(a[3]-y)*f);buttons()
 if(t<1)frame=requestAnimationFrame(step)}
 frame=requestAnimationFrame(step)}
function buttons(){$('#minus').disabled=zoom<=1;$('#plus').disabled=zoom>=5}
function change(z){stop();zoom=Math.max(1,Math.min(5,z));buttons();draw()}
$('#minus').onclick=()=>change(zoom/1.4)
$('#plus').onclick=()=>change(zoom*1.4)
$('#home').onclick=()=>{closeCountry();exitStory();lon=-6;lat=24;change(1)};$('#reset').onclick=()=>inStory?focusOn(focusCity):$('#home').click()
$('#spin').onclick=()=>{closeCountry();if(paused){stop();paused=false;spin()}else stop()}
spin();buttons()
setInterval(()=>{if(!inStory&&!paused&&!document.hidden&&!canvas.matches(':hover')&&!$('dialog[open]')&&canvas.getBoundingClientRect().bottom>0)rotate(lon+.085,lat)},80)
const finder=$('#finder'),input=$('#finder input'),results=$('#results'),editor=$('#editor'),year=$('#year'),norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
let db,limit=Infinity,countFrame
function node(tag,text,parent){let el=document.createElement(tag);el.textContent=text;parent.append(el);return el}
function update(countrySave=false){
 closeCountry()
 if(!countrySave)exitStory()
 const entries=(simulating&&!wishlist?examples:(saved??examples)).filter(a=>(a[4]==='wish')===wishlist).sort((a,b)=>b[5].localeCompare(a[5]))
 journalEntries=entries
 visits=entries.filter(a=>a[4]!=='country');visited=new Set(entries.map(a=>countries[a[1]][2]))
 let counts=[new Set(visits.map(a=>[a[0],a[1],a[2].toFixed(2),a[3].toFixed(2)].join())).size,visited.size,new Set(entries.map(a=>countries[a[1]][1])).size]
 $('#stats').replaceChildren()
 let numbers=counts.map((n,i)=>{
 let max=[0,195,7][i],div=node('div','',$('#stats')),strong=node('strong','',div),num=node('em',n,strong)
 num.style.fontStyle='normal'
 if(max)node('span',' / '+max,strong)
 div.append((n===1?['City','Country','Continent']:['Cities','Countries','Continents'])[i])
 let pct=max?Math.min(100,n/max*100):100
 node('small',max?pct.toFixed(1)+'%':wishlist?'Planned':visits.length+(visits.length===1?' visit':' visits'),div)
 div.style.setProperty('--pct',pct+'%');return num})
 cancelAnimationFrame(countFrame)
 let start=performance.now()
 function tick(now){let t=Math.min(1,(now-start)/650);numbers.forEach((el,i)=>el.textContent=Math.round(counts[i]*(1-(1-t)**3)));if(t<1)countFrame=requestAnimationFrame(tick)}
 if(!reduced&&!countrySave)countFrame=requestAnimationFrame(tick)
 $('#preview50').hidden=!saved||simulating
 $('#simulate').hidden=!saved||(!simulating&&!saved.some(a=>a[4]==='country'))
 $('#simulate').textContent=simulating?(previewRequested?'My atlas':'End simulation'):'Clear countries & simulate'
 $('#undoCountries').hidden=!canRestore
 $('#demo').textContent=simulating&&!wishlist?'Sample atlas':saved?'My places · '+entries.length:'Sample atlas · Start fresh'
 $('#been').classList.toggle('active',!wishlist);$('#wish').classList.toggle('active',wishlist)
 $('#journal h2').textContent=wishlist?'My wishlist':'Recent travels'
 let old=year.value;year.replaceChildren(new Option('All years',''))
 for(let y of new Set(journalEntries.map(a=>a[5].slice(0,4)||'Undated')))year.add(new Option(y,y))
 year.value=old;limit=Infinity;cards();draw()
}
function cards(){
 let box=$('#cards'),items=journalEntries.filter(a=>!year.value||(a[5].slice(0,4)||'Undated')===year.value)
 box.replaceChildren();chapters=[]
 for(let a of items.slice(0,limit)){
 let el=node('div','',box);el.className='chapter';chapters.push({el,a})
 let title=node('div','',el);title.className='placeHead'
 const country=a[4]==='country'
 let meta=node('div','',title)
 node('small',String(chapters.length).padStart(2,'0')+'   /   '+(country?countries[a[1]][1]:countries[a[1]][0])+(a[5]?'   ·   '+new Date(a[5]+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):''),meta)
 node('h3',a[0],meta)
 node('button',saved&& !examples.includes(a)?'Edit ↗':'Save place ↗',title).onclick=()=>edit(a)
 let photos=country
 ?Object.entries(gallery).filter(([key])=>key.endsWith(' '+a[1])).flatMap(([key,list])=>list.map(photo=>[...photo,key.slice(0,-3)]))
 :[...(gallery[a[0]+' '+a[1]]||[])]
 if(country){
 const [period,reason]=seasons[a[1]]
 const tip=node('div','',el);tip.className='journalTip'
 node('em',period,tip);node('p',reason,tip)
 }
 if(a[7])photos.unshift([a[7],'','Your photo',a[0]])
 if(photos.length){
 let lead=node('button','',el);lead.className='lead'
 let photo=node('img','',lead),strip=node('div','',el);strip.className='strip'
 let credit=node('div','',el);credit.className='credit'
 photo.loading='lazy';let idx=0
 function show(i){
 idx=i;let [src,url,name,alt,city]=photos[i];photo.src=src;photo.alt=alt
 lead.ariaLabel=photos.length>1?'Next photo of '+a[0]:'Edit '+a[0]
 credit.replaceChildren()
 if(url){let link=node('a',(city?city+' · ':'')+name+' on Unsplash ↗',credit);link.href=url;link.target='_blank';link.rel='noopener'}
 else credit.textContent=name
 Array.from(strip.children).forEach((b,j)=>b.classList.toggle('chosen',i===j))
 }
 if(photos.length>1)photos.forEach(([src,,,alt],i)=>{let b=node('button','',strip),thumb=node('img','',b);thumb.loading="lazy";thumb.src=src;thumb.alt=alt;b.onclick=()=>show(i)})
 lead.onclick=()=>photos.length>1?show((idx+1)%photos.length):edit(a)
 show(0)
 }else{
 let blank=node('button','＋ Add a photograph',el);blank.className='emptyPhoto';blank.onclick=()=>edit(a)
 }
 if(a[6])node('p',a[6],el)
 }
 if(!items.length){
 node('button','＋ Add a place',box).onclick=()=>open(true)
 }
 $('#more').style.display=items.length>limit?'':'none'
 schedule()
}
function exitStory(){
 if(!inStory)return
 stop();inStory=false;document.body.classList.remove("reading");focusCity=null;$('#location').hidden=true
 ;[lon,lat,zoom,paused]=restore;spin();buttons();draw()
}
function focusOn(a){
 closeCountry()
 if(!inStory)restore=[lon,lat,zoom,paused]
 stop();inStory=true;document.body.classList.add("reading");focusCity=a
 const label=$('#location');label.hidden=false;label.textContent=a[4]==='country'?a[0]+'  ·  '+countries[a[1]][1]:a[0]+'  ·  '+Math.abs(a[3]).toFixed(2)+'°'+(a[3]<0?'S':'N')+'  '+Math.abs(a[2]).toFixed(2)+'°'+(a[2]<0?'W':'E')
 let x=lon,y=lat,z=zoom,dx=(a[2]-lon+540)%360-180,start=performance.now()
 function step(now){
 let t=reduced?1:Math.min(1,(now-start)/1250),f=t*t*(3-2*t)
 moving=t<1;zoom=Math.max(1,z+(1.45-z)*f-.42*Math.sin(Math.PI*t))
 rotate(x+dx*f,y+(a[3]-y)*f);buttons()
 if(moving)frame=requestAnimationFrame(step)
 }
 frame=requestAnimationFrame(step)
}
function sync(){
 queued=false
 let line=innerHeight*(innerWidth<=850?.68:.54)
 let active=chapters.filter(({el})=>el.getBoundingClientRect().top<=line).pop()
 if(targetCountry&&Math.abs(scrollY-targetCountry.scroll)<3)return
 if(!active){exitStory();return}
 if(active.a!==focusCity)focusOn(active.a)
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(sync)}}
addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule)
$('#journey').onclick=()=>$('#journal').scrollIntoView()
$('#more').onclick=()=>{limit+=6;cards()}
year.onchange=()=>{limit=Infinity;cards()}
$('#journalNav').onclick=()=>$('#journal').scrollIntoView()
function switchMode(w){wishlist=w;year.value='';update()}
$('#wish').onclick=()=>switchMode(true);$('#been').onclick=()=>switchMode(false)
function open(add){
 mode=add;input.value=''
 $('#finder h2').textContent=add?'Add a place':wishlist?'Wishlist':simulating?'Sample places':saved?'My places':'Sample places'
 $('#finder p').textContent=saved?'Saved in this browser. Select a city to see it on the globe.':add?'Saving your first place replaces the sample view.':'Example visits are separate from your own atlas.'
 $('#finder .add').style.display=add?'none':'flex'
 render();finder.showModal();input.focus()}
function render(){
 let q=norm(input.value.trim()),matches=mode&&q?cities.filter(a=>norm(a[0]).startsWith(q)||norm(countries[a[1]][0]).startsWith(q)).sort((a,b)=>Number(norm(b[0])===q)-Number(norm(a[0])===q)):mode?sample:visits.filter(a=>norm(a[0]+' '+countries[a[1]][0]).includes(q))
 results.replaceChildren()
 if(!mode&&!wishlist&&!simulating)for(let a of (saved||[]).filter(a=>a[4]==='country'&&norm(countries[a[1]][0]).includes(q))){
 let row=node('div','',results),btn=node('button',countries[a[1]][0],row)
 node('small','Country visited',btn);btn.onclick=()=>{finder.close();countryPanel(a[1])}
 }
 if(!matches.length&&!results.children.length)results.textContent=q?'No matches. Try another spelling.':'No places yet.'
 for(let a of matches.slice(0,mode?80:undefined)){
 let row=node('div','',results),btn=node('button',a[0],row)
 node('small',countries[a[1]][0]+(mode?' ＋':a[5]?' · '+a[5]:''),btn)
 btn.onclick=()=>{finder.close();if(mode)edit(a.slice(0,4));else fly(a)}
 if(!mode)node('button',saved&&!examples.includes(a)?'Edit':'View',row).onclick=()=>{finder.close();edit(a)}
 }}
input.oninput=render
$('#close').onclick=()=>finder.close()
document.querySelectorAll('.add').forEach(b=>b.onclick=()=>{finder.close();open(true)})
document.querySelectorAll('.list').forEach(b=>b.onclick=()=>open(false))
$('#demo').onclick=()=>simulating?open(false):saved?open(false):commit([])
const previewRequested=new URLSearchParams(location.search).get('demo')==='50'
let simulating=false,canRestore=false
function resetCountries(restore=false){
 const tx=db.transaction('atlas','readwrite'),store=tx.objectStore('atlas')
 const read=store.get('places')
 let next
 read.onsuccess=()=>{
 const records=read.result??saved??[]
 if(restore){
 const backup=store.get('removedCountries')
 backup.onsuccess=()=>{
 if(!backup.result?.length)return
 next=records.concat(backup.result.filter(a=>!records.some(b=>JSON.stringify(a)===JSON.stringify(b))))
 store.put(next,'places');store.delete('removedCountries');store.delete('simulation')
 }
 }else{
 const removed=records.filter(a=>a[4]==='country')
 if(!removed.length)return
 next=records.filter(a=>a[4]!=='country')
 const backup=store.get('removedCountries')
 backup.onsuccess=()=>store.put([...(backup.result||[]),...removed],'removedCountries')
 store.put(next,'places');store.put(true,'simulation')
 }
 }
 tx.onabort=()=>alert('Could not update the atlas. No entries were changed.')
 tx.oncomplete=()=>{
 if(!next)return
 saved=next;simulating=canRestore=!restore;switchMode(false)
 window.scrollTo({top:0,behavior:'instant'})
 }
}
$('#simulate').onclick=()=>{
 if(simulating&&previewRequested){location.replace('./index.html');return}
 if(simulating)commit(saved);else resetCountries()
}
$('#undoCountries').onclick=()=>resetCountries(true)
let current,photo
const preview=$('form img'),status=$('#status')
function setPhoto(src){photo=src;preview.hidden=$('#clear').hidden=!src;if(src)preview.src=src;else preview.removeAttribute('src')}
function edit(a){
 current=a;$('#editor h2').textContent=a[0];$('#editor p').textContent=countries[a[1]][0]+(!saved?' · Saving starts your personal atlas.':'')
 status.closest('label').hidden=a[4]==='country'
 status.value=a[4]||(wishlist?'wish':'visited');$('#date').value=a[5]||'';$('textarea').value=a[6]||'';$('#photo').value=''
 setPhoto(a[7]||'');$('#delete').hidden=!saved?.includes(a);editor.showModal()
}
$('.cancel').onclick=()=>editor.close()
$('#clear').onclick=()=>{setPhoto('');$('#photo').value=''}
$('#photo').onchange=async e=>{
 let f=e.target.files[0];if(!f)return
 let submit=$('form .gold');submit.disabled=true
 try{let image=await createImageBitmap(f),el=document.createElement('canvas'),ratio=Math.min(1,1440/Math.max(image.width,image.height))
 el.width=image.width*ratio;el.height=image.height*ratio;el.getContext('2d').drawImage(image,0,0,el.width,el.height);image.close()
 if($('#photo').files[0]===f)setPhoto(el.toDataURL('image/jpeg',.83))}
 catch{alert('Choose a readable JPEG or PNG photo.')}finally{submit.disabled=false}}
$('form').onsubmit=e=>{
 e.preventDefault()
 let a=[...current.slice(0,4),current[4]==='country'?'country':status.value,$('#date').value,$('textarea').value,photo]
 commit([a,...(saved||[]).filter(b=>b!==current)],a)}
$('#delete').onclick=()=>{if(confirm('Delete this entry?'))commit(saved.filter(a=>a!==current))}
function commit(next,a){
 if(!db)return alert('Browser storage unavailable. Enable local storage and reload.')
 let tx=db.transaction('atlas','readwrite')
 tx.objectStore('atlas').put(next,'places');tx.objectStore('atlas').delete('simulation')
 tx.onabort=()=>alert('Storage failed. Check available browser space.')
 tx.oncomplete=()=>{
 const countrySave=a?.[4]==='country'&&!editor.open
 if(previewRequested)history.replaceState(null,'',location.pathname)
 simulating=false;saved=next
 if(editor.open)editor.close()
 if(a)wishlist=a[4]==='wish'
 if(!countrySave||!saved.some(entry=>entry[5].startsWith(year.value)))year.value=''
 update(countrySave)
 if(a&&a[4]!=='country')fly(a)
 }
}
let request=indexedDB.open('meridian-journal',1)
request.onupgradeneeded=()=>request.result.createObjectStore('atlas')
request.onerror=()=>{update();alert('Local storage unavailable. Changes cannot be saved.')}
request.onsuccess=()=>{
 db=request.result;let store=db.transaction('atlas').objectStore('atlas'),modeRead=store.get('simulation'),backupRead=store.count('removedCountries'),read=store.get('places')
 read.onsuccess=()=>{simulating=!!modeRead.result;canRestore=!!backupRead.result;saved=read.result??JSON.parse(localStorage.getItem('meridian')||'null')?.map(a=>[...a,'visited','','','']);if(saved&&previewRequested)simulating=true;update()}}
function download(blob,name){let link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)}
$('#backup').onclick=()=>download(new Blob([JSON.stringify(saved??examples)],{type:'application/json'}),'Meridian.json')
$('#load').onclick=()=>$('#json').click()
$('#json').onchange=async e=>{
 let f=e.target.files[0];if(!f)return;e.target.value=''
 try{let data=JSON.parse(await f.text())
 if(!Array.isArray(data)||!data.every(a=>Array.isArray(a)&&a.length===8&&[0,1,4,5,6,7].every(i=>typeof a[i]==='string')&&Object.hasOwn(countries,a[1])&&Number.isFinite(a[2])&&Math.abs(a[2])<=180&&Number.isFinite(a[3])&&Math.abs(a[3])<=90&&['wish','visited','country'].includes(a[4])&&(!a[5]||/^\d{4}-\d\d-\d\d$/.test(a[5]))&&(!a[7]||['assets/338515.jpg','assets/1796730.jpg','assets/460672.jpg'].includes(a[7])||a[7].startsWith('data:image/jpeg;base64,'))))throw Error()
 if(!saved?.length||confirm('Replace your current atlas with '+data.length+' entries?'))commit(data)
 }catch{alert('Choose a valid Meridian JSON backup.')}}
$('#share').onclick=()=>{
 let el=document.createElement('canvas');el.width=el.height=1400;let pen=el.getContext('2d')
 pen.fillStyle='#070f19';pen.fillRect(0,0,1400,1400);pen.drawImage(canvas,110,100,1180,1180)
 pen.textAlign='center';pen.fillStyle='#e7c58b';pen.font='64px B';pen.fillText('Meridian',700,94)
 pen.font='32px D';pen.fillText((wishlist?'Wishlist':'Visited')+'   /   '+new Set(visits.map(a=>[a[0],a[1],a[2].toFixed(2),a[3].toFixed(2)].join())).size+' cities   ·   '+visited.size+' countries',700,1340)
 el.toBlob(blob=>download(blob,'Meridian.png'))}
const nation=$('#nation'),directory=$('#directory'),search=$('#directory input')
for(let d of [directory]){
 d.querySelector('.dismiss').onclick=()=>d.close()
 d.onpointerdown=e=>{if(e.target===d){let r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
}
function listCountries(){
 const box=$('#countryRows'),q=norm(search.value.trim())
 box.replaceChildren()
 for(let k of Object.keys(countries).sort((a,b)=>countries[a][0].localeCompare(countries[b][0]))){
 let name=countries[k][0]
 if(!norm(name+' '+k).includes(q))continue
 let b=node('button',facts[k].flag+'  '+name,box)
 node('small',saved?.some(a=>a[1]===k&&a[4]!=='wish')?'Visited ✓':'↗',b)
 b.onclick=()=>{directory.close();countryPanel(k)}
 }
 if(!box.children.length)box.textContent='No matching country.'
}
$('#browse').onclick=()=>{search.value='';listCountries();directory.showModal();search.focus()}
search.oninput=listCountries
const leader=$('#leader')
function positionLeader(){
 if(!targetCountry)return
 let {point}=targetCountry,[u,v]=projection(point)
 const r=canvas.getBoundingClientRect()
 const x=r.left+u*r.width/800,y=r.top+v*r.height/800
 const w=nation.offsetWidth,pad=10
 const cx=r.left+r.width/2,cy=r.top+r.height/2,radius=r.width*.48+8
 const visible=geoDistance([lon,lat],point)<=Math.PI/2&&Math.hypot(u-400,v-400)<=351&&y>=0&&y<=innerHeight
 leader.style.display=visible?'block':'none'
 nation.style.visibility=visible?'visible':'hidden'
 if(!visible)return
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi))
 const left=cx-radius-w>=pad,right=cx+radius+w<=innerWidth-pad
 let dx,dy,sx,sy
 if(left||right){
 nation.style.maxHeight=''
 const h=nation.offsetHeight,before=left&&(!right||x<=cx)
 dy=clamp(y-h/2,pad,innerHeight-h-pad)
 const distance=cy-clamp(cy,dy,dy+h)
 const edge=Math.sqrt(Math.max(0,radius*radius-distance*distance))
 sx=cx+(before?-edge:edge)
 dx=before?sx-w:sx;sy=clamp(y,dy+12,dy+h-12)
 }else{
 const above=cy>=innerHeight/2
 const space=(above?cy:innerHeight-cy)-radius-pad
 nation.style.maxHeight=Math.max(60,space)+'px'
 dx=clamp(x-w/2,pad,innerWidth-w-pad)
 sy=cy+(above?-radius:radius)
 dy=above?sy-nation.offsetHeight:sy
 sx=clamp(x,dx+12,dx+w-12)
 }
 nation.style.left=dx+'px';nation.style.top=dy+'px'
 leader.querySelector('path').setAttribute('d','M'+sx+' '+sy+' L'+x+' '+y)
 for(let dot of leader.querySelectorAll('circle')){dot.setAttribute('cx',x);dot.setAttribute('cy',y)}
}
function closeCountry(){
 if(!targetCountry)return
 targetCountry=null;nation.hidden=true;leader.setAttribute('hidden','')
 draw()
}
$('.returnAtlas').onclick=closeCountry
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('dialog[open]'))closeCountry()})
addEventListener('scroll',positionLeader,{passive:true})
addEventListener('resize',positionLeader)
new ResizeObserver(positionLeader).observe(nation)
function countryPanel(k,pin,point){

 stop()
 const box=$('#profile'),name=countries[k][0],info=facts[k],rows=(simulating?[]:(saved||[])).filter(a=>a[1]===k&&a[4]!=='wish'),record=rows.find(a=>a[4]==='country')
 const [period,reason]=seasons[k],center=[info.center[1]||0,info.center[0]||0]
 targetCountry={code:k,point:point||center,scroll:scrollY}
 box.replaceChildren()
 if(rows.length)node('small','Visited ✓',box)
 node('h2',name,box)
 node('em',period,box)
 node('p',reason,box)
 if(!rows.length){
 let btn=node('button','＋ Mark as visited',box);btn.className='gold'
 btn.onclick=()=>{
 const entry=[name,k,...center,'country','','','']
 commit([...(saved||[]),entry],entry)
 }
 if(!saved)node('small','Replaces sample data.',box).className='notice'
 }
 if(record)node('button',rows.length>1?'Remove country entry (keep city visits)':'Remove from visited',box).onclick=()=>commit(saved.filter(a=>a!==record))
 if(pin&&saved)node('button','Edit '+pin[0],box).onclick=()=>edit(pin)
 nation.hidden=false;leader.removeAttribute('hidden')
 if(!point){lon=center[0];lat=center[1];zoom=1;buttons()}
 if(!point){
 const bounds=canvas.getBoundingClientRect()
 if(bounds.bottom<0||bounds.top>innerHeight)canvas.scrollIntoView({block:'center',behavior:'instant'})
 }
 draw()
}
