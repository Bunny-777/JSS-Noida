"""Builds one campus person: dressed MakeHuman body -> reduced skeleton, straight rest pose, one texture sheet, three detail levels. args: name"""
import bpy, sys, os, json, math, time, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import OpenImageIO as oi
R=os.environ['ASSETS'].rstrip('/')+'/'; OUT=os.environ.get('OUT','out').rstrip('/')+'/'  # ASSETS: the unpacked MakeHuman packs (see README)
from bl_ext.user_default.mpfb.services.humanservice import HumanService as H
from bl_ext.user_default.mpfb.services.targetservice import TargetService as T
C='sys/clothes/'; SH='shirt/clothes/'; PA='pants/clothes/'; HA='sys/hair/'
ML,MD='sys/skins/young_caucasian_male/young_lightskinned_male_diffuse.png','sys/skins/young_african_male/young_darkskinned_male_diffuse.png'
MML,MMD='sys/skins/middleage_caucasian_male/middleage_lightskinned_male_diffuse.png','sys/skins/middleage_african_male/middleage_darkskinned_male_diffuse.png'
FI,FI3='skf/skins/cutoff3d_indian_female_skin/indian_skin2e.png','skf/skins/cutoff3d_indian_female_enhanced/indian_skin3e.png'
FL,FD='sys/skins/young_caucasian_female/young_lightskinned_female_diffuse.png','sys/skins/young_african_female/young_darkskinned_female_diffuse.png'
MFL,MFD='sys/skins/middleage_caucasian_female/middleage_lightskinned_female_diffuse.png','sys/skins/middleage_african_female/middleage_darkskinned_female_diffuse.png'
P={ # g gender, a age, w weight, m muscle, h height, race (asian, caucasian, african), skin (light, dark, mix), wear, hair, seed
 'm0':dict(g=1,a=.47,w=.40,m=.5,h=.56,r=(.25,.62,.13),skin=(ML,MD,.30),wear=[C+'male_casualsuit04',C+'shoes05'],hair='short04',brow='eyebrow001'),
 'm1':dict(g=1,a=.49,w=.46,m=.48,h=.62,r=(.15,.70,.15),skin=(ML,MD,.24),wear=[C+'male_casualsuit03',C+'shoes01'],hair='short02',brow='eyebrow006'),
 'm2':dict(g=1,a=.46,w=.36,m=.42,h=.50,r=(.35,.45,.20),skin=(ML,MD,.29),wear=[C+'male_casualsuit01',C+'shoes04'],hair='short01',brow='eyebrow009'),
 'm3':dict(g=1,a=.48,w=.62,m=.45,h=.54,r=(.30,.55,.15),skin=(ML,MD,.29),wear=[SH+'namuhekam_male_polo_shirt',PA+'toigo_wool_pants',C+'shoes06'],hair='short04',brow='eyebrow010'),
 'm4':dict(g=1,a=.45,w=.44,m=.6,h=.66,r=(.12,.66,.22),skin=(ML,MD,.34),wear=[C+'male_casualsuit06',C+'shoes05'],hair='short01',brow='eyebrow012'),
 'sir':dict(g=1,a=.70,w=.60,m=.42,h=.52,r=(.18,.66,.16),skin=(MML,MMD,.34),wear=[C+'male_casualsuit01',C+'shoes03'],hair='short01',brow='eyebrow006',grey=.5,specs=1),
 'guard':dict(g=1,a=.62,w=.56,m=.6,h=.58,r=(.18,.62,.20),skin=(MML,MMD,.42),wear=[C+'male_casualsuit01',C+'shoes03'],hair='short01',brow='eyebrow012',cap=1,nobag=1),
 'f0':dict(g=0,a=.46,w=.42,m=.45,h=.52,r=(.30,.60,.10),skin=(FI,FI,.0),wear=[C+'female_casualsuit01',C+'shoes05'],hair='long01',brow='eyebrow002'),
 'f1':dict(g=0,a=.47,w=.46,m=.42,h=.48,r=(.28,.60,.12),skin=(FI,FI3,.45),wear=[SH+'joepal_crude_t-shirt_female',PA+'toigo_wool_pants',C+'shoes05'],hair='ponytail01',brow='eyebrow004',kurti=(.56,1),dupatta=1),
 'f2':dict(g=0,a=.45,w=.38,m=.45,h=.56,r=(.35,.55,.10),skin=(FI,FL,.45),wear=[SH+'toigo_fisherman_sweater',PA+'toigo_wool_pants',C+'shoes06'],hair='bob02',brow='eyebrow007'),
 'f3':dict(g=0,a=.48,w=.50,m=.42,h=.50,r=(.18,.70,.12),skin=(FI,FI,.0),wear=[SH+'joepal_crude_t-shirt_female',PA+'toigo_wool_pants',C+'shoes05'],hair='long01',brow='eyebrow005',kurti=(.60,2)),
 'sm':dict(g=1,a=.46,w=.38,m=.68,h=.60,r=(.16,.62,.22),skin=(ML,MD,.34),wear=[SH+'toigo_basic_tucked_t-shirt',PA+'toigo_wool_pants',C+'shoes06'],hair='short02',brow='eyebrow001',nobag=1,nocard=1),
 'sf':dict(g=0,a=.46,w=.40,m=.58,h=.54,r=(.28,.58,.14),skin=(FI,FD,.08),wear=[SH+'joepal_crude_t-shirt_female',PA+'toigo_wool_pants',C+'shoes05'],hair='ponytail01',brow='eyebrow007',nobag=1,nocard=1),
 'maam':dict(g=0,a=.68,w=.60,m=.42,h=.48,r=(.22,.64,.14),skin=(MFL,MFD,.26),wear=[SH+'joepal_crude_t-shirt_female',PA+'toigo_wool_pants',C+'shoes03'],hair='ponytail01',brow='eyebrow003',kurti=(.50,3),dupatta=1,specs=1),
}
name=sys.argv[sys.argv.index('--')+1]; o=P[name]; t0=time.time(); rng=np.random.default_rng(sum(map(ord,name)))
for q in list(bpy.data.objects): bpy.data.objects.remove(q)
# ------------------------------------------------------------- body and clothes
d=T.get_default_macro_info_dict(); d.update(gender=float(o['g']),age=o['a'],muscle=o['m'],weight=o['w'],height=o['h'],proportions=.62,cupsize=.42,firmness=.6); d['race']=dict(asian=o['r'][0],caucasian=o['r'][1],african=o['r'][2])
body=H.create_human(detailed_helpers=True,extra_vertex_groups=True,macro_detail_dict=d); T.load_target(body,os.path.join(os.path.dirname(os.path.abspath(T.__module__ and sys.modules[T.__module__].__file__)),'..','data','targets','expression','units','caucasian','mouth-corner-puller.target.gz'),weight=.5 if o['g'] else .6,name='smile'); rig=H.add_builtin_rig(body,'default')
def asset(p,ty):
    f=[q for q in os.listdir(R+p) if q.endswith('.mhclo')][0]; c=H.add_mhclo_asset(R+p+'/'+f,body,asset_type=ty,subdiv_levels=0); im={n.name:n.image.filepath for m in c.data.materials if m for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image}; return c,im,p
