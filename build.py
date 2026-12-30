"""python build.py ports.csv. Input: IMF PortWatch Indonesia daily activity via HDX."""
import csv,sys,json,math
from pathlib import Path
import numpy as np
from sklearn.cluster import DBSCAN
from sklearn.ensemble import IsolationForest
from xgboost import XGBRegressor
places={'Tanjung Priok':[106.88,-6.09],'Surabaya':[112.73,-7.19],'Makassar':[119.4,-5.12],'Balikpapan':[116.81,-1.28],'Belawan':[98.7,3.8],'Pontianak':[109.29,-.02],'Semarang':[110.42,-6.94],'Bitung':[125.19,1.44],'Ambon, Molucas':[128.17,-3.69],'Tg. Sorong':[131.23,-.88],'Jayapura':[140.72,-2.54],'Banjarmasin':[114.49,-3.52],'Kupang':[123.53,-10.13],'Benoa':[115.22,-8.75],'Dumai':[101.45,1.7],'Teluk Bayur':[100.37,-1.0],'Ternate':[127.38,.79],'Sibolga':[98.76,1.73],'Cilacap':[109,-7.75],'Tanjunguban':[104.22,1.06]}
data={p:{} for p in places}
for r in csv.DictReader(open(sys.argv[1],encoding='utf-8-sig')):
 if r['portname'] in places and r['date'].startswith('2025-12'):
  data[r['portname']][r['date'][:10]]=[int(r[k]) for k in ['portcalls','portcalls_container','portcalls_tanker','import','export']]
assert all(len(v)==31 for v in data.values())
ports=[]
for p,xy in places.items():
 vals=[v for k,v in sorted(data[p].items())]
 ports.append(dict(name={'Ambon, Molucas':'Ambon','Tg. Sorong':'Sorong'}.get(p,p),xy=xy,days=[r[0] for r in vals],total=np.sum(vals,axis=0).tolist()))
# DBSCAN groups ports by log mean and log variability of daily calls.
feat=np.log1p([[np.mean(p['days']),np.std(p['days'])] for p in ports])
labels=DBSCAN(eps=.32,min_samples=3).fit_predict(feat)
for p,l in zip(ports,labels):p['group']=int(l)
# Synthetic scenarios: speed in knots, cross-track distance in NM, destination calls/day, planned speed.
rng=np.random.default_rng(29)
def scenarios(n):
 plan=rng.uniform(11,18,n)
 return np.c_[np.maximum(4,plan+rng.normal(-.6,1.7,n)),rng.exponential(2,n),rng.uniform(0,45,n),plan]
def delay(x):
 v,d,b,s=x.T
 return np.maximum(0,120/v-120/s+d/v+b*.05+rng.normal(0,.55,len(v)))
x=scenarios(5000)
reg=XGBRegressor(n_estimators=90,max_depth=4,learning_rate=.1,n_jobs=2,random_state=29).fit(x,delay(x))
iso=IsolationForest(contamination=.025,random_state=29).fit(np.c_[x[:,1],x[:,0]-x[:,3]])
test=scenarios(1000)
mae=float(np.abs(reg.predict(test)-delay(test)).mean())
# Waypoints approximate illustrative sea lanes, not navigational data.
routes=[
[0,1,[108,-5.7],[110,-5.95],[112.5,-6.7]],
[1,2,[112.8,-6.7],[115,-6.1],[117,-5.7]],
[0,5,[106.8,-4],[107.6,-2],[108.6,-1]],
[0,2,[108,-4.6],[111,-4],[114,-4.7],[116,-4.9]],
[2,3,[118.6,-4],[117.8,-2]],
[3,7,[119,-.6],[119.4,1.6],[122,2.5],[125,2]],
[2,8,[119.2,-5.9],[121,-6.2],[124,-6.1],[126,-5]],
[8,9,[127.7,-3.8],[127.8,-2.7],[129.5,-2.45],[131,-1.7]],
[7,16,[125.6,1],[126.5,.6]],
[16,9,[128,-.9],[129.6,-1.4],[130.8,-1.2]],
[9,10,[131.4,-.25],[133,.1],[136,-.4],[139,-1.6]],
[4,14,[99.8,4],[101,2.3]],
[14,19,[102.4,2],[103.55,1.14]],
[19,0,[105,.45],[106,-1.6],[107,-3.5]],
[6,11,[110.6,-5.9],[113,-5]],
[1,11,[112.7,-6.5],[114,-5.2]],
[2,12,[119,-6.2],[121,-7.5],[123.4,-7.65],[123.8,-8.65]],
[13,12,[116,-9.3],[119,-9.25],[120.8,-10.4],[122,-10.55]],
[18,13,[110,-8.8],[113,-9]],
[15,17,[99.4,-.6],[98.8,.8]],
[15,18,[100,-2],[101.7,-4.2],[104,-6.7],[106,-7.6]],
[5,19,[108.5,.4],[106,1.6]],
[6,0,[109,-6.45],[108,-6.2]],
[8,12,[128,-5],[126,-7],[125,-8.1],[123.8,-9.4]]]
ships=[]
for i,row in enumerate(scenarios(len(routes)*3)):
 a,b,*way=routes[i%len(routes)]
 if i//len(routes)==1:a,b,way=b,a,way[::-1]
 row[2]=np.mean(ports[b]['days'])
 if i in [3,10,18,29,40]:row[1]+=18
 v,d,c,s=row
 ships.append(dict(a=a,b=b,way=way,v=round(v,1),offset=round(d,1),plan=round(s,1),late=round(float(reg.predict(row[None])[0]),1),alert=bool(iso.predict([[d,v-s]])[0]<0),cargo=int(rng.integers(8,290))*100))
Path('data.js').write_text('const DB='+json.dumps(dict(ports=ports,ships=ships,mae=round(mae,2),**{k:[sum(data[p][day][i] for p in places) for day in sorted(data['Surabaya'])] for i,k in enumerate(['container','tanker'],1)}),separators=(',',':')))
print(labels,mae,sum(x['alert'] for x in ships),[(p['name'],p['total'][0]) for p in ports])


