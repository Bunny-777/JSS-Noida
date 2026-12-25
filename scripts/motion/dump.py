import bpy,sys,glob,os,numpy as np
a=sys.argv[sys.argv.index('--')+1:]; src,out,k,n=a[0],a[1],int(a[2]),int(a[3])
W=['Pelvis','Spine','Spine1','Spine2','Neck','Head','HeadNub','LEye','REye']+[s+' '+b for s in 'LR' for b in ['Clavicle','UpperArm','Forearm','Hand','Finger1','Finger2','Finger21','Finger22','Finger4','Thigh','Calf','Foot','Toe0','Toe0Nub']]
for f in sorted(glob.glob(src+'/*.fbx'))[k::n]:
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f)
    o=next(o for o in bpy.data.objects if o.type=='ARMATURE'); act=o.animation_data.action; f0,f1=map(int,act.frame_range); N=[w for w in W if 'Bip01 '+w in o.pose.bones]; R=[];P=[]
    for t in range(f0,f1+1):
        bpy.context.scene.frame_set(t); M=[o.matrix_world@o.pose.bones['Bip01 '+w].matrix for w in N]
        R.append([np.array(m.to_3x3().normalized()) for m in M]); P.append([np.array(m.translation) for m in M])
    np.savez(os.path.join(out,os.path.basename(f)[:-4]+'.npz'),R=np.array(R,'f4'),P=np.array(P,'f4'),N=np.array(N)); print('DONE',os.path.basename(f),f1-f0+1,len(N))
