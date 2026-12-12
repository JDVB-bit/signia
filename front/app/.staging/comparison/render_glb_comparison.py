import bpy
import json
import math
import os
import sys
import struct
from pathlib import Path
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parents[4]
MODEL_DIR = ROOT / 'front' / 'app' / '.staging' / 'models'
OUT_DIR = ROOT / 'front' / 'app' / '.staging' / 'comparison'
FILES = [('innerscene', 'innerscene.glb'), ('mint', 'mint-hand.glb'), ('willit', 'willit-hand.glb')]
VIEWS = ('palm', 'back', 'side', 'three_quarter')


def clear_scene():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for action in list(bpy.data.actions):
        bpy.data.actions.remove(action)
    for datablocks in (bpy.data.meshes, bpy.data.materials, bpy.data.cameras, bpy.data.lights, bpy.data.armatures, bpy.data.actions, bpy.data.images):
        pass


def bounds(mesh_objects):
    coords = [obj.matrix_world @ Vector(corner) for obj in mesh_objects for corner in obj.bound_box]
    lo = Vector(tuple(min(v[i] for v in coords) for i in range(3)))
    hi = Vector(tuple(max(v[i] for v in coords) for i in range(3)))
    return lo, hi


def camera_rotation(target, position, world_up):
    forward = (target - position).normalized()
    right = forward.cross(world_up).normalized()
    camera_up = right.cross(forward).normalized()
    return Matrix((right, camera_up, -forward)).transposed().to_quaternion().to_euler()


def image_info(image):
    return {'name': image.name, 'size': [int(image.size[0]), int(image.size[1])], 'packed': bool(image.packed_file), 'source': image.source, 'filepath': image.filepath}


def evaluated_vertices(objects):
    bpy.context.view_layer.update()
    depsgraph = bpy.context.evaluated_depsgraph_get()
    result = {}
    for obj in objects:
        evaluated = obj.evaluated_get(depsgraph)
        mesh = evaluated.to_mesh()
        result[obj.name] = [evaluated.matrix_world @ vertex.co for vertex in mesh.vertices]
        evaluated.to_mesh_clear()
    return result


def test_rig_deformation(armatures, mesh_objects):
    if not armatures:
        return {'tested': False, 'reason': 'No armature imported'}
    arm = armatures[0]
    old_action = arm.animation_data.action if arm.animation_data else None
    if arm.animation_data:
        arm.animation_data.action = None
    candidates = [bone for bone in arm.pose.bones if 'index_01' in bone.name.lower() or 'righthandindex1' in bone.name.lower()]
    if not candidates:
        candidates = [bone for bone in arm.pose.bones if 'index' in bone.name.lower() and 'tip' not in bone.name.lower()]
    if not candidates:
        return {'tested': False, 'reason': 'No finger-base bone found'}
    bone = candidates[0]
    saved = {b.name: (b.rotation_mode, b.location.copy(), b.rotation_euler.copy(), b.rotation_quaternion.copy(), b.rotation_axis_angle[:], b.scale.copy()) for b in arm.pose.bones}
    baseline = evaluated_vertices(mesh_objects)
    bone.rotation_mode = 'XYZ'
    bone.rotation_euler = (0.0, 0.0, math.radians(25))
    posed = evaluated_vertices(mesh_objects)
    max_delta = 0.0
    moved_vertices = 0
    for name in baseline:
        for a, b in zip(baseline[name], posed[name]):
            delta = (a - b).length
            max_delta = max(max_delta, delta)
            moved_vertices += delta > 1e-5
    for b in arm.pose.bones:
        mode, location, euler, quaternion, axis_angle, scale = saved[b.name]
        b.rotation_mode = mode
        b.location = location
        b.rotation_euler = euler
        b.rotation_quaternion = quaternion
        b.rotation_axis_angle = axis_angle
        b.scale = scale
    if arm.animation_data:
        arm.animation_data.action = old_action
    bpy.context.view_layer.update()
    return {'tested': True, 'bone': bone.name, 'rotation_degrees': 25, 'max_vertex_displacement': max_delta, 'moved_vertices': moved_vertices, 'deformed': moved_vertices > 0}



