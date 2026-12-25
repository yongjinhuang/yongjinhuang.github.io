"""
High-detail bmesh & PBR helpers for sculpting Yongjin's 3D Cyber-Loft Studio:
  - Beveled boxes, cylinders, torus rings (halo fans, coiled cables, mug handles)
  - Lathe / Spin profiles (concave speaker cones, ceramic planters, lampshades, mugs)
  - Curved 1500R ultrawide screen & flat 0..1 UV canvas quads (window sky, poster, arcade CRT)
"""

from __future__ import annotations

import math
import bmesh
import bpy
from mathutils import Euler, Matrix, Vector


def clear_scene() -> None:
    if bpy.context.active_object and bpy.context.active_object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")

    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in list(bpy.data.meshes):
        if mesh.users == 0:
            bpy.data.meshes.remove(mesh)
    for mat in list(bpy.data.materials):
        if mat.users == 0:
            bpy.data.materials.remove(mat)
    for light in list(bpy.data.lights):
        if light.users == 0:
            bpy.data.lights.remove(light)
    for cam in list(bpy.data.cameras):
        if cam.users == 0:
            bpy.data.cameras.remove(cam)


def set_bsdf_input(
    bsdf: bpy.types.Node, candidates: tuple[str, ...], value
) -> None:
    for name in candidates:
        sock = bsdf.inputs.get(name)
        if sock is not None:
            sock.default_value = value
            return


def make_mat(
    name: str,
    color: tuple[float, float, float, float],
    *,
    metallic: float = 0.0,
    roughness: float = 0.5,
    emission: tuple[float, float, float, float] | None = None,
    emission_strength: float = 0.0,
    alpha: float = 1.0,
) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    set_bsdf_input(bsdf, ("Base Color",), color)
    set_bsdf_input(bsdf, ("Metallic",), metallic)
    set_bsdf_input(bsdf, ("Roughness",), roughness)
    set_bsdf_input(bsdf, ("Alpha",), alpha)
    if alpha < 1.0 and hasattr(mat, "surface_render_method"):
        mat.surface_render_method = "BLENDED"
    if emission is not None and emission_strength > 0.0:
        set_bsdf_input(bsdf, ("Emission Color", "Emission"), emission)
        set_bsdf_input(bsdf, ("Emission Strength",), emission_strength)
    mat.diffuse_color = color
    return mat


def _xform(
    center: tuple[float, float, float], rot_deg: tuple[float, float, float]
) -> Matrix:
    rot_m = Euler(
        (
            math.radians(rot_deg[0]),
            math.radians(rot_deg[1]),
            math.radians(rot_deg[2]),
        ),
        "XYZ",
    ).to_matrix().to_4x4()
    return Matrix.Translation(center) @ rot_m


def add_box(
    bm: bmesh.types.BMesh,
    size: tuple[float, float, float],
    center: tuple[float, float, float] = (0.0, 0.0, 0.0),
    rot_deg: tuple[float, float, float] = (0.0, 0.0, 0.0),
    mat_idx: int = 0,
    bevel: float = 0.0,
    bevel_segs: int = 2,
) -> list[bmesh.types.BMVert]:
    res = bmesh.ops.create_cube(bm, size=1.0)
    verts = res["verts"]
    scale_m = Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    bmesh.ops.transform(bm, matrix=_xform(center, rot_deg) @ scale_m, verts=verts)

    faces = list({f for v in verts for f in v.link_faces})
    for f in faces:
        f.material_index = mat_idx

    if bevel > 0.0:
        edges = list({e for f in faces for e in f.edges})
        bres = bmesh.ops.bevel(
            bm,
            geom=edges,
            offset=bevel,
            segments=bevel_segs,
            profile=0.55,
            affect="EDGES",
            clamp_overlap=True,
        )
        for f in bres.get("faces", []):
            f.material_index = mat_idx
    return verts


def add_cyl(
    bm: bmesh.types.BMesh,
    radius: float,
    depth: float,
    segments: int = 24,
    center: tuple[float, float, float] = (0.0, 0.0, 0.0),
    rot_deg: tuple[float, float, float] = (0.0, 0.0, 0.0),
    mat_idx: int = 0,
    radius2: float | None = None,
) -> None:
    res = bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segments,
        radius1=radius,
        radius2=radius if radius2 is None else radius2,
        depth=depth,
    )
    verts = res["verts"]
    bmesh.ops.transform(bm, matrix=_xform(center, rot_deg), verts=verts)
    for v in verts:
        for f in v.link_faces:
            f.material_index = mat_idx


