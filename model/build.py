"""blender -b -t 8 -noaudio --factory-startup --python-exit-code 1 -P model/build.py"""
from pathlib import Path
import sys, json, struct, os, math, random, gzip
import bpy, numpy as np
from mathutils import Vector,Euler
ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/'model'))
from house import items
for module in os.environ.get('ROOMS','living entry bedroom kitchen office bath').split():
    random.seed(402)
    __import__(module).build()
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='我们的家 · 室内'
scene.unit_settings.system='METRIC'
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.cycles.use_denoising=True
scene.cycles.max_bounces=6
scene.render.resolution_x=1600
scene.render.resolution_y=1000
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.film_transparent=False
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new("天光")
scene.world.use_nodes=True
sky=scene.world.node_tree.nodes.get("Background")
sky.inputs[0].default_value=(.72,.86,1,1); sky.inputs[1].default_value=1.15
collections={}
def group(name):
    if name not in collections:
        col=bpy.data.collections.new(name)
        scene.collection.children.link(col)
        collections[name]=col
    return collections[name]
# GLB 按物件分节点，颜色使用顶点属性，复用材质。
data=bytearray()
doc={'asset':{'version':'2.0','generator':'Home / Blender'},'scene':0,'scenes':[{'nodes':[]}],'nodes':[],'meshes':[],'buffers':[],'bufferViews':[],'accessors':[],'materials':[]}
def acc(a,typ,ct,bounds=False):
    a=np.ascontiguousarray(a)
    view=len(doc['bufferViews']); index=len(doc['accessors'])
    doc['bufferViews'].append(dict(buffer=0,byteOffset=len(data),byteLength=a.nbytes,target=34963 if typ=="SCALAR" else 34962))
    data.extend(a.tobytes());data.extend(bytes(-len(data)%4))
    obj=dict(bufferView=view,componentType=ct,count=len(a),type=typ)
    if ct==5121:obj["normalized"]=True
    if bounds:obj.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    doc['accessors'].append(obj);return index
def up(v):
    return np.asarray(v,np.float32)[...,[0,2,1]]*np.array([1,1,-1],np.float32)
def linear(c):
    return tuple(((i/255+.055)/1.055)**2.4 if i>10 else i/3294.6 for i in c)