def make_blender_compatible_copy(filepath):
    """Drop only broken morph-weight animation channels in a temp GLB copy.
    Blender 5.3's importer crashes when a weights channel targets a mesh with
    no morph targets (Willit GLB: hand_skin has zero targets). Joint channels
    and all geometry/material data are kept. The original file is untouched.
    """
    raw = filepath.read_bytes()
    magic, version, total = struct.unpack_from('<III', raw, 0)
    if magic != 0x46546C67 or version != 2:
        raise RuntimeError('Not a GLB 2.0 file')
    offset = 12
    chunks = []
    doc = None
    while offset < len(raw):
        length, kind = struct.unpack_from('<II', raw, offset)
        offset += 8
        payload = raw[offset:offset + length]
        offset += length
        if kind == 0x4E4F534A:
            doc = json.loads(payload.decode('utf-8').rstrip('\x00 '))
        else:
            chunks.append((kind, payload))
    if doc is None:
        raise RuntimeError('GLB has no JSON chunk')
    removed = 0
    for animation in doc.get('animations', []):
        kept = []
        used_samplers = set()
        for channel in animation.get('channels', []):
            target = channel.get('target', {})
            node_id = target.get('node')
            path = target.get('path')
            node = doc.get('nodes', [])[node_id] if node_id is not None else {}
            mesh_id = node.get('mesh')
            mesh = doc.get('meshes', [])[mesh_id] if mesh_id is not None else {}
            has_targets = any(p.get('targets') for p in mesh.get('primitives', []))
            if path == 'weights' and not has_targets:
                removed += 1
                continue
            kept.append(channel)
            used_samplers.add(channel['sampler'])
        old_samplers = animation.get('samplers', [])
        remap = {}
        animation['samplers'] = []
        for old_i, sampler in enumerate(old_samplers):
            if old_i in used_samplers:
                remap[old_i] = len(animation['samplers'])
                animation['samplers'].append(sampler)
        for channel in kept:
            channel['sampler'] = remap[channel['sampler']]
        animation['channels'] = kept
    if not removed:
        raise RuntimeError('Expected invalid weights channels were not found')
    json_chunk = json.dumps(doc, separators=(',', ':')).encode('utf-8')
    json_chunk += b' ' * ((4 - len(json_chunk) % 4) % 4)
    result = bytearray(struct.pack('<III', magic, version, 0))
    result.extend(struct.pack('<II', len(json_chunk), 0x4E4F534A))
    result.extend(json_chunk)
    for kind, payload in chunks:
        result.extend(struct.pack('<II', len(payload), kind))
        result.extend(payload)
    struct.pack_into('<I', result, 8, len(result))
    temp = OUT_DIR / 'willit-blender-inspection-only.glb'
    temp.write_bytes(result)
    return temp, f'Original Blender import throws AttributeError because {removed} weights channels target hand_skin without morph targets. Temporary inspection copy removes only those invalid channels; geometry, materials, skin weights and joint animation channels remain unchanged.'