A=[(asset(p,'Clothes'),'wear') for p in o['wear']]+[(asset(HA+o['hair'],'Hair'),'hair'),(asset('sys/eyes/low-poly','Eyes'),'eye'),(asset('sys/eyebrows/'+o['brow'],'Eyebrows'),'brow'),(asset('sys/eyelashes/eyelashes01','Eyelashes'),'lash'),(asset('sys/teeth/teeth_base','Teeth'),'teeth')]
# ------------------------------------------------------------- reduced skeleton
BN=['hips','spine','chest','neck','head','jaw','lid']+[f'{b}{s}' for s in 'LR' for b in ('clav','up','fore','hand','fa','fb','thigh','calf','foot','toe')]; BI={b:i for i,b in enumerate(BN)}
PAR={'hips':None,'spine':'hips','chest':'spine','neck':'chest','head':'neck','jaw':'head','lid':'head'}
for s in 'LR': PAR.update({f'clav{s}':'chest',f'up{s}':f'clav{s}',f'fore{s}':f'up{s}',f'hand{s}':f'fore{s}',f'fa{s}':f'hand{s}',f'fb{s}':f'fa{s}',f'thigh{s}':'hips',f'calf{s}':f'thigh{s}',f'foot{s}':f'calf{s}',f'toe{s}':f'foot{s}'})
def red(b):
    s='L' if b.endswith('.L') else 'R' if b.endswith('.R') else ''; n=b.split('.')[0]
    for k,v in (('root','hips'),('pelvis','hips'),('spine05','hips'),('spine04','spine'),('spine03','spine'),('spine','chest'),('breast','chest'),('neck','neck'),('clavicle','clav'),('shoulder','clav'),('upperarm','up'),('lowerarm','fore'),('wrist','hand'),('metacarpal','hand'),('finger1','hand'),('upperleg','thigh'),('lowerleg','calf'),('foot','foot'),('toe','toe'),('jaw','jaw'),('tongue','jaw'),('oris04','jaw'),('oris05','head'),('oris06','jaw'),('oris07','jaw'),('orbicularis03','lid')):
        if n.startswith(k): return v+(s if v in ('clav','up','fore','hand','thigh','calf','foot','toe') else '')
    if n.startswith('finger'): return ('fa' if n.endswith('-1') else 'fb')+s
    return 'head'
# jaw/oris: decide by position instead, so only the lower lip follows the jaw
MAP={b.name:red(b.name) for b in rig.data.bones}; hz={b.name:b.head_local for b in rig.data.bones}; J={}
g=lambda n:np.array(rig.data.bones[n].head_local); tl=lambda n:np.array(rig.data.bones[n].tail_local)
J['hips']=(g('upperleg01.L')+g('upperleg01.R'))/2+[0,.02,.03]; J['spine']=g('spine04'); J['chest']=g('spine02'); J['neck']=g('neck01'); J['head']=g('head'); J['jaw']=g('jaw')+[0,.035,.0]; J['lid']=(g('eye.L')+g('eye.R'))/2*[0,1,1]
for s in 'LR':
    e='.'+s; J['clav'+s]=g('clavicle'+e); J['up'+s]=g('upperarm01'+e); J['fore'+s]=g('lowerarm01'+e); J['hand'+s]=g('wrist'+e); J['fa'+s]=(g('finger2-1'+e)+g('finger5-1'+e))/2; J['fb'+s]=(g('finger2-2'+e)+g('finger5-2'+e))/2; J['thigh'+s]=g('upperleg01'+e); J['calf'+s]=g('lowerleg01'+e); J['foot'+s]=g('foot'+e); J['toe'+s]=g('toe3-1'+e)
# ------------------------------------------------------------- read all parts into arrays
dg=bpy.context.evaluated_depsgraph_get()
def read(ob):
    e=ob.evaluated_get(dg); m=e.to_mesh(); nv=len(m.vertices); v=np.empty(nv*3); m.vertices.foreach_get('co',v); v=v.reshape(-1,3); m.calc_loop_triangles(); nt=len(m.loop_triangles); tv=np.empty(nt*3,int); m.loop_triangles.foreach_get('vertices',tv); tl_=np.empty(nt*3,int); m.loop_triangles.foreach_get('loops',tl_); uv=np.empty(len(m.loops)*2); m.uv_layers.active.data.foreach_get('uv',uv); uv=uv.reshape(-1,2)[tl_].reshape(-1,3,2)
    W=np.zeros((nv,len(BN))); gn=[x.name for x in ob.vertex_groups]
    for i,x in enumerate(m.vertices):
        for q in x.groups:
            b=MAP.get(gn[q.group]) if q.group<len(gn) else None
            if b: W[i,BI[b]]+=q.weight
    z=W.sum(1); W[z<1e-6,BI['head']]=1; W/=W.sum(1,keepdims=True); e.to_mesh_clear(); return v,tv.reshape(-1,3),uv,W
full=body.modifiers.get('Hide helpers'); D=[m for m in body.modifiers if m.type=='MASK' and m!=full]
for m in D: m.show_viewport=False
dg.update(); FV,FT,_,FW=read(body)
for m in D: m.show_viewport=True
dg=bpy.context.evaluated_depsgraph_get(); dg.update(); parts=[]; bv=read(body); parts.append(['skin',*bv,None,None])
for (c,im,p),k in A: parts.append([k,*read(c),im,p])
# ------------------------------------------------------------- a friendly face: corners of the mouth up, brows softer
for q in parts:
    if q[0]=='brow': x=abs(q[1][:,0]); q[1]=q[1]+np.stack([0*x,0*x-.0006,.0052*np.clip(1-(x-.010)/.028,0,1)-.0022*np.clip((x-.038)/.02,0,1)],1)
