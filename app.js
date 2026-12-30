const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const paths={
db:'M3 5a9 3 0 1 0 18 0 9 3 0 1 0-18 0v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0',
calendar:'M4 5h16v16H4ZM4 10h16M8 3v4m8-4v4',
ship:'M2 12l10-4 10 4-3 6-7 2-7-2ZM6 10V5h12v5M12 5V2m0 6v10M2 21q3-2 5 0t5 0 5 0 5 0',
heat:'M4 12a8 8 0 1 1 8 8M8 12a4 4 0 1 1 4 4M3 21l9-9',
net:'M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M16 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M10 8l-4 7m8-7 4 7M8 18h8',
full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',target:'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 1v6m0 10v6M1 12h6m10 0h6',
box:'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10M8 4l9 5',
oil:'M12 2C8 8 5 11 5 15a7 7 0 0 0 14 0c0-4-3-7-7-13ZM9 15q0 3 3 3',
anchor:'M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 8v14M7 11h10M3 15q0 5 9 7 9-2 9-7M2 17l1-3 3 2m12 0 3-2 1 3',next:'M9 5l7 7-7 7',pause:'M8 5v14m8-14v14',play:'M6 4l13 8-13 8Z'}
const icon=k=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
function icons(){all('[data-icon]:not([data-ready])').forEach(e=>{e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon));e.dataset.ready='1'})}
const P=DB.ports,S=DB.ships,fmt=n=>n.toLocaleString('id-ID'),sum=a=>a.reduce((u,v)=>u+v,0)
const colors=['#39e7ff','#ffb54d','#ff617c','#a694ff'],statuses=['Sesuai jadwal','Risiko terlambat','Anomali']
const name=i=>'KM '+['Cakrawala','Samudra','Nusantara','Bahari','Meridian','Bintang','Kencana','Sagara','Garuda','Kartika','Mentari','Arunika'][i%12]+' '+String(Math.floor(i/12)+1).padStart(2,'0')
const route=s=>P[s.a].name+' → '+P[s.b].name
S.forEach((s,i)=>{s.id=i;s.name=name(i);s.state=s.alert?2:s.late>=2?1:0;s.line=[P[s.a].xy,...s.way,P[s.b].xy];s.dist=s.line.slice(1).map(([a,b],j)=>Math.hypot(a-s.line[j][0],b-s.line[j][1]));s.len=sum(s.dist)})
const routes=S.slice(0,24).map((s,i)=>({...s,load:sum([s,S[i+24],S[i+48]].map(x=>x.cargo))}))
const map=$('#mapbox'),sea=$('#sea'),base=$('#base'),ctx=sea.getContext('2d'),bg=base.getContext('2d'),modal=$('dialog')
let mode=0,W,H,z=1,dx=0,dy=0,scale,ox,oy,clock=0,rate=1,playing=!matchMedia('(prefers-reduced-motion:reduce)').matches,targets=[],tab,days=31
const xy=([lon,lat])=>[ox+(lon-118)*scale,oy+(-2-lat)*scale]
function metrics(){
 days=+$('#period').value
 P.forEach(p=>{p.calls=sum(p.days.slice(-days))})
 const daily=P[0].days.slice(-days).map((_,i)=>P.map(p=>p.days.at(i-days)))
 const sets=[daily.map(sum),daily.map(a=>a.filter(Boolean).length),...['container','tanker'].map((k,i)=>DB[k].slice(-days))]
 $('#metrics').innerHTML=sets.map((a,i)=>{
 let c=[colors[0],'#46e6b3',colors[3],colors[1]][i],lo=Math.min(...a),hi=Math.max(...a)
 let pts=a.map((v,j)=>[j*120/(a.length-1),38-32*(v-lo)/(hi-lo||1)].join(',')).join(' ')
 return `<div class="metric" style="--c:${c}"><div data-icon="${['ship','anchor','box','oil'][i]}">${['Kunjungan Kapal','Pelabuhan Aktif','Kapal Kontainer','Kapal Tanker'][i]}</div><strong>${fmt(i===1?P.filter(p=>p.calls).length:sum(a))}<small>${i===1?'lokasi':'kali'}</small></strong><svg class="spark" viewBox="0 0 120 54" preserveAspectRatio="none" aria-label="Tren harian"><defs><linearGradient id="g${i}" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".32"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><polygon points="0,54 ${pts} 120,54" fill="url(#g${i})"/><polyline points="${pts}" stroke="${c}" stroke-width="1.8" stroke-linejoin="round" fill="none"/></svg></div>`
 }).join('');icons()
}
function resize(){
 W=map.clientWidth;H=map.clientHeight
 const r=Math.min(devicePixelRatio,2)
 for(let c of [base,sea]){c.width=W*r;c.height=H*r;c.getContext('2d').scale(r,r)}
 paint()
}
function paint(){
 scale=Math.min(Math.max(W/52,W<650?Math.min(12,W/28):0),H/17)*z
 dx=Math.min(24*scale,Math.max(-24*scale,dx));dy=Math.min(10*scale,Math.max(-10*scale,dy))
 ox=W/2+dx+(W<650?scale*1.7:0);oy=H*.49+dy
 const g=bg.createRadialGradient(W*.46,H*.49,0,W*.48,H*.5,W*.68)
 g.addColorStop(0,'#0a2942');g.addColorStop(1,'#030e20')
 bg.fillStyle=g;bg.fillRect(0,0,W,H)
 bg.save();bg.translate(ox,oy);bg.scale(scale/100,scale/100)
 bg.lineJoin='round'
 for(const [size,col] of [[22,'#0e344751'],[10,'#13506955'],[5,'#21748b50'],[1,'#438697bd']]){bg.lineWidth=size*100/scale;bg.strokeStyle=col;bg.stroke(LAND)}
 bg.fillStyle='#163549';bg.fill(LAND)
 bg.clip(LAND)
 bg.lineWidth=5*100/scale;bg.strokeStyle='#29576a70';bg.stroke(LAND)
 bg.restore()
 bg.beginPath()
 for(let x=ox% (scale*3);x<W;x+=scale*3){bg.moveTo(x,0);bg.lineTo(x,H)}
 for(let y=oy% (scale*3);y<H;y+=scale*3){bg.moveTo(0,y);bg.lineTo(W,y)}
 bg.strokeStyle='#789cb115';bg.lineWidth=1;bg.stroke()
 bg.textAlign='center';bg.fillStyle='#85a8bfaa';bg.font='600 '+(W<650?9:11)+'px M'
 for(const [x,y,n] of [[101,.3,'SUMATERA'],[110,-7.59,'JAWA'],[114.1,.75,'KALIMANTAN'],[121.5,-2.1,'SULAWESI'],[137.7,-4.35,'PAPUA'],[111,4.2,'MALAYSIA'],[125,5,'FILIPINA'],[130,-8,'Laut Arafura'],[101,-7,'Samudra Hindia'],[134,3.5,'Samudra Pasifik']]){
 bg.fillText(n===n.toUpperCase()?n.split('').join(' '):n,...xy([x,y]))}
 if(mode===1)for(let p of P){
 const [x,y]=xy(p.xy),r=18+Math.sqrt(p.calls/Math.max(...P.map(t=>t.calls)))*62
 let glow=bg.createRadialGradient(x,y,0,x,y,r)
 glow.addColorStop(0,r>62?'#ff7554ef':r>42?'#ffcc50de':'#2dffeebe');glow.addColorStop(1,'#009eff00');bg.fillStyle=glow;bg.fillRect(x-r,y-r,r*2,r*2)}
 else for(let s of routes){
 bg.beginPath();s.line.forEach(p=>bg.lineTo(...xy(p)))
 bg.setLineDash(mode===2?[]:[4,4]);bg.strokeStyle=mode===2?'#31e2f69c':'#3cd4f578';bg.lineWidth=mode===2?s.load/12000:1.25;bg.stroke()}
 bg.setLineDash([])
 draw()
}
function dot(x,y,r,c){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
function draw(){
 ctx.clearRect(0,0,W,H);targets=[]
 if(mode===0)for(let s of S){
 let j=0,d=((s.id*.618+.13+clock*s.v/220/s.len)%1)*s.len
 while(j<s.dist.length-1&&d>s.dist[j])d-=s.dist[j++]
 let [a,b]=xy(s.line[j]),[u,v]=xy(s.line[j+1]),x=a+(u-a)*d/s.dist[j],y=b+(v-b)*d/s.dist[j]
 if(x<-15||y<-15||x>W+15||y>H+15)continue
 let c=colors[s.state]
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(v-b,u-a));ctx.fillStyle=c;ctx.shadowColor=c;ctx.shadowBlur=9
 ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-6,5);ctx.lineTo(-3,0);ctx.lineTo(-6,-5);ctx.closePath();ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#04182a';ctx.lineWidth=.9;ctx.stroke();ctx.restore()
 targets.push({x,y,title:s.name+' · '+statuses[s.state]+'\n'+route(s),open:()=>ship(s)})
 }
 if(mode===2)for(let s of routes){let [x,y]=xy(s.way[Math.floor(s.way.length/2)]);dot(x,y,4,'#ffc857');targets.push({x,y,title:route(s)+'\n'+fmt(s.load)+' ton',open:()=>corridor(s)})}
 P.forEach((p,i)=>{
 let [x,y]=xy(p.xy)
 dot(x,y,8,'#aaadff37');dot(x,y,4.5,'#c4bbff');dot(x,y,2.5,'#463a92')
 if(x>32&&x<W-34&&(z>1.6||[0,1,2,3,4,7,9,10,12,15].includes(i)||mode===1&&W>950)){
 ctx.font='800 '+(W<650?10:12)+'px M';ctx.textAlign='center';ctx.fillStyle='#ecf5ff';ctx.strokeStyle='#051421';ctx.lineWidth=3
 let ty=y+([1,2,9,12,15].includes(i)?20:-12)
 ctx.strokeText(p.name,x,ty);ctx.fillText(p.name,x,ty)}
 targets.push({x,y,title:p.name+' · '+fmt(p.calls)+' kunjungan',open:()=>port(p)})
 })
}
let prev=0
function tick(t){if(t-prev>32){if(playing&&!mode&&!document.hidden&&!modal.open){clock+=Math.min(.1,(t-prev)/1000)*rate;draw()}prev=t}requestAnimationFrame(tick)}
function layer(n){
 mode=n;all('#layers button').forEach((b,i)=>{b.classList.toggle('on',i===mode);b.setAttribute('aria-pressed',i===mode)})
 $('#badge').textContent=['Simulasi · 72 kapal','Historis · '+days+' hari','Simulasi · 24 koridor'][mode]
 $('#legend').innerHTML=[[[...statuses,'Pelabuhan'],colors],[['Rendah','Sedang','Tinggi'],['#2dffee','#ffcc50','#ff7554']],[['Arus muatan','Detail rute','Pelabuhan'],[colors[0],colors[1],colors[3]]]][mode].reduce((a,c,i,arr)=>i?a:c.map((t,j)=>'<span><i style="--c:'+arr[1][j]+'"></i>'+t+'</span>').join(''),'')
 $('#player').style.display=mode?'none':'flex';paint()
}
function zoom(v){let next=Math.max(.65,Math.min(6,z*v));dx*=next/z;dy*=next/z;z=next;paint()}
$('#plus').onclick=()=>zoom(1.4);$('#minus').onclick=()=>zoom(1/1.4)
$('#reset').onclick=()=>{dx=dy=0;z=1;paint()}
$('#full').onclick=()=>{let big=map.classList.toggle('big');document.body.style.overflow=big?'hidden':'';$('#full').title=big?'Tutup layar penuh':'Perbesar peta';resize()}
onkeydown=e=>{if(e.key==='Escape'&&!modal.open&&map.classList.contains('big'))$('#full').click()}
function play(){let b=$('#play');b.innerHTML=icon(playing?'pause':'play');b.title=playing?'Jeda animasi':'Putar animasi'}
$('#play').onclick=()=>{playing=!playing;play()};$('#speed').onclick=e=>{rate=rate===4?1:rate*2;e.currentTarget.textContent=rate+'×'}
let drag=null
const tip=$('#tip')
function nearest(e){let d=18,hit;for(let p of targets){let r=Math.hypot(p.x-e.offsetX,p.y-e.offsetY);if(r<d){d=r;hit=p}}return hit}
sea.onpointerdown=e=>{sea.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,dx,dy];tip.hidden=true}
sea.onpointermove=e=>{
 if(drag){
 const x=e.clientX-drag[0],y=e.clientY-drag[1]
 sea.style.transform=base.style.transform='translate('+x+'px,'+y+'px)';return
 }
 let p=nearest(e);sea.style.cursor=p?'pointer':'grab';tip.hidden=!p
 if(p){tip.textContent=p.title;tip.style.left=Math.max(0,Math.min(W-tip.offsetWidth-4,p.x+10))+'px';tip.style.top=Math.max(0,p.y-tip.offsetHeight-6)+'px'}}
sea.onpointerup=e=>{sea.style.transform=base.style.transform=''
 if(!drag)return
 if(Math.hypot(drag[0]-e.clientX,drag[1]-e.clientY)<5)nearest(e)?.open()
 else{dx=drag[2]+e.clientX-drag[0];dy=drag[3]+e.clientY-drag[1];paint()}
 drag=null}
sea.onpointercancel=()=>{drag=null;sea.style.transform=base.style.transform=''};sea.onpointerleave=()=>tip.hidden=true
sea.ondblclick=()=>zoom(1.4)