mats={}
def mat(style):
    if style in mats:return mats[style]
    rough,met,alpha={'metal':(.26,.82,1),'gloss':(.21,.06,1),'fabric':(.92,0,1),'wood':(.37,.02,1),'glass':(.13,.05,.16),'frost':(.59,.04,.62),'mirror':(.065,.95,1),'screen':(.19,.15,1),'tile':(.31,.03,1)}.get(style,(.62,0,1))
    m=bpy.data.materials.new(style);m.use_nodes=True
    nt=m.node_tree;nodes=nt.nodes;link=nt.links.new
    bs=nodes.get('Principled BSDF');bs.inputs["Roughness"].default_value=rough;bs.inputs["Metallic"].default_value=met
    vc=nodes.new('ShaderNodeVertexColor');vc.layer_name="色彩";vc.location=(-760,340)
    color=vc.outputs[0]
    if style in ('wood','fabric','tile','plaster'):
        coord=nodes.new('ShaderNodeTexCoord'); coord.location=(-1260,-80)
        scale=nodes.new('ShaderNodeVectorMath');scale.operation='MULTIPLY';scale.location=(-1050,-70)
        scale.inputs[1].default_value=(4.,.22,2.1) if style=='wood' else (1.,1.,1.)
        link(coord.outputs['Object'],scale.inputs[0])
        noise=nodes.new('ShaderNodeTexNoise'); noise.location=(-810,-70)
        link(scale.outputs[0],noise.inputs[0]);noise.inputs['Scale'].default_value={'wood':7,'fabric':255,'tile':3,'plaster':38}[style]
        noise.inputs['Detail'].default_value=4;noise.inputs['Distortion'].default_value=.45 if style=='wood' else .1
        mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.location=(-350,310)
        mix.inputs[0].default_value=.29 if style=='wood' else .1
        link(color,mix.inputs[1]);link(noise.outputs[0],mix.inputs[2]);color=mix.outputs[0]
        bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.17;bump.inputs['Distance'].default_value=.002;bump.location=(-280,-100)
        link(noise.outputs[0],bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
    link(color,bs.inputs['Base Color'])
    if style in ('glow','screen','city'):
        link(color,bs.inputs['Emission Color']);bs.inputs['Emission Strength'].default_value={'glow':3.0,'screen':.5,'city':.8}[style]
    if style=='fabric':bs.inputs['Sheen Weight'].default_value=.09
    if style=='frost':bs.inputs['Alpha'].default_value=.62
    if style=='glass':bs.inputs['Alpha'].default_value=.12;m.diffuse_color=(.75,.9,1,.12)
    gl=dict(name=style,pbrMetallicRoughness=dict(roughnessFactor=rough,metallicFactor=met,baseColorFactor=[1,1,1,alpha]),doubleSided=True)
    if alpha<1:gl['alphaMode']='BLEND'
    if style=='glow':gl['emissiveFactor']=[1,.68,.32]
    mats[style]=(m,len(doc['materials']));doc['materials'].append(gl)
    return mats[style]
names={};report=[]
def one(obj):
    if not obj['parts']:return
    label=obj['name']
    names[label]=count=names.get(label,0)+1
    name=label+(f" · {count}" if count>1 else "")
    vertices=[];faces=[];colors=[];styles=[];slots=[]
    groups={}
    for vv,ff,c,smooth in obj['parts']:
        if not vv or not ff:continue
        code,_,style=c.strip().partition(':');style=style or 'matte'
        code=code.lstrip('#')
        if len(code)==3:code=''.join(2*k for k in code)
        rgb=bytes.fromhex(code)
        if style not in slots:slots.append(style)
        ix=slots.index(style)
        start=len(vertices)
        if smooth:
            vertices.extend(vv)
            faces.extend([tuple(i+start if i>=0 else start+len(vv)+i for i in f) for f in ff])
        else:
            for f in ff:
                s=len(vertices);vertices.extend(vv[i] for i in f);faces.append(tuple(range(s,s+len(f))))
        colors.extend([(*rgb[:3],255)]*(len(vertices)-start))
        styles.extend([ix]*len(ff))
    vert=np.asarray(vertices,dtype='f')
    low=vert.min(axis=0);high=vert.max(axis=0);center=(low+high)*.5
    vert-=center
    me=bpy.data.meshes.new(name)
    me.from_pydata(vert.tolist(),[],faces);me.update()
    for s in slots:me.materials.append(mat(s)[0])
    me.polygons.foreach_set('use_smooth',np.ones(len(faces),bool))
    me.polygons.foreach_set('material_index',np.array(styles,dtype='i'))
    col=me.color_attributes.new(name='色彩',type='BYTE_COLOR',domain='POINT')
    color=np.array(colors,dtype='f')/255.
    col.data.foreach_set('color_srgb',color.ravel())
    me.color_attributes.active_color=col
    ob=bpy.data.objects.new(name,me);ob.location=center
    ob['区域']=obj['room'];ob['可搬动']=bool(obj['mass']);ob['质量 kg']=float(obj['mass'])
    group(obj['room']+' · '+('物件' if obj['mass'] else '固定')).objects.link(ob)
    if obj['kind']=='outside':ob.hide_select=True
    if name.endswith('灶火焰') or (name.startswith('扩展显示器') and name.endswith('·亮屏')):
        ob.hide_render=True;ob.hide_set(True)
    norm=np.empty(vert.shape,'f')
    me.vertices.foreach_get('normal',norm.ravel())
    norm[np.linalg.norm(norm,axis=1)<.1]=(0,0,1)
    me.calc_loop_triangles()
    n=len(me.loop_triangles); ix=np.empty((n,3),'i');mid=np.empty(n,'i')
    me.loop_triangles.foreach_get('vertices',ix.ravel());me.loop_triangles.foreach_get('material_index',mid)
    attrs=dict(POSITION=acc(up(vert),'VEC3',5126,True),NORMAL=acc(up(norm),'VEC3',5126),COLOR_0=acc(np.where(color<=.04045,color/12.92,((color+.055)/1.055)**2.4)[:,:3].astype('f'),'VEC3',5126))
    prim=[]
    for k,s in enumerate(slots):
        indices=ix[mid==k].ravel()
        if not len(indices):continue
        short=len(vert)<65535
        prim.append(dict(attributes=attrs,indices=acc(indices.astype('H' if short else 'I'),'SCALAR',5123 if short else 5125),material=mat(s)[1]))
    bodies=obj['hit'] or obj['auto']
    if not bodies and obj['kind'] not in ('outside','decor'):
        bodies=[(center,(high-low)*(.94 if obj['mass'] else 1),(0,0,0))]
    shapes=[]
    for p,size,rot in bodies:
        q=Euler(rot,'XYZ').to_quaternion()
        shapes.append([up(np.array(p)-center).tolist(),np.abs(up(size)).tolist(),[q.x,q.z,-q.y,q.w]])
    props=dict(id=len(doc['nodes']),label=name,zone=obj['room'],kg=obj['mass'],role=obj['kind'],shapes=shapes)
    if 'outline' in obj:props['outline']=obj['outline']
    if 'joint' in obj:props['joint']=obj['joint']
    if 'grip' in obj:
        props['grip']={k:v if k=='kind' else up(np.array(v)-center).tolist() for k,v in obj['grip'].items()}
    doc['scenes'][0]['nodes'].append(len(doc['nodes']))
    doc['nodes'].append(dict(name=name,translation=up(center).tolist(),extras=props,mesh=len(doc['meshes'])))
    doc['meshes'].append(dict(name=name,primitives=prim))
    report.append([props['id'],obj['room'],name,obj['mass'],obj['kind'],*map(lambda a:round(float(a),3),[*center,*(high-low)]),n])
for obj in items:one(obj)
doc['buffers'].append(dict(byteLength=len(data)))
jsonbytes=json.dumps(doc,ensure_ascii=False,separators=(',',':')).encode()
jsonbytes+=b' '*(-len(jsonbytes)%4)
glb=struct.pack('<4sIII4s',b'glTF',2,28+len(jsonbytes)+len(data),len(jsonbytes),b'JSON')+jsonbytes+struct.pack('<I4s',len(data),b'BIN\x00')+data
(ROOT/'我们的家.glb').write_bytes(glb)
import csv
with open(ROOT/'物件清单.csv','w',encoding='utf-8-sig') as out:
    wr=csv.writer(out);wr.writerow(['编号','区域','名称','估计质量kg（0为固定）','类型','中心X','中心Y','中心Z','宽X','深Y','高Z','三角面']);wr.writerows(report)
print("ITEMS",len(report),"MOVABLE",sum(bool(obj['mass']) for obj in items),"TRI",sum(r[-1] for r in report),flush=True)
def light(name,xyz,target,power,size,color,typ='AREA',height=None):
    ls=bpy.data.lights.new(name,typ);ls.color=color;ls.energy=power
    ob=bpy.data.objects.new(name,ls);group('光与视角').objects.link(ob);ob.location=xyz
    if typ=='AREA':
        ls.shape='RECTANGLE';ls.size=size;ls.size_y=height or size
        ob.rotation_euler=(Vector(target)-Vector(xyz)).to_track_quat('-Z','Y').to_euler()
    else:ls.shadow_soft_size=size
warm=(1,.79,.56);white=(1,.935,.84);blue=(.76,.885,1)
for a in [('飘窗散射',(5.56,1.65,1.75),(2,2,.7),145,2.6,blue),('卧室天光',(3.6,-5.15,1.85),(3.6,-2,.65),240,2.6,blue),('厨房天光',(.92,-5.12,1.7),(.92,-1,.8),130,1.6,blue),('卫浴天光',(4.56,4.7,1.75),(2,4.6,1),90,.86,blue),('客厅漫射',(3.57,1.98,2.31),(3.55,2,0),48,1.6,warm),('工作台柔光',(1.32,1.76,2.55),(.72,2,.48),38,1.4,white),('卧房暖灯',(3.6,-1.6,2.61),(3.5,-1.6,.3),43,1.8,warm),('过道灯',(1.38,4.67,2.34),(1.3,4.67,.1),18,.6,warm),('台面灯',(.94,-1.85,2.58),(.48,-1.95,.1),33,1.15,white),('洗漱区',(3.12,4.52,2.48),(3.42,4.58,.2),21,.9,white)]:
    light(*a)
for i in range(6):
    a=i*math.pi/3
    light('黄铜吊灯 '+str(i+1),(3.62+.36*math.cos(a),1.81+.36*math.sin(a),2.34),None,4,.08,warm,'POINT')
def camera(name,p,t,lens):
    ob=bpy.data.objects.new(name,bpy.data.cameras.new(name))
    group('光与视角').objects.link(ob);ob.location=p;ob.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler()
    ob.data.lens=lens;ob.data.clip_start=.02
    return ob
scene.camera=camera('01 客厅',(2.09,.51,1.46),(4.05,2.16,1.06),17)
camera('02 工作区',(2.48,.36,1.57),(.58,2.28,1.16),16)
camera('03 卧室',(2.31,-.21,1.46),(4.15,-2.07,1.04),16)
camera('04 摇椅',(3.14,-2.92,1.47),(3.72,-4.51,1.),16)
camera('05 厨房',(1.23,-.07,1.55),(.62,-2.32,1.18),15)
camera('06 玄关',(1.93,2.56,1.52),(1.11,5.42,1.17),16)
camera('07 洗漱间',(2.08,4.38,1.52),(3.64,4.78,1.2),16)
for screen in bpy.data.screens:
    for a in screen.areas:
        if a.type=='VIEW_3D':
            s=a.spaces.active;s.clip_start=.01;s.overlay.show_overlays=False
            s.region_3d.view_perspective='CAMERA';s.shading.color_type='VERTEX'
            s.shading.show_cavity=True;s.shading.cavity_type='BOTH';s.shading.show_specular_highlight=False
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'我们的家.blend'),compress=True)