# ------------------------------------------------------------- straight rest pose
def rot(a,b): a=Vector(a).normalized(); b=Vector(b).normalized(); return np.array(a.rotation_difference(b).to_matrix())
X={b:(np.eye(3),np.zeros(3)) for b in BN}; NJ=dict(J)
def turn(b,Rm,kids):  # new global rotation for bone b about its own (moved) joint
    pj=NJ[b]; X[b]=(Rm,pj-Rm@J[b])
    for k in kids: NJ[k]=Rm@J[k]+X[b][1]
for s,sg in (('L',1),('R',-1)):
    r1=rot(J['fore'+s]-J['up'+s],(sg*.13,.02,-1)); turn('up'+s,r1,['fore'+s]); r2=rot(J['hand'+s]-J['fore'+s],(sg*.05,-.10,-1)); turn('fore'+s,r2,['hand'+s]); fd=J['fa'+s]-J['hand'+s]; r3=rot(r2@fd,(sg*-.02,-.10,-1))@r2; turn('hand'+s,r3,['fa'+s]); turn('fa'+s,r3,['fb'+s]); turn('fb'+s,r3,[])
    l1=rot(J['calf'+s]-J['thigh'+s],(sg*.012,-.0,-1)); turn('thigh'+s,l1,['calf'+s]); l2=rot(J['foot'+s]-J['calf'+s],(sg*.0,.035,-1)); turn('calf'+s,l2,['foot'+s]); yaw=J['toe'+s]-J['foot'+s]; a=math.atan2(yaw[0],-yaw[1]); k=a-sg*.10; cz,sz=math.cos(-k),math.sin(-k); fz=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1.]]); turn('foot'+s,fz,['toe'+s]); turn('toe'+s,fz,[])
MR=np.stack([X[b][0] for b in BN]); MT=np.stack([X[b][1] for b in BN])
def lbs(v,W): return np.einsum('vb,bij,vj->vi',W,MR,v)+W@MT
for q in parts: q[1]=lbs(q[1],q[4])
FV=lbs(FV,FW); fl=min(q[1][:,2].min() for q in parts if q[0] in('wear','skin'))
for q in parts: q[1][:,2]-=fl
FV[:,2]-=fl; J={b:NJ[b]-[0,0,fl] for b in BN}; top=FV[:,2].max(); knee=J['calfL'][2]
def bvh(ks): v=[];f=[];n=0
def tree(sel): 
    v,f,n=[],[],0
    for q in sel: v.append(q[1]); f.append(q[2]+n); n+=len(q[1])
    return BVHTree.FromPolygons(np.concatenate(v).tolist(),np.concatenate(f).tolist())
# ------------------------------------------------------------- the atlas
AT=2048; atlas=np.zeros((AT,AT,4),np.float32); atlas[...,3]=1.; atlas[...,:3]=.4
def imread(p,n=None):
    b=oi.ImageBuf(p); s=b.spec(); b=oi.ImageBufAlgo.resize(b,roi=oi.ROI(0,n[0],0,n[1],0,1,0,s.nchannels)) if n and (s.width,s.height)!=tuple(n) else b; a=np.asarray(b.get_pixels(oi.FLOAT)); a=a.reshape(a.shape[0],a.shape[1],-1); a=np.repeat(a,3,2) if a.shape[2]==1 else a; return a if a.shape[2]==4 else np.dstack([a[...,:3],np.ones(a.shape[:2])]).astype(np.float32)
def put(cell,a): x,y,w,h=cell; atlas[y:y+h,x:x+w]=a[:h,:w]
def cellmap(uv,cell,box=(0,0,1,1)): x,y,w,h=cell; u=(uv[...,0]-box[0])/(box[2]-box[0]); v=(uv[...,1]-box[1])/(box[3]-box[1]); return np.stack([(x+np.clip(u,.002,.998)*w)/AT,(y+(1-np.clip(v,.002,.998))*h)/AT],-1)  # v down
def mask(uvt,W,H_,pad): # pixels covered by triangles, grown by pad
    m=np.zeros((H_,W),bool)
    for t in uvt:
        p=np.stack([t[:,0]*W,(1-t[:,1])*H_],1); a=np.maximum(np.floor(p.min(0)).astype(int)-1,0); b=np.minimum(np.ceil(p.max(0)).astype(int)+1,[W,H_])
        if (b<=a).any(): continue
        m[a[1]:b[1],a[0]:b[0]]=True
    for _ in range(pad): m[1:]|=m[:-1]; m[:-1]|=m[1:]; m[:,1:]|=m[:,:-1]; m[:,:-1]|=m[:,1:]
    return m
def lum(a): return a[...,:3]@np.array([.3,.59,.11],np.float32)
def shade(a,im): # folds from the clothes' own relief and shadow pictures
    H_,W=a.shape[:2]
    for k in ('aomapTexture','normalmapTexture'):
        if k in im and os.path.exists(im[k]): t=imread(im[k],(W,H_)); a[...,:3]*=(.35+.65*t[...,:1]) if k[0]=='a' else np.clip(1+(t[...,1:2]-.5)*.9+(t[...,:1]-.5)*.35,.45,1.5)
    return a
out=[] # pieces: verts, tris, uv(atlas), weights, part id
def add(v,t,uv,W,pid): out.append((v,t,uv,W,pid))
def slim(v,t,uv,W,n):
    """fewer triangles for parts nobody looks at closely"""
    if len(t)<=n: return v,t,uv,W
    me=bpy.data.meshes.new('s'); me.from_pydata(v.tolist(),[],t.tolist()); ul=me.uv_layers.new(name='uv'); ul.data.foreach_set('uv',uv.reshape(-1)); ob=bpy.data.objects.new('s',me); bpy.context.scene.collection.objects.link(ob); m=ob.modifiers.new('d','DECIMATE'); m.ratio=n/len(t); m.use_collapse_triangulate=True; bpy.context.view_layer.update(); e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); q=e.to_mesh(); V=np.empty(len(q.vertices)*3); q.vertices.foreach_get('co',V); V=V.reshape(-1,3); F=np.array([list(f.vertices) for f in q.polygons]); U=np.empty(len(q.loops)*2); q.uv_layers.active.data.foreach_get('uv',U); L=np.array([list(f.loop_indices) for f in q.polygons]); U=U.reshape(-1,2)[L]; e.to_mesh_clear()
    ix=np.array([int(((v-x)**2).sum(1).argmin()) for x in V]); bpy.data.objects.remove(ob); return V,F,U,W[ix]
