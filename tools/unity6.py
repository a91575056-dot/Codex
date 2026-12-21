"""Generate Unity-importable FBX models using Blender 4.3.2 without downloads.

From the checkout root run
    blender -b -t 2 --factory-startup --python-exit-code 1 -P tools/unity6.py
Only the generated Unity Models folder is written. Do not save changes back to
the .blend originals. Use -- --verify to reimport each FBX and audit the rig.
"""
from pathlib import Path
import json
import shutil
import struct
import sys
import bpy

ROOT = Path(__file__).resolve().parent.parent
ART = ROOT / 'art'
WEB = ROOT / 'public/v6'
MODELS = ROOT / 'unity6/Assets/Miez/Models'
TEX = MODELS / 'Textures'
TEX.mkdir(parents=True, exist_ok=True)
CLIPS = {'idle','walk','run','mix','bake','serve','turn','talk','look','cheer'}
PIVOTS = {'GripR','GripL','FootL','FootR','Head','Jaw','EyeL','EyeR','LidL','LidR'}
NEEDED = {
    'human': {'Skin','Bib','Shirt','Leather','Pants'},
    'street': {'Skin','Bib','Shirt','Leather','Pants'},
    'bakery': {'floor','back','left','oven','storage','workbench','shopfront'},
}

def extract_textures():
    # Extract the existing, validated CC0 JPEGs; avoid re-encoding scans or
    # depending on absolute file paths embedded in the artist's .blend.
    data = (WEB/'bakery.glb').read_bytes()
    assert data[:4] == b'glTF'
    end = 20 + struct.unpack_from('<I', data, 12)[0]
    gltf = json.loads(data[20:end])
    for im in gltf['images']:
        assert im['mimeType'] == 'image/jpeg'
        assert im['name'] in ('crust','labels','mosaic','oak','stone','sky')
        view = gltf['bufferViews'][im['bufferView']]
        start = end + 8 + view.get('byteOffset',0)
        image = data[start:start+view['byteLength']]
        assert image[:2] == b'\xff\xd8'
        (TEX/(im['name']+'.jpg')).write_bytes(image)
    shutil.copyfile(WEB/'surfaces/venice.hdr', TEX/'venice.hdr')

def prepare_surface(mat):
    if not mat.use_nodes:
        return
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bs = nodes.get('Principled BSDF')
    if not bs:
        return
    # The Unity shader performs multiplication with COLOR_0. The FBX exporter
    # only recognises image nodes directly linked to the BSDF.
    path = TEX/(mat.name+'.jpg')
    for link in list(bs.inputs['Base Color'].links):
        links.remove(link)
    if path.is_file():
        im = nodes.new('ShaderNodeTexImage')
        im.image = bpy.data.images.load(str(path), check_existing=False)
        links.new(im.outputs['Color'], bs.inputs['Base Color'])
    mat.diffuse_color = bs.inputs['Base Color'].default_value

def build(name):
    rigged = name in ('human','street')
    # Keep identical armature names, hierarchy, bone axes and bind poses. For
    # the LOD use the same bind-space reduction as the street.glb exporter.
    source = ART / {'human':'human6.blend','street':'human6.blend',
                    'bakery':'bakery4.blend'}[name]
    bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    if rigged:
        rig = next(o for o in scene.objects if o.type=='ARMATURE')
        assert PIVOTS <= set(rig.data.bones.keys())
        assert CLIPS <= set(bpy.data.actions.keys())
        scene.frame_set(0)
        if name == 'street':
            rig.animation_data_clear()
            for bone in rig.pose.bones:
                bone.matrix_basis.identity()
    for o in scene.objects:
        if o.type != 'MESH':
            continue
        o.hide_set(False)
        o.hide_render = False
        o.hide_viewport = False
        if name=='street':
            mod=o.modifiers.new('Street LOD','DECIMATE')
            mod.ratio=.18 if o.name=='Skin' else .36 if len(o.data.polygons)>80 else .65
            bpy.context.view_layer.objects.active=o
            bpy.ops.object.modifier_move_up(modifier=mod.name)
            bpy.ops.object.modifier_apply(modifier=mod.name)
    if not rigged:
        for mat in bpy.data.materials:
            prepare_surface(mat)
    meshes = {o.name for o in scene.objects if o.type=='MESH'}
    assert NEEDED[name] <= meshes, NEEDED[name]-meshes
    target = MODELS/(name+'.fbx')
    # Blender X right, -Y forward and Z up. The FBX global unit is cm,
    # converted without modifying the local transforms of the rig.
    result = bpy.ops.export_scene.fbx(
        filepath=str(target), object_types={'ARMATURE','MESH'},
        axis_forward='-Z', axis_up='Y', apply_unit_scale=True,
        apply_scale_options='FBX_SCALE_UNITS', global_scale=1.0,
        colors_type='SRGB', prioritize_active_color=True,
        use_mesh_modifiers=True, mesh_smooth_type='OFF',
        use_armature_deform_only=True, add_leaf_bones=False,
        bake_anim=name=='human', bake_anim_use_all_actions=True,
        bake_anim_use_nla_strips=False, bake_anim_use_all_bones=True,
        bake_anim_simplify_factor=0.0, bake_anim_step=1,
        path_mode='RELATIVE', embed_textures=False, use_custom_props=False)
    assert 'FINISHED' in result and target.stat().st_size > 8192
    print('FBX',name,'bytes',target.stat().st_size,'mesh count',len(meshes))

def verify(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(MODELS/(name+'.fbx')),use_image_search=False)
    meshes = [o for o in bpy.context.scene.objects if o.type=='MESH']
    assert NEEDED[name] <= {m.name for m in meshes}
    triangles = sum(len(f.vertices)-2 for m in meshes for f in m.data.polygons)
    if name in ('human','street'):
        arm = next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
        assert PIVOTS <= set(arm.data.bones.keys()), set(arm.data.bones.keys())
        assert all(m.find_armature()==arm and m.vertex_groups for m in meshes)
        clips = [a.name for a in bpy.data.actions]
        print('Actions',clips)
        if name=='human':
            assert CLIPS <= {n.split('|')[-1] for n in clips}
    else:
        assert all(m.data.color_attributes for m in meshes)
        missing = [im.filepath for im in bpy.data.images if im.source=='FILE' and not im.has_data
                   and not Path(bpy.path.abspath(im.filepath)).is_file()]
        assert not missing, missing
    print('VERIFIED',name,len(meshes),'meshes',triangles,'triangles')

extract_textures()
for asset in NEEDED:
    build(asset)
    if '--verify' in sys.argv:
        verify(asset)