def inspect_model(label, filepath):
    clear_scene()
    import_path = filepath
    importer_note = None
    if label == 'willit':
        import_path, importer_note = make_blender_compatible_copy(filepath)
    bpy.ops.import_scene.gltf(filepath=str(import_path), disable_bone_shape=True)
    imported = list(bpy.data.objects)
    meshes = [o for o in imported if o.type == 'MESH']
    arms = [o for o in imported if o.type == 'ARMATURE']
    if not meshes:
        raise RuntimeError('GLB import completed but produced no mesh objects')
    for obj in meshes:
        obj.data.calc_loop_triangles()
    bpy.context.view_layer.update()
    lo, hi = bounds(meshes)
    rig_test = test_rig_deformation(arms, meshes)
    dims = hi - lo
    center = (lo + hi) * 0.5
    primary = max(meshes, key=lambda obj: len(obj.data.polygons))
    local_dims = list(primary.dimensions)
    longest = max(range(3), key=lambda i: local_dims[i])
    shortest = min(range(3), key=lambda i: local_dims[i])
    other = [i for i in range(3) if i != shortest]
    side_axis = min(other, key=lambda i: local_dims[i])
    def world_axis(index):
        axis = Vector(tuple(1.0 if i == index else 0.0 for i in range(3)))
        return (primary.matrix_world.to_3x3() @ axis).normalized()
    up = world_axis(longest)
    if arms:
        bones = arms[0].data.bones
        root = next((bone for bone in bones if bone.name.lower() in ('hand_r', 'hand_root')), None)
        tips = [bone for bone in bones if 'tip' in bone.name.lower() or bone.name.lower().endswith('_03_r')]
        if root and tips:
            wrist = arms[0].matrix_world @ root.head_local
            fingertip_center = sum((arms[0].matrix_world @ bone.tail_local for bone in tips), Vector()) / len(tips)
            root_to_tips = fingertip_center - wrist
            if root_to_tips.length > 1e-6:
                up = root_to_tips.normalized()
    normal = world_axis(shortest)
    normal = (normal - up * normal.dot(up)).normalized()
    side = up.cross(normal).normalized()
    view_dirs = {
        'palm': normal,
        'back': -normal,
        'side': side,
        'three_quarter': (normal + side).normalized(),
    }
    max_dim = max(dims)
    visual_height = local_dims[longest]

    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1000
    scene.render.resolution_y = 1000
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.film_transparent = False
    scene.view_settings.view_transform = 'AgX'
    scene.world.color = (0.22, 0.22, 0.22)
    scene.render.image_settings.color_mode = 'RGBA'
    scene.render.filepath = str(OUT_DIR / f'{label}_palm.png')

    cam_data = bpy.data.cameras.new(f'{label}_comparison_camera')
    cam = bpy.data.objects.new(f'{label}_comparison_camera', cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = visual_height * 1.32

    # Large area lights retain original PBR materials while keeping lighting comparable.
    for name, direction, power, size_factor in (
        ('Key', (normal + up * 0.65 - side * 0.35).normalized(), 900, 1.1),
        ('Fill', (-normal + up * 0.1 + side).normalized(), 500, 1.5),
        ('Rim', (-normal + up * 0.8 - side * 0.5).normalized(), 1100, 0.8),
    ):
        ld = bpy.data.lights.new(f'{label}_{name}', 'AREA')
        ld.energy = power * max_dim * max_dim
        ld.shape = 'DISK'
        ld.size = max_dim * size_factor
        light = bpy.data.objects.new(ld.name, ld)
        scene.collection.objects.link(light)
        light.location = center + direction * max_dim * 2.4
        light.rotation_euler = camera_rotation(center, light.location, up)

    # Frame each view from the same orthographic distance and use the longest model axis as vertical.
    skip_labels = set(filter(None, os.environ.get('SIGNIA_SKIP_RENDER_LABELS', '').split(',')))
    only_views = set(filter(None, os.environ.get('SIGNIA_ONLY_VIEWS', '').split(',')))
    if os.environ.get('SIGNIA_SKIP_RENDER') != '1' and label not in skip_labels:
        for view, direction in view_dirs.items():
            if only_views and view not in only_views:
                continue
            cam.location = center + direction * max_dim * 3.0
            cam.rotation_euler = camera_rotation(center, cam.location, up)
            scene.render.filepath = str(OUT_DIR / f'{label}_{view}.png')
            bpy.ops.render.render(write_still=True)

    materials = {}
    used_images = {}
    current_materials = {slot.material for obj in meshes for slot in obj.material_slots if slot.material}
    for material in current_materials:
        textures = []
        nodes = []
        if material.use_nodes and material.node_tree:
            for node in material.node_tree.nodes:
                nodes.append({'type': node.bl_idname, 'name': node.name})
                if node.type == 'TEX_IMAGE' and node.image:
                    textures.append(image_info(node.image))
                    used_images[material.name + ':' + node.image.name] = image_info(node.image)
        materials[material.name] = {
            'diffuse_color': list(material.diffuse_color),
            'metallic': getattr(material, 'metallic', None),
            'roughness': getattr(material, 'roughness', None),
            'blend_method': getattr(material, 'surface_render_method', None),
            'nodes': nodes,
            'textures': textures,
        }

    mesh_report = []
    for obj in meshes:
        tri_count = sum(len(poly.vertices) - 2 for poly in obj.data.polygons)
        group_weighted = sum(1 for v in obj.data.vertices if any(a.weight > 1e-6 for a in v.groups))
        arm_mods = [m for m in obj.modifiers if m.type == 'ARMATURE']
        mesh_report.append({
            'object': obj.name,
            'vertices': len(obj.data.vertices),
            'polygons': len(obj.data.polygons),
            'triangles': tri_count,
            'materials': [s.material.name if s.material else None for s in obj.material_slots],
            'vertex_groups': len(obj.vertex_groups),
            'weighted_vertices': group_weighted,
            'armature_modifiers': [{'name': m.name, 'target': m.object.name if m.object else None, 'use_vertex_groups': m.use_vertex_groups} for m in arm_mods],
            'normals_count': len(obj.data.loops),
            'uv_layers': [u.name for u in obj.data.uv_layers],
            'shape_keys': [k.name for k in obj.data.shape_keys.key_blocks] if obj.data.shape_keys else [],
        })

    arm_report = []
    for arm in arms:
        bones = []
        for bone in arm.data.bones:
            bones.append({'name': bone.name, 'parent': bone.parent.name if bone.parent else None, 'deform': bone.use_deform})
        arm_report.append({'object': arm.name, 'bones': bones})

    actions = []
    for action in bpy.data.actions:
        curves = list(getattr(action, 'fcurves', []))
        if not curves and hasattr(action, 'layers'):
            for layer in action.layers:
                for strip in layer.strips:
                    for slot in action.slots:
                        try:
                            bag = strip.channelbag(slot)
                        except (TypeError, RuntimeError):
                            bag = None
                        if bag:
                            curves.extend(list(bag.fcurves))
        channels = [fc.data_path for fc in curves]
        actions.append({'name': action.name, 'frame_range': list(action.frame_range), 'channels': len(curves), 'animated_paths': sorted(set(channels)), 'slots': [slot.identifier for slot in action.slots] if hasattr(action, 'slots') else []})

    return {
        'label': label,
        'source': str(filepath),
        'blender_import_note': importer_note,
        'bytes': filepath.stat().st_size,
        'dimensions_blender_units': list(dims),
        'bounds_min': list(lo),
        'bounds_max': list(hi),
        'mesh_objects': mesh_report,
        'armatures': arm_report,
        'materials': materials,
        'images': list(used_images.values()),
        'actions': actions,
        'rig_deformation_test': rig_test,
        'imported_object_types': {typ: sum(1 for o in imported if o.type == typ) for typ in sorted(set(o.type for o in imported))},
        'orientation_axes': {'longest_up_axis': longest, 'thinnest_palm_normal_axis': shortest, 'side_view_axis': side_axis},
    }


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    report = {'blender_version': bpy.app.version_string, 'renderer': 'Cycles', 'samples': 48, 'resolution': [1000, 1000], 'models': []}
    for label, filename in FILES:
        filepath = MODEL_DIR / filename
        try:
            record = inspect_model(label, filepath)
            record['status'] = 'imported_and_rendered'
            report['models'].append(record)
            print(f'GLB_COMPARE_OK {label} {record["bytes"]} bytes')
        except Exception as exc:
            report['models'].append({'label': label, 'source': str(filepath), 'status': 'error', 'error_type': type(exc).__name__, 'error': str(exc)})
            print(f'GLB_COMPARE_ERROR {label}: {type(exc).__name__}: {exc}')
    path = OUT_DIR / 'inspection.json'
    path.write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(f'GLB_COMPARE_REPORT {path}')


if __name__ == '__main__':
    main()