# skin: head island large, the rest small, everything unseen painted flat
q=parts[0]; v,t,uv,W=q[1:5]
dom=W[t].sum(1); hid=sum(dom[:,BI[b]] for b in ['hips','spine','thighL','thighR','calfL','calfR','footL','footR','toeL','toeR'])>1.2; zt_=v[t][...,2].mean(1); hid|=(dom[:,BI['chest']]>1.5)&(zt_<J['chest'][2]+.09); t=t[~hid]; uv=uv[~hid] # under the clothes: neither drawn nor painted
L,Dk,mx=o['skin']; big=imread(R+L)*(1-mx)+imread(R+Dk)*mx if mx else imread(R+L); big[...,3]=1
if o['g']==1 or 'cutoff' not in L: big[...,:3]*=np.array([1.02,.97,.90]) if mx else 1
hd=(W[t][:,:,[BI['head'],BI['jaw'],BI['lid'],BI['neck']]].sum((1,2))>1.5)&(uv[...,0].min(1)>.60); HB=(.632,.145,1.,.825); hw,hh=740,1372; y0=int((1-HB[3])*2048); flat=np.median(big[200:420,700:1000,:3].reshape(-1,3),0)
keep=mask(uv,2048,2048,6); big[~keep,:3]=flat; crop=big[y0:y0+hh,int(HB[0]*2048):int(HB[0]*2048)+hw]; put((0,0,crop.shape[1],crop.shape[0]),crop); sc=crop[...,:3]; hc=(0,0,int((HB[2]-HB[0])*2048),int((HB[3]-HB[1])*2048)); small=oi.ImageBufAlgo.resize(oi.ImageBuf(np.ascontiguousarray(big)),roi=oi.ROI(0,676,0,676,0,1,0,4)).get_pixels(oi.FLOAT); put((0,1372,676,676),small)
UV=cellmap(uv,(0,1372,676,676)); UV[hd]=cellmap(uv[hd],hc,HB); add(v,t,UV,W,0)
# clothes
wear=[q for q in parts if q[0]=='wear' and 'shoes' not in q[6]]; shoes=[q for q in parts if q[0]=='wear' and 'shoes' in q[6]][0]
cells=[(740,0,1024,1024)] if len(wear)==1 else [(740,0,1024,620),(740,620,1024,404)]
def islands(n,t):
    p=np.arange(n)
    while True:
        m=p[t].min(1); r=p.copy(); np.minimum.at(r,t.ravel(),np.repeat(m,3)); r=r[r]
        if (r==p).all(): return p
        p=r
def neutral(a,m,hi=.92):  # grey cloth whose own tint comes from the game
    l=lum(a); r=np.percentile(l[m],80) if m.any() else 1; l=np.clip(l/max(r,.02),0,1.35)*hi*.82; a[...,:3]=l[...,None]; return a