def add_torus_ring(
    bm: bmesh.types.BMesh,
    major_r: float,
    minor_r: float,
    maj_seg: int = 28,
    min_seg: int = 12,
    center: tuple[float, float, float] = (0.0, 0.0, 0.0),
    rot_deg: tuple[float, float, float] = (0.0, 0.0, 0.0),
    mat_idx: int = 0,
    arc_fraction: float = 1.0,
) -> None:
    """Sweeps a circular cross-section around major_r (supports partial arcs for handles/cables)."""
    closed = arc_fraction >= 0.999
    steps = maj_seg if closed else max(4, int(maj_seg * arc_fraction) + 1)
    xf = _xform(center, rot_deg)

    rings: list[list[bmesh.types.BMVert]] = []
    for i in range(steps):
        t = (i / maj_seg) if closed else (i / (steps - 1)) * arc_fraction
        ang = t * 2.0 * math.pi
        ca, sa = math.cos(ang), math.sin(ang)
        ring: list[bmesh.types.BMVert] = []
        for j in range(min_seg):
            phi = (j / min_seg) * 2.0 * math.pi
            r = major_r + minor_r * math.cos(phi)
            z = minor_r * math.sin(phi)
            p = xf @ Vector((r * ca, r * sa, z))
            ring.append(bm.verts.new(p))
        rings.append(ring)

    pair_count = steps if closed else steps - 1
    for i in range(pair_count):
        r0 = rings[i]
        r1 = rings[(i + 1) % steps]
        for j in range(min_seg):
            jn = (j + 1) % min_seg
            f = bm.faces.new((r0[j], r1[j], r1[jn], r0[jn]))
            f.material_index = mat_idx

    if not closed:
        f_start = bm.faces.new(list(reversed(rings[0])))
        f_end = bm.faces.new(rings[-1])
        f_start.material_index = mat_idx
        f_end.material_index = mat_idx


def add_lathe_profile(
    bm: bmesh.types.BMesh,
    profile_rz: list[tuple[float, float, int]],
    segments: int = 28,
    center: tuple[float, float, float] = (0.0, 0.0, 0.0),
    rot_deg: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> None:
    """
    Revolves an open or closed (r, z, mat_idx) polyline around local Z.
    Points with r == 0 are welded cleanly at the pole.
    """
    xf = _xform(center, rot_deg)
    rings: list[list[bmesh.types.BMVert]] = []

    for s in range(segments):
        ang = (2.0 * math.pi * s) / segments
        ca, sa = math.cos(ang), math.sin(ang)
        col: list[bmesh.types.BMVert] = []
        for r, z, _ in profile_rz:
            rr = max(0.0008, r)
            col.append(bm.verts.new(xf @ Vector((rr * ca, rr * sa, z))))
        rings.append(col)

    for s in range(segments):
        c0 = rings[s]
        c1 = rings[(s + 1) % segments]
        for j in range(len(profile_rz) - 1):
            mat_i = profile_rz[j][2]
            f = bm.faces.new((c0[j], c1[j], c1[j + 1], c0[j + 1]))
            f.material_index = mat_i


def build_uv_screen_object(
    name: str,
    width: float,
    height: float,
    material: bpy.types.Material,
    parent: bpy.types.Object,
    location: tuple[float, float, float],
    rot_deg: tuple[float, float, float] = (0.0, 0.0, 0.0),
    curve_depth: float = 0.0,
    segs_x: int = 1,
) -> bpy.types.Object:
    """
    Builds a crisp 0..1 UV-mapped display surface facing -Y in local Blender space
    (with optional 1500R horizontal curvature `curve_depth > 0`).
    """
    bm = bmesh.new()
    uv_l = bm.loops.layers.uv.new("UVMap")
    cols = max(1, segs_x)

    grid: list[tuple[bmesh.types.BMVert, bmesh.types.BMVert, float]] = []
    for i in range(cols + 1):
        u = i / cols
        x = (u - 0.5) * width
        # Parabolic 1500R curve: edges come slightly forward (-Y) toward viewer
        y = -curve_depth * (4.0 * (u - 0.5) ** 2)
        vb = bm.verts.new((x, y, -height * 0.5))
        vt = bm.verts.new((x, y, height * 0.5))
        grid.append((vb, vt, u))

    for i in range(cols):
        vb0, vt0, u0 = grid[i]
        vb1, vt1, u1 = grid[i + 1]
        # Winding (vb0, vb1, vt1, vt0) has normal pointing strictly toward -Y (viewer)!
        f = bm.faces.new((vb0, vb1, vt1, vt0))
        f.smooth = cols > 1
        f.loops[0][uv_l].uv = (u0, 0.0)
        f.loops[1][uv_l].uv = (u1, 0.0)
        f.loops[2][uv_l].uv = (u1, 1.0)
        f.loops[3][uv_l].uv = (u0, 1.0)

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(material)

    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(
        (
            math.radians(rot_deg[0]),
            math.radians(rot_deg[1]),
            math.radians(rot_deg[2]),
        ),
        "XYZ",
    )
    bpy.context.collection.objects.link(obj)
    obj.parent = parent
    return obj


def finish_object(
    bm: bmesh.types.BMesh,
    name: str,
    materials: list[bpy.types.Material],
    parent: bpy.types.Object | None = None,
    location: tuple[float, float, float] = (0.0, 0.0, 0.0),
    smooth_angle_deg: float = 34.0,
) -> bpy.types.Object:
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    has_existing_uv = len(bm.loops.layers.uv) > 0
    uv_layer = bm.loops.layers.uv.verify()
    for face in bm.faces:
        if not has_existing_uv:
            n = face.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for loop in face.loops:
                co = loop.vert.co
                if az >= ax and az >= ay:
                    u, v = co.x * 0.25 + 0.5, co.y * 0.25 + 0.5
                elif ax >= ay:
                    u, v = co.y * 0.25 + 0.5, co.z * 0.25 + 0.5
                else:
                    u, v = co.x * 0.25 + 0.5, co.z * 0.25 + 0.5
                loop[uv_layer].uv = (u, v)
        face.smooth = True

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    if hasattr(mesh, "set_sharp_from_angle"):
        mesh.set_sharp_from_angle(angle=math.radians(smooth_angle_deg))

    for m in materials:
        mesh.materials.append(m)

    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(location)
    bpy.context.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj
