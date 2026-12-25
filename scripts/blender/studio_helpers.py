"""
Hard-surface bmesh primitives & shading helpers for Yongjin's 3D Cyber-Loft Studio:
  - Unified architectural ground & rug elevation constants (FLOOR_Z, RUG_TOP_Z)
  - N-gon-free beveled boxes, triangulated-cap cylinders, pole-welded lathe profiles
  - Smooth cosine-spaced spheres, seamless 1500R curved monitor shells, ergonomic mouse
  - Double-sided closed botanical leaves and seamless window-cutout architectural walls
  - Area-weighted normals (WeightedNormal modifier) + world-scaled UV0 projection
"""

from __future__ import annotations

import math
import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

# Architectural elevation constants (meters, Blender Z-up)
FLOOR_PLANK_THICKNESS = 0.024
FLOOR_Z = FLOOR_PLANK_THICKNESS  # 0.024 m top of hardwood planks
RUG_THICKNESS = 0.012
RUG_TOP_Z = FLOOR_Z + 0.0015 + RUG_THICKNESS  # 0.0375 m top of woven rug
EMBED = 0.0018  # 1.8 mm clean seating overlap prevents both coplanar Z-fighting and floating gaps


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
    for img in list(bpy.data.images):
        if img.users == 0:
            bpy.data.images.remove(img)
    for ng in list(bpy.data.node_groups):
        if ng.users == 0:
            bpy.data.node_groups.remove(ng)
    for light in list(bpy.data.lights):
        if light.users == 0:
            bpy.data.lights.remove(light)
    for cam in list(bpy.data.cameras):
        if cam.users == 0:
            bpy.data.cameras.remove(cam)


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
    bevel_segs: int = 1,
    parent_xform: Matrix | None = None,
) -> list[bmesh.types.BMVert]:
    res = bmesh.ops.create_cube(bm, size=1.0)
    verts = res["verts"]
    scale_m = Matrix.Diagonal((size[0], size[1], size[2], 1.0))
    xf = _xform(center, rot_deg) @ scale_m
    if parent_xform is not None:
        xf = parent_xform @ xf
    bmesh.ops.transform(bm, matrix=xf, verts=verts)

    faces = list({f for v in verts for f in v.link_faces})
    for f in faces:
        f.material_index = mat_idx

    if bevel > 0.0:
        max_b = min(size[0], size[1], size[2]) * 0.44
        eff_bevel = min(bevel, max_b)
        edges = list({e for f in faces for e in f.edges})
        bres = bmesh.ops.bevel(
            bm,
            geom=edges,
            offset=eff_bevel,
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
    segments: int = 20,
    center: tuple[float, float, float] = (0.0, 0.0, 0.0),
    rot_deg: tuple[float, float, float] = (0.0, 0.0, 0.0),
    mat_idx: int = 0,
    radius2: float | None = None,
    cap_ends: bool = True,
    parent_xform: Matrix | None = None,
) -> None:
    """Creates an N-gon-free cylinder/cone with clean triangulated end-caps."""
    res = bmesh.ops.create_cone(
        bm,
        cap_ends=cap_ends,
        cap_tris=True,
        segments=segments,
        radius1=radius,
        radius2=radius if radius2 is None else radius2,
        depth=depth,
    )
    verts = res["verts"]
    xf = _xform(center, rot_deg)
    if parent_xform is not None:
        xf = parent_xform @ xf
    bmesh.ops.transform(bm, matrix=xf, verts=verts)
    for v in verts:
        for f in v.link_faces:
            f.material_index = mat_idx


def add_torus_ring(
    bm: bmesh.types.BMesh,
    major_r: float,
    minor_r: float,
    maj_seg: int = 24,
    min_seg: int = 10,
    center: tuple[float, float, float] = (0.0, 0.0, 0.0),
    rot_deg: tuple[float, float, float] = (0.0, 0.0, 0.0),
    mat_idx: int = 0,
    arc_fraction: float = 1.0,
    start_angle_deg: float = 0.0,
) -> None:
    """Sweeps a circular cross-section around major_r with triangulated end caps on open arcs."""
    closed = arc_fraction >= 0.999
    steps = maj_seg if closed else max(5, int(maj_seg * arc_fraction) + 1)
    xf = _xform(center, rot_deg)
    a0 = math.radians(start_angle_deg)

    rings: list[list[bmesh.types.BMVert]] = []
    for i in range(steps):
        t = (i / maj_seg) if closed else (i / (steps - 1)) * arc_fraction
        ang = a0 + t * 2.0 * math.pi
        ca, sa = math.cos(ang), math.sin(ang)
        ring: list[bmesh.types.BMVert] = []
        for j in range(min_seg):
            phi = (j / min_seg) * 2.0 * math.pi
            r = major_r + minor_r * math.cos(phi)
            z = minor_r * math.sin(phi)
            ring.append(bm.verts.new(xf @ Vector((r * ca, r * sa, z))))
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
        # Triangulated pole caps avoid N-gons
        for ring_verts, flip in ((rings[0], True), (rings[-1], False)):
            c = sum((v.co for v in ring_verts), Vector()) / len(ring_verts)
            vc = bm.verts.new(c)
            for j in range(min_seg):
                jn = (j + 1) % min_seg
                tri = (ring_verts[jn], ring_verts[j], vc) if flip else (ring_verts[j], ring_verts[jn], vc)
                f = bm.faces.new(tri)
                f.material_index = mat_idx


def add_lathe_profile(
    bm: bmesh.types.BMesh,
    profile_rz: list[tuple[float, float, int]],
    segments: int = 24,
    center: tuple[float, float, float] = (0.0, 0.0, 0.0),
    rot_deg: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> None:
    """
    Revolves a (r, z, mat_idx) polyline around local Z with true pole welding
    when r <= 0.0025 so shells are watertight with zero pinhole boundaries or N-gons.
    """
    xf = _xform(center, rot_deg)
    n_pts = len(profile_rz)
    pole_thresh = 0.0025

    # Build either a single shared pole vertex or a ring of `segments` vertices per profile point
    rows: list[bmesh.types.BMVert | list[bmesh.types.BMVert]] = []
    for r, z, _ in profile_rz:
        if r <= pole_thresh:
            rows.append(bm.verts.new(xf @ Vector((0.0, 0.0, z))))
        else:
            ring: list[bmesh.types.BMVert] = []
            for s in range(segments):
                ang = (2.0 * math.pi * s) / segments
                ring.append(bm.verts.new(xf @ Vector((r * math.cos(ang), r * math.sin(ang), z))))
            rows.append(ring)

    for j in range(n_pts - 1):
        mat_i = profile_rz[j][2]
        r0 = rows[j]
        r1 = rows[j + 1]
        is_p0 = isinstance(r0, bmesh.types.BMVert)
        is_p1 = isinstance(r1, bmesh.types.BMVert)
        if is_p0 and is_p1:
            continue
        for s in range(segments):
            sn = (s + 1) % segments
            if is_p0 and not is_p1:
                assert isinstance(r1, list)
                f = bm.faces.new((r0, r1[sn], r1[s]))
            elif not is_p0 and is_p1:
                assert isinstance(r0, list)
                f = bm.faces.new((r0[s], r0[sn], r1))
            else:
                assert isinstance(r0, list) and isinstance(r1, list)
                f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            f.material_index = mat_i


def add_smooth_sphere(
    bm: bmesh.types.BMesh,
    radius: float,
    center: tuple[float, float, float],
    mat_idx: int,
    segments: int = 24,
    rings: int = 12,
    flatten_bottom_z: float | None = None,
) -> None:
    """Watertight cosine-spaced sphere via welded lathe (ideal for globe lamps & joystick balls)."""
    profile: list[tuple[float, float, int]] = []
    for i in range(rings + 1):
        phi = -0.5 * math.pi + (i / rings) * math.pi
        r = radius * math.cos(phi)
        z = radius * math.sin(phi)
        if flatten_bottom_z is not None and z < flatten_bottom_z:
            continue
        if i == 0 or i == rings:
            r = 0.0
        profile.append((r, z, mat_idx))
    if flatten_bottom_z is not None:
        profile.insert(0, (0.0, flatten_bottom_z, mat_idx))
    add_lathe_profile(bm, profile, segments=segments, center=center)


def add_curved_monitor_housing(
    bm: bmesh.types.BMesh,
    width: float,
    height: float,
    depth: float,
    curve_depth: float,
    bezel_w: float,
    center: tuple[float, float, float],
    segs_x: int = 20,
    mat_body: int = 1,
    mat_bezel: int = 1,
) -> None:
    """
    Builds a single continuous watertight 1500R curved ultrawide monitor shell
    with chamfered rear body and recessed front bezel frame (zero vertical sawtooth seams).
    """
    cx, cy, cz = center
    hh = height * 0.5
    hd = depth * 0.5
    b_ch = 0.004  # crisp outer bevel on top/bottom edges
    inner_hh = hh - bezel_w

    # 2D cross-section in local (y_offset, z_offset) swept along X curve:
    # Closed loop around the housing (10 vertices per column, counter-clockwise when viewed from +X)
    section_yz = [
        (-hd, -hh + b_ch),        # 0: front-bottom chamfer start
        (-hd + b_ch, -hh),        # 1: bottom-front
        (hd - b_ch, -hh),         # 2: bottom-rear
        (hd, -hh + b_ch),         # 3: rear-bottom chamfer
        (hd, hh - b_ch),          # 4: rear-top chamfer
        (hd - b_ch, hh),          # 5: top-rear
        (-hd + b_ch, hh),         # 6: top-front
        (-hd, hh - b_ch),         # 7: front-top chamfer start
        (-hd, inner_hh),          # 8: front bezel top inner lip
        (-hd + 0.003, inner_hh),  # 9: recessed screen bed top
        (-hd + 0.003, -inner_hh), # 10: recessed screen bed bottom
        (-hd, -inner_hh),         # 11: front bezel bottom inner lip
    ]
    n_sec = len(section_yz)

    cols: list[list[bmesh.types.BMVert]] = []
    for i in range(segs_x + 1):
        u = i / segs_x
        s_norm = u - 0.5
        px = cx + s_norm * width
        py = cy - curve_depth * (4.0 * s_norm * s_norm)
        # Tangent angle of parabola y(x) = -4*curve_depth*(x/w)^2
        slope = -8.0 * curve_depth * s_norm / width
        # Local normal pointing toward +Y (rear of monitor)
        nx = -slope
        ny = 1.0
        inv_l = 1.0 / math.hypot(nx, ny)
        nx *= inv_l
        ny *= inv_l

        ring: list[bmesh.types.BMVert] = []
        for ly, lz in section_yz:
            v = bm.verts.new((px + nx * ly, py + ny * ly, cz + lz))
            ring.append(v)
        cols.append(ring)

    # Connect swept quads
    for i in range(segs_x):
        c0 = cols[i]
        c1 = cols[i + 1]
        for j in range(n_sec):
            jn = (j + 1) % n_sec
            f = bm.faces.new((c0[j], c1[j], c1[jn], c0[jn]))
            f.material_index = mat_bezel if j in (7, 8, 9, 10, 11) else mat_body

    # Watertight 5-quad convex decomposition covering all 12 perimeter edges exactly once
    cap_quads = [
        (0, 1, 10, 11),
        (1, 6, 9, 10),
        (6, 7, 8, 9),
        (1, 2, 5, 6),
        (2, 3, 4, 5),
    ]
    for col_verts, flip in ((cols[0], False), (cols[-1], True)):
        for a, b, c, d in cap_quads:
            quad = (col_verts[d], col_verts[c], col_verts[b], col_verts[a]) if flip else (col_verts[a], col_verts[b], col_verts[c], col_verts[d])
            f = bm.faces.new(quad)
            f.material_index = mat_body


def add_ergonomic_mouse(
    bm: bmesh.types.BMesh,
    center: tuple[float, float, float],
    mat_body: int,
    mat_wheel: int,
    rot_z_deg: float = -4.0,
) -> None:
    """Sculpts an elongated ergonomic wireless mouse (~64x118x37 mm) with scroll wheel."""
    length = 0.118
    width = 0.064
    height = 0.036
    xf = _xform(center, (0.0, 0.0, rot_z_deg))

    # Longitudinal cross-sections from rear (-Y) to front (+Y)
    # (y_frac in [-0.5, 0.5], width_scale, height_scale)
    stations = [
        (-0.50, 0.00, 0.16),
        (-0.42, 0.68, 0.58),
        (-0.24, 0.94, 0.95),
        (-0.04, 1.00, 1.00),
        (0.18, 0.92, 0.82),
        (0.38, 0.74, 0.52),
        (0.50, 0.00, 0.14),
    ]
    n_arc = 10  # semi-elliptical dome + flat base
    rows: list[bmesh.types.BMVert | list[bmesh.types.BMVert]] = []

    for yf, ws, hs in stations:
        y = yf * length
        if ws <= 0.01:
            rows.append(bm.verts.new(xf @ Vector((0.0, y, hs * height * 0.45))))
        else:
            rx = width * 0.5 * ws
            rz = height * hs
            ring: list[bmesh.types.BMVert] = []
            # Upper arch from right (+X) over top (+Z) to left (-X), then slight bottom tuck
            for k in range(n_arc):
                ang = (k / (n_arc - 1)) * math.pi  # 0..pi
                x = rx * math.cos(ang)
                z = 0.003 + (rz - 0.003) * (math.sin(ang) ** 0.85)
                ring.append(bm.verts.new(xf @ Vector((x, y, z))))
            # Flat bottom closing edge
            ring.append(bm.verts.new(xf @ Vector((-rx * 0.82, y, 0.0))))
            ring.append(bm.verts.new(xf @ Vector((rx * 0.82, y, 0.0))))
            rows.append(ring)

    ring_len = n_arc + 2
    for i in range(len(rows) - 1):
        r0 = rows[i]
        r1 = rows[i + 1]
        is_p0 = isinstance(r0, bmesh.types.BMVert)
        is_p1 = isinstance(r1, bmesh.types.BMVert)
        for k in range(ring_len):
            kn = (k + 1) % ring_len
            if is_p0 and not is_p1:
                assert isinstance(r1, list)
                f = bm.faces.new((r0, r1[k], r1[kn]))
            elif not is_p0 and is_p1:
                assert isinstance(r0, list)
                f = bm.faces.new((r0[kn], r0[k], r1))
            else:
                assert isinstance(r0, list) and isinstance(r1, list)
                f = bm.faces.new((r0[kn], r0[k], r1[k], r1[kn]))
            f.material_index = mat_body

    # Metallic scroll wheel recessed slightly into front slope
    add_cyl(
        bm,
        0.0075,
        0.006,
        14,
        (0.0, 0.026, 0.026),
        rot_deg=(0.0, 90.0, 0.0),
        mat_idx=mat_wheel,
        parent_xform=xf,
    )


def add_wall_with_window(
    bm: bmesh.types.BMesh,
    x_outer: float,
    x_inner: float,
    y_min: float,
    y_max: float,
    z_min: float,
    z_max: float,
    win_y_min: float,
    win_y_max: float,
    win_z_min: float,
    win_z_max: float,
    mat_idx: int,
) -> None:
    """
    Builds a single seamless architectural wall along X with a clean rectangular
    window cutout (zero horizontal/vertical box-seam grooves across the plaster!).
    """
    # 4 outer perimeter corners + 4 inner cutout corners on each face (x_inner & x_outer)
    def make_ring(x: float) -> tuple[list[bmesh.types.BMVert], list[bmesh.types.BMVert]]:
        outer = [
            bm.verts.new((x, y_min, z_min)),  # 0: BL
            bm.verts.new((x, y_max, z_min)),  # 1: BR
            bm.verts.new((x, y_max, z_max)),  # 2: TR
            bm.verts.new((x, y_min, z_max)),  # 3: TL
        ]
        inner = [
            bm.verts.new((x, win_y_min, win_z_min)),  # 0: BL
            bm.verts.new((x, win_y_max, win_z_min)),  # 1: BR
            bm.verts.new((x, win_y_max, win_z_max)),  # 2: TR
            bm.verts.new((x, win_y_min, win_z_max)),  # 3: TL
        ]
        return outer, inner

    o_in, i_in = make_ring(x_inner)
    o_out, i_out = make_ring(x_outer)

    faces: list[bmesh.types.BMFace] = []
    # 4 mitered quads on inner wall face (+X normal) and outer wall face (-X normal)
    for k in range(4):
        kn = (k + 1) % 4
        faces.append(bm.faces.new((o_in[k], o_in[kn], i_in[kn], i_in[k])))
        faces.append(bm.faces.new((o_out[kn], o_out[k], i_out[k], i_out[kn])))
        # Outer wall perimeter edges (bottom, right, top, left)
        faces.append(bm.faces.new((o_out[k], o_out[kn], o_in[kn], o_in[k])))
        # Inner window reveal jambs (sill, right jamb, header, left jamb)
        faces.append(bm.faces.new((i_in[k], i_in[kn], i_out[kn], i_out[k])))

    for f in faces:
        f.material_index = mat_idx


def add_solid_arched_leaf(
    bm: bmesh.types.BMesh,
    soil_origin: Vector,
    base_pos: tuple[float, float, float],
    yaw_deg: float,
    pitch_deg: float,
    length: float,
    max_width: float,
    stem_mat: int,
    leaf_mat: int,
) -> None:
    """
    Builds a curved petiole stem + closed, solid 2-sided botanical leaf blade
    (~2.5mm center thickness tapering to sharp edges) so Three.js FrontSide never culls it.
    """
    tip_base = Vector(base_pos)
    mid = (soil_origin + tip_base) * 0.5 + Vector((0.0, 0.0, 0.075))
    for seg, (p0, p1) in enumerate(((soil_origin, mid), (mid, tip_base))):
        diff = p1 - p0
        c = (p0 + p1) * 0.5
        q = diff.to_track_quat("Z", "Y").to_euler()
        add_cyl(
            bm,
            0.0075 - seg * 0.0018,
            diff.length + 0.012,
            8,
            (c.x, c.y, c.z),
            rot_deg=(math.degrees(q.x), math.degrees(q.y), math.degrees(q.z)),
            mat_idx=stem_mat,
        )

    xf = (
        Matrix.Translation(base_pos)
        @ Euler((0.0, 0.0, math.radians(yaw_deg)), "XYZ").to_matrix().to_4x4()
        @ Euler((math.radians(pitch_deg), 0.0, 0.0), "XYZ").to_matrix().to_4x4()
    )
    segs = 7
    width_curve = (0.0, 0.55, 0.88, 1.0, 0.92, 0.72, 0.38, 0.0)
    thickness = 0.0032

    # Base pole + intermediate 4-vert diamond cross-sections (left, top-mid, right, bot-mid) + tip pole
    v_base = bm.verts.new(xf @ Vector((0.0, -0.004, 0.0)))
    rings: list[tuple[bmesh.types.BMVert, bmesh.types.BMVert, bmesh.types.BMVert, bmesh.types.BMVert]] = []
    for i in range(1, segs):
        t = i / segs
        y = t * length
        droop_z = -0.15 * length * (t ** 2.0) + 0.045 * length * math.sin(t * math.pi)
        hw = max_width * 0.5 * width_curve[i]
        v_fold = hw * 0.16
        th = thickness * (1.0 - 0.55 * t)
        vl = bm.verts.new(xf @ Vector((-hw, y, droop_z + v_fold)))
        vt = bm.verts.new(xf @ Vector((0.0, y, droop_z + th * 0.6)))
        vr = bm.verts.new(xf @ Vector((hw, y, droop_z + v_fold)))
        vb = bm.verts.new(xf @ Vector((0.0, y, droop_z - th)))
        rings.append((vl, vt, vr, vb))

    tip_droop = -0.15 * length
    v_tip = bm.verts.new(xf @ Vector((0.0, length, tip_droop)))

    # Base fan (4 triangles)
    r_first = rings[0]
    for k in range(4):
        kn = (k + 1) % 4
        f = bm.faces.new((v_base, r_first[k], r_first[kn]))
        f.material_index = leaf_mat

    # Body quads (4 per segment)
    for i in range(len(rings) - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        for k in range(4):
            kn = (k + 1) % 4
            f = bm.faces.new((r0[k], r1[k], r1[kn], r0[kn]))
            f.material_index = leaf_mat

    # Tip fan (4 triangles)
    r_last = rings[-1]
    for k in range(4):
        kn = (k + 1) % 4
        f = bm.faces.new((r_last[k], v_tip, r_last[kn]))
        f.material_index = leaf_mat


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
        y = -curve_depth * (4.0 * (u - 0.5) ** 2)
        vb = bm.verts.new((x, y, -height * 0.5))
        vt = bm.verts.new((x, y, height * 0.5))
        grid.append((vb, vt, u))

    for i in range(cols):
        vb0, vt0, u0 = grid[i]
        vb1, vt1, u1 = grid[i + 1]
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
    smooth_angle_deg: float = 38.0,
    uv_scale: float = 1.0,
    weighted_normals: bool = True,
) -> bpy.types.Object:
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)

    # Ensure zero N-gons remain anywhere (triangulate any face with > 4 verts)
    ngons = [f for f in bm.faces if len(f.verts) > 4]
    if ngons:
        bmesh.ops.triangulate(bm, faces=ngons)

    # Clean world-scaled box-projected UV0 (`UVMap`) for seamless tileable PBR grain
    uv_layer = bm.loops.layers.uv.get("UVMap") or bm.loops.layers.uv.new("UVMap")
    for face in bm.faces:
        n = face.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in face.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x * uv_scale, co.y * uv_scale
            elif ax >= ay:
                u, v = co.y * uv_scale, co.z * uv_scale
            else:
                u, v = co.x * uv_scale, co.z * uv_scale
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

    if weighted_normals:
        wn = obj.modifiers.new(name="WeightedNormal", type="WEIGHTED_NORMAL")
        wn.mode = "FACE_AREA"
        wn.weight = 50
        wn.keep_sharp = True

    return obj