TOPZ=wear[0][1][:,2].min() if len(wear)>1 else 0
for c,(k,v,t,uv,W,im,p) in zip(cells,wear):
    ku=o.get('kurti') if 'crude' in p else None
    if ku:  # lengthen the top into a kurti: rings from its lower edge down to below the knee
        ed={}; 
        for a in t:
            for i in range(3): e=(a[i],a[(i+1)%3]); ky=tuple(sorted(e)); ed[ky]=None if ky in ed else e
        E_=[e for e in ed.values() if e]; nx={a:b for a,b in E_}; loops=[]; seen=set()
        for a in nx:
            if a in seen: continue
            lp=[a]; seen.add(a); b=nx[a]
            while b not in seen and b in nx: lp.append(b); seen.add(b); b=nx[b]
            loops.append(lp)
        lp=min((l for l in loops if len(l)>12),key=lambda l:v[l][:,2].mean()); n=len(lp); ring=v[lp]; z0=ring[:,2]; hem=ku[0]*knee*1.0+.10; cx,cy=ring[:,0].mean(),ring[:,1].mean(); th=np.arctan2(ring[:,1]-cy,ring[:,0]-cx); r0=np.hypot(ring[:,0]-cx,ring[:,1]-cy); K=12; V=[v]; TT=[t]; WW=[W]; prev=np.array(lp); bs=len(v); w0=W[lp]
        for j in range(1,K+1):
            u=j/K; z=z0*(1-u)+hem*u; zz=z.mean(); near=FV[(abs(FV[:,2]-zz)<.03)&(abs(FV[:,0])<.35)&(FV[:,2]<J['handL'][2]+.25)&(FW[:,[BI['handL'],BI['handR'],BI['foreL'],BI['foreR'],BI['faL'],BI['faR'],BI['fbL'],BI['fbR']]].sum(1)<.2)]; rx=abs(near[:,0]).max()+.035+.045*u; ry0,ry1=near[:,1].min()-.03-.035*u,near[:,1].max()+.03+.03*u; ct,st=np.cos(th),np.sin(th); my=(ry0+ry1)/2; ry=(ry1-ry0)/2; rr=1/np.sqrt((ct/rx)**2+(st/ry)**2); m=min(1,u*2.2); wob=1+.035*u*np.sin(th*7+rng.uniform(0,6)*0)
            r=np.maximum(r0*(1-m)+rr*m,rr*.98)*wob; V.append(np.stack([cx+ct*r,(cy*(1-m)+my*m)+st*r,z],1)); cur=np.arange(n)+bs+(j-1)*n; i2=np.roll(np.arange(n),-1); TT+= [np.stack([prev,cur,cur[i2]],1)[:, ::1],np.stack([prev,cur[i2],prev[i2]],1)]; lr=np.clip(.5+(cx+ct*r)/.16,0,1); w=np.zeros((n,len(BN))); a=min(.85,.25+u*1.1); w[:,BI['hips']]=1-a; w[:,BI['thighL']]=a*lr*(1-.55*max(0,u-.6)); w[:,BI['thighR']]=a*(1-lr)*(1-.55*max(0,u-.6)); c_=a*.55*max(0,u-.6); w[:,BI['calfL']]=c_*lr; w[:,BI['calfR']]=c_*(1-lr); s=min(1,u*3); WW.append(w0*(1-s)+w*s); prev=cur
        v=np.concatenate(V); t=np.concatenate(TT); W=np.concatenate(WW); fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); 
        # make every skirt face look outwards
        cen=v[t].mean(1); outw=(cen[:,0]-cx)*fn[:,0]+(cen[:,1]-cy)*fn[:,1]; fx=np.zeros(len(t),bool); fx[len(TT[0]):]=outw[len(TT[0]):]<0; t[fx]=t[fx][:,::-1]; fn[fx]*=-1
        zt=v[:,2].max(); zb=v[:,2].min(); fr=fn[:,1]<0; uv=np.stack([np.where(fr[:,None],.25,.75)+v[t][...,0]*np.where(fr[:,None],1,-1)*.95*.5/.55*.52,(v[t][...,2]-zb)/(zt-zb)],-1)
        x,y,w_,h_=c; yy,xx=np.mgrid[0:h_,0:w_]; X_=((xx/w_)%.5-.25)/.25*.55; Z_=(1-yy/h_)*(zt-zb); st_=ku[1]; b=np.full((h_,w_),.80,np.float32); b*=1+.05*np.sin(xx*1.6)*np.sin(yy*1.6); r_=np.random.default_rng(st_)
        def dot(cxs,czs,rad,val): 
            m=(np.minimum(abs((X_-cxs[0])%cxs[1]),cxs[1]-abs((X_-cxs[0])%cxs[1]))**2+np.minimum(abs((Z_-czs[0])%czs[1]),czs[1]-abs((Z_-czs[0])%czs[1]))**2)<rad**2; b[m]=val
        if st_==1: dot((0,.07),(0,.09),.012,1.3); dot((.035,.07),(.045,.09),.007,.35)
        elif st_==2: b[(np.sin(X_*150)>.93)]=1.25; dot((0,.05),(0,.05),.006,.45)
        else: dot((0,.10),(0,.12),.022,1.2); dot((0,.10),(0,.12),.012,.4)
        bd=(Z_<.07); b[bd]=(.42+.8*(np.sin(X_[bd]*180)*np.sin(Z_[bd]*180)>.2)); b[(Z_>.07)&(Z_<.078)]=1.35; pl=(abs(X_)<.022)&(xx<w_/2)&(Z_>(zt-zb)*.62); b[pl]=.45; b[pl&(np.sin(Z_*210)>.6)&(abs(X_)<.007)]=1.4
        fold=1+.10*np.sin(X_*46+1.1*np.sin(Z_*3))*np.clip(1-Z_/((zt-zb)*.55),0,1); a=np.dstack([b*fold]*3+[np.ones_like(b)]).astype(np.float32); put(c,np.clip(a,0,1)); add(v,t,cellmap(uv,c),W,1); continue
    if 'pants' in p and 'polo' not in wear[0][6]: # the waistband stays under the shirt
        kz=v[t][...,2].max(1)<max(TOPZ,J['thighL'][2]-.02)+.05; t=t[kz]; uv=uv[kz]
    a=shade(imread(im['diffuseTexture'],c[2:]),im); a[...,3]=1; isl=islands(len(v),t); zc=np.zeros(len(v)); topi=np.zeros(len(t),bool)
    if 'suit' in p:
        for r in np.unique(isl): m=isl==r; topi[m[t[:,0]]]=v[m][:,2].max()>J['chest'][2]+.05
        if 'suit01' in p and 'female' not in p: # shirt and trousers in one: cut at the belt
            topi=(v[t][...,2].mean(1)>J['hips'][2]+.10)|(W[t][:,:,[BI[b+s] for s in 'LR' for b in('clav','up','fore','hand')]].sum((1,2))>.6)
    else: topi[:]='pants' not in p
    U=cellmap(uv,c); mt=mask(uv[topi],c[2],c[3],3) if topi.any() else np.zeros(c[3:1:-1],bool)
    if topi.any():
        b=a.copy()
        if 'suit04' in p or 'suit01' in p and 'female' in p or 'suit06' in p: # plain tee: remove the printed badge and stripes
            l=lum(b); blue=(b[...,2]>b[...,0]*1.35) if 'suit06' not in p else (abs(b[...,0]-b[...,2])<.10); ok=mt&blue; med=np.median(l[ok]); wv=oi.ImageBufAlgo.unsharp_mask(oi.ImageBuf(np.ascontiguousarray(b)),'gaussian',3.,0.).get_pixels(oi.FLOAT); bad=mt&~blue
            for _ in range(4): bad[1:]|=bad[:-1]; bad[:-1]|=bad[1:]; bad[:,1:]|=bad[:,:-1]; bad[:,:-1]|=bad[:,1:]
            l[bad]=med*(1+.05*rng.standard_normal(bad.sum())); b[...,:3]=l[...,None]
        b=neutral(b,mt); a[mt]=b[mt]
    if (~topi).any() and 'pants' in p: mb=mask(uv[~topi],c[2],c[3],3); b=neutral(a.copy(),mb,.9); a[mb]=b[mb]
    put(c,np.clip(a,0,1)); 
    if topi.any(): add(v,t[topi],U[topi],W,1)
    if (~topi).any(): add(v,t[~topi],U[~topi],W,2)
