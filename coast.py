import json,sys
from pathlib import Path
t=json.load(open(sys.argv[1]))
sx,sy=t['transform']['scale']
tx,ty=t['transform']['translate']
def arc(i):
 x=y=0
 a=[]
 for dx,dy in t['arcs'][i if i>=0 else ~i]:
  x+=dx;y+=dy
  a.append((round((tx+x*sx-118)*100),round((-2-ty-y*sy)*100)))
 return a if i>=0 else a[::-1]
paths=[]
for poly in t['objects']['land']['geometries'][0]['arcs']:
 p=[xy for i in poly[0] for xy in arc(i)]
 if not any(abs(x)<4800 and abs(y)<3200 for x,y in p):continue
 pts=[]
 for x,y in p:
  q=(min(5200,max(-5200,x)),min(3600,max(-3600,y)))
  if len(pts)>1 and (abs(q[0])==5200 and q[0]==pts[-1][0]==pts[-2][0] or abs(q[1])==3600 and q[1]==pts[-1][1]==pts[-2][1]):pts.pop()
  if not pts or q!=pts[-1]:pts.append(q)
 if len(pts)>2:paths.append('M'+' '.join('%d,%d'%q for q in pts)+'Z')
Path('land.js').write_text('const LAND=new Path2D("'+''.join(paths)+'")')
