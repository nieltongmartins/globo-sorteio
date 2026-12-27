# blender -b -P tools/studios.py
import bpy as b,json,math
out=[]
for i,name in enumerate(['Safira','Órbita','Madeira','Troféu','Atlas','Trevo','Eixo']):
 b.ops.wm.read_factory_settings(use_empty=True)
 def box(x,y,z,w,h,d,k,angle=0):
  b.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
  o=b.context.object;o.dimensions=(w,d,h);o.rotation_euler.y=-angle;o['finish']=k
 def ring(x,y,z,r,t,k):
  b.ops.mesh.primitive_torus_add(location=(x,-z,y),major_radius=r,minor_radius=t,rotation=(math.pi/2,0,0))
  o=b.context.object;o['finish']=k;o['r']=r;o['t']=t
 box(0,5,-6,44,11,.3,0)
 for j in range(-16,17):
  x=j*1.08
  if i in (2,5):
   for l in range(4):box(x+l*.27,4,-5.76,.21,8,.2,1)
  elif i in (0,3):box(x,4,-5.75,.94,10,.18,1,.29 if i==0 else -.35)
  elif i==4:box(x,4,-5.76,1.06,9,.14,1)
  if j%4==0:box(x,4,-5.51,.035,9,.06,2)
 for y in [.2,.36,6.9,7.1]:box(0,y,-5.4,36,.048,.08,2)
 for r in ([3.5,3.65,4.2,4.4] if i==1 else [3.85,4.02] if i!=4 else [2.5,2.54]):
  ring(-3 if i!=4 else 4,3.3,-5.33,r,.055,2)
 if i==5:
  for x,y in [(0,1),(1,0),(-1,0),(0,-1)]:ring(4+x,4+y,-5.2,.74,.055,2)
 for d in (-1,1):
  box(-2.7+d*2.46,1.66,0,.18,2.79,.36,3)
  box(-2.7+d*2.46,1.66,.19,.04,2.73,.025,2)
  box(-2.7+d*2.31,3.05,0,.5,.22,.25,3)
  if i in [0,3,6]:box(-2.7+d*2.24,1.63,.02,.12,2.83,.16,3,-d*.16)
 data=[]
 for o in b.context.scene.objects:
  x,z,y=o.location
  data.append([round(v,4) for v in [o['finish'],x,y,-z,*([o['r'],o['t']] if 'r' in o else [o.scale.x,o.scale.z,o.scale.y,-o.rotation_euler.y])]])
 out.append(data)
open('js/sets.js','w').write('// Blender: tools/studios.py\nexport default '+json.dumps(out,separators=(',',':'))+';\n')