k,v,t,uv,W,im,p=shoes; c=(1380,1024,500,500); a=imread(im['diffuseTexture'],(500,500)); a[...,3]=1; put(c,a); add(*slim(v,t,cellmap(uv,c),W,1700),3)
# hair, eyes, brows, lashes, teeth
for k,v,t,uv,W,im,p in parts:
    if k=='hair': c=(740,1024,640,640); a=imread(im['diffuseTexture'],(640,640)); l=lum(a); l=l/max(np.percentile(l[a[...,3]>.5],90),.02); gy=o.get('grey',0); a[...,:3]=(np.clip(l,0,1.6)**1.25)[...,None]*(np.array([.115,.085,.07])*(1-gy)+np.array([.40,.39,.38])*gy); pid=4
    elif k=='eye': c=(1636,1524,200,200); a=imread(R+'sys/eyes/materials/brown_eye.png',(200,200)); a[...,3]=1; a[...,:3]=np.where((lum(a)>.55)[...,None],a[...,:3]*[.97,.95,.92],a[...,:3]*[.62,.55,.5]); pid=6
    elif k=='brow': c=(1766,2,280,280); a=imread(im['diffuseTexture'],(280,280)); a[...,:3]=[.05,.035,.03]; pid=4
    elif k=='lash': c=(1766,286,280,280); a=imread(im['diffuseTexture'],(280,280)); a[...,:3]=.02; pid=4
    elif k=='teeth': c=(1842,1524,200,200); a=imread(R+'sys/teeth/teeth_base/teeth.png',(200,200)); a[...,3]=1; pid=6; W=W.copy(); lo=v[:,2]<np.median(v[:,2]); W[:]=0; W[lo,BI['jaw']]=1; W[~lo,BI['head']]=1
    else: continue
    if k in('hair','brow','eye'): W=W.copy(); W[:,BI['head']]+=W[:,BI['lid']]+W[:,BI['jaw']]; W[:,BI['lid']]=W[:,BI['jaw']]=0
    put(c,np.clip(a,0,1)); add(*slim(v,t,cellmap(uv,c),W,600 if k=='teeth' else 9e9),pid)
# ------------------------------------------------------------- things worn on top: lanyard with id card, dupatta, spectacles, cap, backpack
cloth=[q for q in out if q[4] in(0,1,2)]; BV=tree([(0,q[0],q[1]) for q in cloth])
def hit(p0,dr): h=BV.ray_cast(Vector(p0),Vector(dr)); return None if h[0] is None else np.array(h[0])
def ribbon(path,w,cell,bone,off,pid,uvs=(0,1),thick=0):
    """path: (kind,x,z or y): f front, t top, b back; laid onto the clothes."""
    V=[];
    for kd,x,q in path:
        for s in (-1,-.33,.33,1):
            xx=x+s*w/2
            if kd=='f': h=hit((xx,-1,q),(0,1,0)); p=(h if h is not None else np.array([xx,-.12,q]))+[0,-off,0]
            elif kd=='b': h=hit((xx,1,q),(0,-1,0)); p=(h if h is not None else np.array([xx,.08,q]))+[0,off,0]
            else: h=hit((xx,q,J['neck'][2]+.055),(0,0,-1)); p=(h if h is not None else np.array([xx,q,J['neck'][2]]))+[0,0,off]
            V.append(p)
    V=np.array(V); n=len(path); G=V.reshape(n,4,3)
    lo=G.copy()
    for _ in range(6):
        G[1:-1]=(G[:-2]+G[1:-1]*2+G[2:])/4
        for i,(kd,_x,_q) in enumerate(path):
            a=0 if kd=='t' else 1; 
            if kd=='f': G[i,:,1]=np.minimum(G[i,:,1],lo[i,:,1])
            elif kd=='b': G[i,:,1]=np.maximum(G[i,:,1],lo[i,:,1])
            else: G[i,:,2]=np.maximum(G[i,:,2],lo[i,:,2])
    V=G.reshape(-1,3); f=[]; u=[]
    for i in range(n-1):
        for j in range(3): a=i*4+j; q=[a,a+1,a+5,a+4]; uq=[[j/3,i/(n-1)],[(j+1)/3,i/(n-1)],[(j+1)/3,(i+1)/(n-1)],[j/3,(i+1)/(n-1)]]; f+=[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]; u+=[[uq[0],uq[1],uq[2]],[uq[0],uq[2],uq[3]]]
    W=np.zeros((len(V),len(BN))); 
    if isinstance(bone,str): W[:,BI[bone]]=1
    else: W[:]=bone(V)
    add(V,np.array(f),cellmap(np.array(u,float),cell),W,pid)
def torso(V): # follow chest above, spine below, hips at the bottom
    W=np.zeros((len(V),len(BN))); z=V[:,2]; a=np.clip((z-J['spine'][2])/(J['chest'][2]+.05-J['spine'][2]),0,1); W[:,BI['chest']]=a; b=np.clip((z-J['hips'][2]+.05)/(J['spine'][2]-J['hips'][2]+.05),0,1); W[:,BI['spine']]=(1-a)*b; W[:,BI['hips']]=(1-a)*(1-b); return W
nz=J['neck'][2]; ny=J['neck'][1]; cz=J['chest'][2]
if 'cap' not in o and 'dupatta' not in o and 'nocard' not in o:
    c=(1770,900,60,120); a=np.ones((120,60,4),np.float32); a[...,:3]=[.05,.16,.42]; put(c,a); za=cz-.02
    for sg in (1,-1): ribbon([('f',sg*(.006+.085*u**.8),za+(nz-.02-za)*u) for u in np.linspace(0,1,9)]+[('t',sg*.080,ny-.02),('t',sg*.07,ny+.03),('b',sg*.05,nz+.02)],.013,c,torso,.006,5)
    c=(1840,900,180,270); a=np.ones((270,180,4),np.float32); a[...,:3]=[.95,.95,.93]; a[:46,:,:3]=[.55,.10,.12]; a[62:172,46:134,:3]=[.62,.72,.80]; a[84:128,72:108,:3]=[.55,.38,.28]; a[124:172,56:124,:3]=[.30,.42,.62]; a[76:92,70:110,:3]=.06
    for i,w in enumerate((120,90,104)): a[186+i*22:194+i*22,(180-w)//2:(180+w)//2,:3]=.25
    put(c,a); yy=min((hit((x,-1,z),(0,1,0)) if hit((x,-1,z),(0,1,0)) is not None else [0,-.1,0])[1] for x in(-.027,.027) for z in(za-.10,za)); v=np.array([[x,yy-.010-d,z] for d in(0,.004) for x,z in((-.029,za-.088),(.029,za-.088),(.029,za),(-.029,za))]); t=np.array([[4,5,6],[4,6,7],[1,0,3],[1,3,2]]); u=np.array([[0,0],[1,0],[1,1],[0,1]],float); uq=np.array([[u[0],u[1],u[2]],[u[0],u[2],u[3]],[u[1]*0,u[0]*0,u[3]*0],[u[1]*0,u[3]*0,u[2]*0]]); add(v,t,cellmap(uq,c),torso(v),5)
if o.get('dupatta'):
    c=(1766,572,280,320); y_,x_=np.mgrid[0:320,0:280]; a=np.ones((320,280,4),np.float32); b=.9+.1*np.sin(x_*.5); b[(x_<14)|(x_>266)]=.4; b[(abs(((x_%56)-28))<5)&(abs((y_%40)-20)<5)]=.5; a[...,:3]=np.clip(b,0,1)[...,None]; put(c,a); lo=J['hips'][2]-.06
    for sg in (1,-1): ribbon([('f',sg*(.098+.006*math.sin(u*9)),lo+(nz-.105-lo)*u) for u in np.linspace(0,1,14)]+[('t',sg*.112,ny-.045),('t',sg*.112,ny-.005),('t',sg*.108,ny+.035),('b',sg*.075,nz-.045),('b',sg*.0,nz-.075)],.075,c,torso,.014,7)
ez=J['lid'][2]; ey=J['lid'][1]
def tube(pts,r,cell,bone,pid,n=6):
    V=[];f=[];u=[]; pts=np.array(pts,float)
    for i,p in enumerate(pts):
        dr=pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]; dr/=np.linalg.norm(dr)+1e-9; a=np.cross(dr,[0,0,1.] if abs(dr[2])<.9 else [1.,0,0]); a/=np.linalg.norm(a); b=np.cross(dr,a); V+=[p+(a*math.cos(k/n*6.2832)+b*math.sin(k/n*6.2832))*r for k in range(n)]
    for i in range(len(pts)-1):
        for k in range(n): a,b,c_,d_=i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k; f+=[[a,b,c_],[a,c_,d_]]
    W=np.zeros((len(V),len(BN))); W[:,BI[bone]]=1; add(np.array(V),np.array(f),cellmap(np.full((len(f),3,2),.5),cell),W,pid)
