function show(title,sub,body){
 $('#detail').innerHTML='<h2>'+title+'</h2><p>'+sub+'</p>'+body
 tip.hidden=true;modal.showModal();modal.scrollTop=0
}
const facts=a=>a.map(([k,v])=>'<div class="flex">'+k+'<strong>'+v+'</strong></div>').join('')
function ship(s){
 show(s.name,'Simulasi · '+route(s),facts([['Status',statuses[s.state]],['Estimasi keterlambatan',fmt(s.late)+' jam'],['Kecepatan / rencana',fmt(s.v)+' / '+fmt(s.plan)+' knot'],['Deviasi lintasan',fmt(s.offset)+' mil laut'],['Muatan',fmt(s.cargo)+' ton'],['Isolation Forest',s.alert?'Anomali':'Dalam pola']])+'<p>Prediksi XGBoost untuk skenario 120 mil laut terakhir. Posisi animasi hanya ilustrasi. Deviasi dan kecepatan berasal dari skenario sintetis.</p>')
}
function port(p){
 const a=p.days.slice(-days)
 show(p.name,'PortWatch · '+(32-days)+'–31 Desember 2025',facts([['Kunjungan kapal',fmt(p.calls)],['Rata-rata per hari',fmt(+(p.calls/days).toFixed(1))],['Puncak harian',Math.max(...a)+' kunjungan'],['DBSCAN · bulan penuh',group(p)]])+'<h3>Kunjungan harian</h3><div class="bars">'+a.map((v,i)=>'<div title="'+(32-days+i)+' Des · '+v+'" style="height:'+100*v/(Math.max(...a)||1)+'%"></div>').join('')+'</div><div class="flex"><span>'+(32-days)+' Des</span><span>31 Des</span></div><p>Warna kepadatan menunjukkan jumlah kunjungan relatif terhadap pelabuhan tersibuk dalam sampel. Angka ini tidak mengukur antrean atau kapasitas dermaga.</p>')
}
function corridor(s){
 show('Koridor perdagangan','Simulasi dua arah · '+route(s),facts([['Muatan total',fmt(s.load)+' ton'],...[s,S[s.id+24],S[s.id+48]].map(x=>[x.name+' · dari '+P[x.a].name,fmt(x.cargo)+' t'])])+'<p>Ketebalan jalur menunjukkan muatan skenario. Tidak ada data transaksi perdagangan aktual dalam jaringan ini.</p>')
}
const group=p=>p.group<0?'Di luar klaster':'Klaster '+(p.group+1)
$('#info').onclick=()=>show('Sumber & metode','NUSAPORT · Indonesia',`
<h3>Data historis</h3><p><a href="https://data.humdata.org/dataset/2c0f31be-3561-41c8-acce-b868ef40c868" target="_blank" rel="noopener">IMF PortWatch melalui HDX ↗</a> · Kunjungan berbasis AIS untuk 20 pelabuhan pilihan, 1–31 Desember 2025. Kartu menghitung kunjungan, bukan kapal unik. Grafik aktif menghitung pelabuhan dengan kunjungan per hari. Tanggal hanya mengubah ringkasan dan kepadatan.</p>
<h3>Peta</h3><p>Garis pantai <a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener">Natural Earth ↗</a> via world-atlas 10m. Koordinat pelabuhan perkiraan. Bukan untuk navigasi. Geser peta dan pilih simbol untuk melihat detail.</p>
<h3>Simulasi</h3><p>Nama, pergerakan, jalur, dan muatan kapal bersifat sintetis. Tidak ada koneksi AIS langsung. XGBoost memprediksi jam terlambat dari kecepatan, rencana, deviasi dan rata-rata kunjungan tujuan bulan Desember. Model dilatih pada 5.000 skenario dan diuji pada 1.000 skenario sintetis. Isolation Forest memakai deviasi dan selisih kecepatan. Anomali ditampilkan lebih dahulu daripada risiko terlambat ≥ 2 jam.</p>
<h3>DBSCAN</h3><p>Rata-rata dan simpangan baku kunjungan harian selama Desember ditransformasi log(1+x), lalu dikelompokkan dengan ε 0,32 dan minimum 3 sampel. Titik di luar klaster tidak otomatis menunjukkan gangguan.</p>`)
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left||e.target===modal&&e.clientX>modal.getBoundingClientRect().right)modal.close()}
const panel=$('#results')
function render(){
 let analysis=tab==='analisis',isPort=mode===1,network=mode===2
 let title=['Armada kapal','Aktivitas pelabuhan','Perdagangan antarpulau'][mode]
 let sub=['Simulasi · Pilih kapal untuk melihat prediksi keterlambatan dan deviasi rute.','PortWatch · '+days+' hari terakhir Desember 2025 · Urutan berdasarkan kunjungan.','Simulasi · Muatan gabungan kedua arah per koridor.'][mode]
 panel.innerHTML=(analysis?`<h2>Analisis model</h2><p>Hasil simulasi sintetis untuk 72 kapal. Belum diuji pada perjalanan aktual.</p>${facts([['XGBoost · galat absolut rata-rata',fmt(DB.mae)+' jam'],['Estimasi terlambat ≥ 2 jam',S.filter(s=>s.late>=2).length+' kapal'],['Isolation Forest · anomali',S.filter(s=>s.alert).length+' kapal'],['DBSCAN · di luar klaster historis',P.filter(p=>p.group<0).length+' pelabuhan']])}<h3>Jaringan perdagangan</h3><p>Pilih titik emas pada peta untuk membuka rincian arus muatan.</p><br>`:'')+`<div class="flex"><div><h2>${title}</h2><p>${sub}</p></div><div class="flex" style="margin:0"><input aria-label="Cari" type="search" placeholder="${isPort?'Cari pelabuhan…':network?'Cari rute…':'Cari kapal atau rute…'}">${mode?'':'<select id="filter" aria-label="Filter status"><option value="-1">Semua status</option>'+statuses.map((t,i)=>'<option value="'+i+'">'+t+'</option>').join('')+'</select>'}</div></div><div id="list"></div><button id="more"></button>`
 let limit=6
 function list(){
 let search=$('input').value.toLowerCase().trim(),filter=+($('#filter')?.value??-1)
 let a=(isPort?[...P].sort((a,b)=>b.calls-a.calls):network?[...routes].sort((a,b)=>b.load-a.load):S).filter(s=>(isPort?s.name:network?route(s):s.name+' '+route(s)).toLowerCase().includes(search)&&(filter<0||s.state===filter))
 $('#list').innerHTML=a.slice(0,limit).map(s=>'<button class="row">'+(isPort?`<strong>${s.name}</strong><span>${fmt(s.calls)} kunjungan</span><span>${fmt(+(s.calls/days).toFixed(1))}/hari</span><b style="--c:#aeabff">${group(s)}</b>`:network?`<strong>${P[s.a].name}</strong><span>↔ ${P[s.b].name}</span><span>3 kapal</span><b style="--c:#ffc857">${fmt(s.load)} ton</b>`:`<strong>${s.name}</strong><span>${route(s)}</span><span>+${fmt(s.late)} jam</span><b style="--c:${colors[s.state]}">${statuses[s.state]}</b>`)+icon('next')+'</button>').join('')||'<p>Tidak ada hasil yang cocok.</p>'
 all('.row').forEach((e,i)=>e.onclick=()=>(isPort?port:network?corridor:ship)(a[i]))
 $('#more').style.display=a.length>6?'flex':'none';$('#more').textContent=limit===6?'Lihat semua ('+a.length+')':'Tampilkan lebih sedikit'
 }
 $('input').oninput=list;if($('#filter'))$('#filter').onchange=list;$('#more').onclick=()=>{limit=limit===6?100:6;list()};list()
}
function navigate(scroll){
 tab=location.hash.slice(1)||'peta'
 all('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+tab))
 layer(tab==='pelabuhan'?1:tab==='analisis'?2:0);render()
 if(scroll&&tab!=='peta')panel.scrollIntoView({behavior:'smooth'})
 else if(scroll)window.scrollTo({top:0,behavior:'smooth'})
}
all('nav a,.logo').forEach(a=>a.onclick=e=>{e.preventDefault();history.pushState(null,'',a.hash);navigate(true)})
onpopstate=()=>navigate(true)
all('#layers button').forEach((b,i)=>b.onclick=()=>{history.replaceState(null,'','#peta');tab='peta';all('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#peta'));layer(i);render()})
$('#period').onchange=()=>{metrics();layer(mode);render()}
metrics();resize();play();navigate(false);requestAnimationFrame(tick)
new ResizeObserver(resize).observe(map);document.fonts.ready.then(paint)

