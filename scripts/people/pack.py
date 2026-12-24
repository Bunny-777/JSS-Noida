import sys,os,json
from PIL import Image
S=sys.argv[1]; O=sys.argv[2]; os.makedirs(O,exist_ok=True); N='m0 m1 m2 m3 m4 sir guard f0 f1 f2 f3 maam sm sf'.split(); J={}
import concurrent.futures as cf
def one(n):
    m=Image.open(f'{S}/{n}.png').convert('RGBA'); m.save(f'{O}/{n}.webp',quality=82,alpha_quality=70,method=4,exact=True); b=b''.join((q:=open(f'{S}/{n}_{i}.bin','rb').read())+bytes(-len(q)%4) for i in range(3)); open(f'{O}/{n}.bin','wb').write(b); d=json.load(open(f'{S}/{n}.json')); return n,d,len(b),os.path.getsize(f'{O}/{n}.webp')
with cf.ThreadPoolExecutor(4) as e: R=list(e.map(one,[n for n in N if os.path.exists(f'{S}/{n}.png')]))
for n,d,a,b in R: J[n]=dict(joints=d['joints'],height=d['height']); print(n,a//1024,b//1024,'KB',d['height'])
json.dump(dict(bones=R[0][1]['bones'],parent=R[0][1]['parent'],who=J),open(f'{O}/people.json','w'),separators=(',',':'))