if o.get('specs'):
    c=(1766,1200,60,60); a=np.ones((60,60,4),np.float32); a[...,:3]=.04; put(c,a); face=FV[(abs(FV[:,0])<.012)&(abs(FV[:,2]-ez)<.012)][:,1].min()-.010
    for sg in(1,-1): tube([(sg*.0325+math.cos(k/14*6.2832)*.0225,face+abs(sg*.0325+math.cos(k/14*6.2832)*.0225)*.10,ez-.004+math.sin(k/14*6.2832)*.0165) for k in range(15)],.0013,c,'head',5); tube([(sg*.055,face+.006,ez),(sg*.073,face+.03,ez),(sg*.080,ey+.095,ez+.004)],.0014,c,'head',5)
    tube([(-.011,face,ez+.002),(0,face-.001,ez+.005),(.011,face,ez+.002)],.0013,c,'head',5)
if o.get('cap'):
    c=(1766,1200,60,60); a=np.ones((60,60,4),np.float32); a[...,:3]=[.045,.07,.13]; put(c,a); hv=FV[FV[:,2]>ez+.05]; hx,hy0,hy1=abs(hv[:,0]).max()+.018,hv[:,1].min()-.014,hv[:,1].max()+.02; my=(hy0+hy1)/2; ry=(hy1-hy0)/2; n=28; prof=[(1.0,.030),(1.0,.066),(1.075,.092),(1.05,.106),(.62,.122),(.0,.125)]; V=[];f=[]
    for r,h in prof: V+=[(math.cos(k/n*6.2832)*hx*r,my+math.sin(k/n*6.2832)*ry*r-(.012 if h>.12 else 0),ez+h+(.014*-math.sin(k/n*6.2832) if h>.10 else 0)) for k in range(n)]
    for i in range(len(prof)-1):
        for k in range(n): a,b,c_,d_=i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k; f+=[[a,b,c_],[a,c_,d_]]
    b0=len(V); m=12
    for r,dz in ((1.0,0),(1.42,-.022)): V+=[(math.sin((k/m-.5)*2.5)*hx*(1.0 if r==1 else 1.04),my-math.cos((k/m-.5)*2.5)*ry*r,ez+.036+dz) for k in range(m+1)]
    for k in range(m): a,b,c_,d_=b0+k,b0+k+1,b0+m+2+k,b0+m+1+k; f+=[[a,c_,b],[a,d_,c_],[a,b,c_],[a,c_,d_]]
    W=np.zeros((len(V),len(BN))); W[:,BI['head']]=1; add(np.array(V),np.array(f),cellmap(np.full((len(f),3,2),.5),c),W,5)
if not o.get('nobag'):
    c=(1380,1524,250,250); y_,x_=np.mgrid[0:250,0:250]; a=np.ones((250,250,4),np.float32); b=.78+.05*rng.standard_normal((250,250)); b[(abs(y_-105)<4)]=.2; b[(abs(y_-12)<4)]=.2; b[abs(x_-125)<2]=.55; b[(y_>150)&(y_<166)&(x_>95)&(x_<155)]=1.1; a[...,:3]=np.clip(b,0,1)[...,None]; put(c,a); bz0,bz1=J['spine'][2]-.06,nz-.03; back=max((hit((x,1,z),(0,-1,0)) if hit((x,1,z),(0,-1,0)) is not None else [0,.1,0])[1] for x in(-.08,0,.08) for z in(bz0+.1,(bz0+bz1)/2,bz1-.08)); nu,nv=20,11; V=[];f=[];u=[]
    for j in range(nv+1):
        k=j/nv; w=.148*(1-.10*k)*min(1,(1.02-k)*7+.0)**.5 if k<1 else .02; w=max(w,.02); dp=(.145*(1-.32*k))*(min(1,(1.03-k)*6))**.5; z=bz0+(bz1-bz0)*k; e=min(1,j*.6+.55)
        for i in range(nu):
            th=i/nu*6.2832; ct,st=math.cos(th),math.sin(th); p=lambda q:math.copysign(abs(q)**.5,q); V.append((p(ct)*w*e,back-.006+dp/2+p(st)*dp/2*e+(.030 if st>.25 and k<.5 else 0),z))
    for j in range(nv):
        for i in range(nu): a_,b_,c_,d_=j*nu+i,j*nu+(i+1)%nu,(j+1)*nu+(i+1)%nu,(j+1)*nu+i; f+=[[a_,b_,c_],[a_,c_,d_]]; q=[[abs(((i+s)/nu*4+3)%4/2-1) if 0 else ((i+s)/nu),(j+r)/nv] for s,r in((0,0),(1,0),(1,1),(0,1))]; u+=[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]
    n=len(V); V.append((0,back+.06,bz0)); f+=[[n,(i+1)%nu,i] for i in range(nu)]; u+=[[[.5,.5]]*3]*nu; W=np.zeros((n+1,len(BN))); W[:,BI['chest']]=1; add(np.array(V),np.array(f),cellmap(np.array(u,float),c),W,8)
    for sg in(1,-1): ribbon([('f',sg*(.118+.028*(1-u)),cz-.04+(nz-.075-cz+.04)*u) for u in np.linspace(0,1,8)]+[('t',sg*.115,ny-.05),('t',sg*.112,ny-.01),('t',sg*.108,ny+.04),('b',sg*.10,nz-.07),('b',sg*.09,nz-.12)],.042,c,'chest',.010,8)
