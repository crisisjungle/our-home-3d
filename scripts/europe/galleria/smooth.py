"""Offline body union and relaxation in Blender using the supplied geometry."""
import sys, bpy, json, pathlib, struct, mathutils, math
work=pathlib.Path(sys.argv[-1])
for name in ['bronze','north','south']:
    src=json.loads((work/(name+'-model.json')).read_text())
    pts=src['vertices']
    obj=bpy.data.meshes.new(name)
    obj.from_pydata(pts,[],src['faces'])
    target=bpy.data.objects.new(name,obj)
    bpy.context.scene.collection.objects.link(target)
    bpy.context.view_layer.objects.active=target
    target.select_set(True)
    # Voxelizing only the large muscle groups fuses their intersections and
    # preserves the fine reins, tack, buckles, letters and stone crest.
    obj.remesh_voxel_size=.018 if name=='bronze' else .013
    obj.remesh_voxel_adaptivity=0
    bpy.ops.object.voxel_remesh()
    sm=target.modifiers.new(name='Carve',type='SMOOTH')
    sm.factor=1.48
    sm.iterations=5 if name=='bronze' else 4
    bpy.ops.object.modifier_apply(modifier=sm.name)
    dec=target.modifiers.new(name='Simplify',type='DECIMATE')
    dec.ratio=min(1,(18000 if name=='bronze' else 21400)/(len(obj.polygons)*2))
    dec.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=dec.name)
    obj=target.data
    obj.calc_loop_triangles()
    tree=mathutils.kdtree.KDTree(len(pts))
    for j,p in enumerate(pts):tree.insert(p,j)
    tree.balance()
    print(name,len(obj.vertices),len(obj.loop_triangles),flush=True)
    data=bytearray(struct.pack('<H',len(obj.vertices)))
    colors=bytearray()
    for vert in obj.vertices:
        xyz=vert.co[:]
        data.extend(struct.pack('<hhh',*[round(coord*4600) for coord in xyz]))
        nearest=tree.find_n(xyz,5)
        val=[0.,0.,0.]
        total=0
        for co,j,dist in nearest:
            w=1/(.015+dist)
            total+=w
            for c in range(3):val[c]+=w*src['colors'][j][c]
        colors.extend(min(255,max(0,round(255*x/total))) for x in val)
    data.extend(colors)
    if len(data)%2:data.append(0)
    for tri in obj.loop_triangles:data.extend(struct.pack('<HHH',*tri.vertices))
    (work/(name+'.bin')).write_bytes(data)
    bpy.data.objects.remove(target,do_unlink=True)