# ------------------------------------------------------------- join, detail levels, export
def build(ps):
    n=0; V=[];F=[];U=[];M=[];WW=[]
    for v,t,uv,W,pid in ps: used=np.zeros(len(v),bool); used[t.ravel()]=True; mp=np.cumsum(used)-1; V.append(v[used]); F.append(mp[t]+n); U.append(uv); M.append(np.full(len(t),pid)); WW.append(W[used]); n+=used.sum()
    V,F,U,M,WW=map(np.concatenate,(V,F,U,M,WW)); me=bpy.data.meshes.new('p'); me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); me.loops.add(len(F)*3); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(len(F))*3)
    for i in range(9): me.materials.append(bpy.data.materials.new(f'p{i}'))
    me.polygons.foreach_set('material_index',M.astype(int)); ul=me.uv_layers.new(name='uv'); ul.data.foreach_set('uv',U.ravel()); me.update(); ob=bpy.data.objects.new('p',me); bpy.context.scene.collection.objects.link(ob); gs=[ob.vertex_groups.new(name=b) for b in BN]
    for i,b in enumerate(BN):
        w=WW[:,i]; ix=np.nonzero(w>.004)[0]
        for j in ix: gs[i].add([int(j)],float(w[j]),'REPLACE')
    return ob
def dump(ob,ratio,f,face=None):
    if ratio<1: m=ob.modifiers.new('d','DECIMATE'); m.ratio=ratio; m.use_collapse_triangulate=True
    bpy.context.view_layer.update(); e=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.to_mesh(); m.calc_loop_triangles(); nv=len(m.vertices); v=np.empty(nv*3); m.vertices.foreach_get('co',v); v=v.reshape(-1,3); nt=len(m.loop_triangles); t=np.empty(nt*3,int); m.loop_triangles.foreach_get('vertices',t); L=np.empty(nt*3,int); m.loop_triangles.foreach_get('loops',L); uv=np.empty(len(m.loops)*2); m.uv_layers.active.data.foreach_get('uv',uv); uv=uv.reshape(-1,2)[L]; mi=np.empty(nt,int); m.loop_triangles.foreach_get('material_index',mi); W=np.zeros((nv,len(BN)))
    for i,x in enumerate(m.vertices):
        for q in x.groups: W[i,q.group]=q.weight
    e.to_mesh_clear(); T_=t.reshape(-1,3); fn=np.cross(v[T_[:,1]]-v[T_[:,0]],v[T_[:,2]]-v[T_[:,0]]); key=np.round(v,4); _,wi=np.unique(key,axis=0,return_inverse=True); wi=wi.ravel(); N=np.zeros((wi.max()+1,3)); [np.add.at(N,wi[T_[:,k]],fn) for k in range(3)]; N=N[wi]; N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12
    pid=np.repeat(mi,3); K=np.stack([t,np.round(uv[:,0]*65535),np.round(uv[:,1]*65535),pid],1).astype(np.int64); Uq,ix,inv=np.unique(K,axis=0,return_index=True,return_inverse=True); inv=inv.ravel(); vi=Uq[:,0]; order=np.argsort(-W,1)[:,:4]; w4=np.take_along_axis(W,order,1); w4/=w4.sum(1,keepdims=True); wq=np.round(w4*255).astype(int); wq[:,0]+=255-wq.sum(1)
    js=lambda a:np.stack([-a[:,1],a[:,2],-a[:,0]],1); pos=np.round(js(v)[vi]/2.2*32767).astype('<i2'); nr=np.round(js(N)[vi]*127).astype('i1'); H_=np.array([len(Uq),nt*3],'<u4')
    with open(f,'wb') as fo:
        fo.write(H_.tobytes()); fo.write(np.concatenate([pos,np.zeros((len(pos),1),'<i2')],1).astype('<i2').tobytes()); fo.write(np.concatenate([nr,Uq[:,3:4].astype('i1')],1).astype('i1').tobytes()); fo.write(Uq[:,1:3].astype('<u2').tobytes()); fo.write(order[vi].astype('u1').tobytes()); fo.write(wq[vi].astype('u1').tobytes()); fo.write(inv.astype('<u2').tobytes())
    for m in list(ob.modifiers): ob.modifiers.remove(m)
    return len(Uq),nt
hi=build(out); nT=len(hi.data.polygons); a=dump(hi,min(1,15000/nT),OUT+name+'_0.bin'); b=dump(hi,3800/nT,OUT+name+'_1.bin'); lo=build([q for q in out if q[2].size and not(q[4]==6)]); c=dump(lo,900/len(lo.data.polygons),OUT+name+'_2.bin')
jj=lambda p:[round(float(x),4) for x in(-p[1],p[2],-p[0])]; json.dump(dict(bones=BN,parent=[BI[PAR[b]] if PAR[b] else -1 for b in BN],joints=[jj(J[b]) for b in BN],height=round(float(top),3)),open(OUT+name+'.json','w'))
sp=oi.ImageSpec(AT,AT,4,oi.UINT8); w=oi.ImageOutput.create(OUT+name+'.png'); w.open(OUT+name+'.png',sp); w.write_image(np.ascontiguousarray(np.clip(atlas,0,1).astype(np.float32))); w.close()
print('PERSON',name,'full',nT,'lod',a,b,c,'height',round(top,3),'islands',[ (q[4],len(q[1])) for q in out],round(time.time()-t0,1),'s')
