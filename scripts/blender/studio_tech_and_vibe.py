"""
High-detail sculptural props for Yongjin's 3D Cyber-Loft Studio:
  - Zone_ServerRack  : Custom AI Compute Rack (finned GPU blades, coolant loops, RGB halo turbine fans)
  - Zone_VinylGaming : Tambour Credenza, Technics Turntable w/ hinged dust cover, Concave Studio Monitors,
                       6 Wall EQ Bars, and Bartop Retro Arcade w/ live `Arcade_Screen` UV quad
  - Zone_TrophyShelf : Framed `Poster_Art` UV print, Glass Globe Lamp, Broadcast Mic, Books &
                       Fluted Planter with curved organic botanical leaves
"""

from __future__ import annotations

import math
import bmesh
import bpy
from mathutils import Euler, Matrix, Vector
from studio_helpers import (
    add_box,
    add_cyl,
    add_lathe_profile,
    add_torus_ring,
    build_uv_screen_object,
    finish_object,
)


def _add_arched_leaf(
    bm: bmesh.types.BMesh,
    base_pos: tuple[float, float, float],
    yaw_deg: float,
    pitch_deg: float,
    length: float,
    max_width: float,
    stem_mat: int,
    leaf_mat: int,
) -> None:
    """Builds a graceful curved stem + multi-segment arched, tapered botanical leaf blade."""
    rad = math.radians(yaw_deg)
    # Curved petiole stem from soil center (-0.18, -0.05, 0.38) up to base_pos
    soil = Vector((-0.18, -0.05, 0.38))
    tip_base = Vector(base_pos)
    mid = (soil + tip_base) * 0.5 + Vector((0.0, 0.0, 0.08))
    for seg, (p0, p1) in enumerate(((soil, mid), (mid, tip_base))):
        diff = p1 - p0
        c = (p0 + p1) * 0.5
        q = diff.to_track_quat("Z", "Y").to_euler()
        add_cyl(
            bm,
            0.0075 - seg * 0.0015,
            diff.length + 0.01,
            8,
            (c.x, c.y, c.z),
            rot_deg=(math.degrees(q.x), math.degrees(q.y), math.degrees(q.z)),
            mat_idx=stem_mat,
        )

    # Tapered 6-segment arched leaf blade with gentle V-fold along midrib
    xf = (
        Matrix.Translation(base_pos)
        @ Euler((0.0, 0.0, rad), "XYZ").to_matrix().to_4x4()
        @ Euler((math.radians(pitch_deg), 0.0, 0.0), "XYZ").to_matrix().to_4x4()
    )
    segs = 6
    width_curve = (0.28, 0.82, 1.0, 0.90, 0.58, 0.22, 0.02)
    rings: list[tuple[bmesh.types.BMVert, bmesh.types.BMVert, bmesh.types.BMVert]] = []
    for i in range(segs + 1):
        t = i / segs
        y = t * length
        # Graceful downward droop toward leaf tip
        droop_z = -0.14 * length * (t**2.1) + 0.04 * length * math.sin(t * math.pi)
        hw = max_width * 0.5 * width_curve[i]
        v_fold = hw * 0.16
        vl = bm.verts.new(xf @ Vector((-hw, y, droop_z + v_fold)))
        vm = bm.verts.new(xf @ Vector((0.0, y, droop_z)))
        vr = bm.verts.new(xf @ Vector((hw, y, droop_z + v_fold)))
        rings.append((vl, vm, vr))

    for i in range(segs):
        l0, m0, r0 = rings[i]
        l1, m1, r1 = rings[i + 1]
        fa = bm.faces.new((l0, m0, m1, l1))
        fb = bm.faces.new((m0, r0, r1, m1))
        fa.material_index = leaf_mat
        fb.material_index = leaf_mat


def build_ai_server_rack_zone(
    root: bpy.types.Object, mats: dict[str, bpy.types.Material]
) -> bpy.types.Object:
    zone = bpy.data.objects.new("Zone_ServerRack", None)
    zone.location = (1.50, 1.40, 0.0)
    zone.rotation_euler.z = math.radians(-18.0)
    bpy.context.collection.objects.link(zone)
    zone.parent = root

    bm = bmesh.new()
    # Materials: 0: dark_metal, 1: silver_metal, 2: accent_glow, 3: ceramic_cream
    # Chamfered aluminum frame cabinet (0.76 W x 0.66 D x 1.86 H)
    add_box(bm, (0.76, 0.66, 0.055), (0.0, 0.0, 0.028), mat_idx=0, bevel=0.010)
    add_box(bm, (0.76, 0.66, 0.048), (0.0, 0.0, 1.836), mat_idx=0, bevel=0.010)
    add_box(bm, (0.72, 0.04, 1.76), (0.0, 0.305, 0.93), mat_idx=0)
    add_box(bm, (0.042, 0.64, 1.76), (-0.358, 0.0, 0.93), mat_idx=0, bevel=0.005)
    add_box(bm, (0.042, 0.64, 1.76), (0.358, 0.0, 0.93), mat_idx=0, bevel=0.005)
    # Brushed silver inner rack mounting rails
    for rx in (-0.315, 0.315):
        add_box(bm, (0.022, 0.024, 1.70), (rx, -0.26, 0.93), mat_idx=1)

    # Subtle top telemetry LED accent hairline
    add_box(bm, (0.56, 0.012, 0.010), (0.0, -0.30, 1.765), mat_idx=2)

    # Twin hardline liquid-cooling distribution manifolds + elbow fittings
    for tx in (-0.265, 0.265):
        add_cyl(bm, 0.011, 1.46, 14, (tx, -0.19, 0.98), mat_idx=2)
        for bz in (1.44, 1.06, 0.68):
            add_cyl(bm, 0.016, 0.024, 14, (tx, -0.19, bz), mat_idx=1)

    # 3 Detailed Multi-Fin GPU / AI Compute Nodes
    for bi, bz in enumerate((1.44, 1.06, 0.68)):
        # Main 4U chassis + dark anodized faceplate
        add_box(bm, (0.60, 0.52, 0.23), (0.0, 0.02, bz), mat_idx=1, bevel=0.006)
        add_box(bm, (0.57, 0.026, 0.195), (0.0, -0.252, bz), mat_idx=0, bevel=0.004)
        # Milled pull handles
        for hx in (-0.292, 0.292):
            add_torus_ring(
                bm,
                0.036,
                0.006,
                16,
                8,
                (hx, -0.265, bz),
                rot_deg=(0.0, 90.0, 0.0),
                mat_idx=1,
                arc_fraction=0.5,
            )
        # 12 precision aluminum heatsink fins across right half of blade
        for fin in range(10):
            fx = -0.02 + fin * 0.024
            add_box(bm, (0.007, 0.022, 0.13), (fx, -0.266, bz - 0.01), mat_idx=1)
        # Subtle status OLED bar + 3 pinpoint activity LEDs (refined, NOT giant blobs!)
        add_box(bm, (0.16, 0.008, 0.010), (-0.16, -0.268, bz + 0.055), mat_idx=2)
        for led in range(3):
            add_cyl(
                bm,
                0.005,
                0.008,
                10,
                (-0.22 + led * 0.024, -0.268, bz - 0.045),
                rot_deg=(90.0, 0.0, 0.0),
                mat_idx=2 if (led + bi) % 2 == 0 else 3,
            )

    # Bottom PSU / Cooling Shroud + 3 Outer RGB Halo Rings (thin glowing rings, dark interior!)
    add_box(bm, (0.60, 0.54, 0.26), (0.0, 0.02, 0.25), mat_idx=0, bevel=0.006)
    for fx in (-0.185, 0.0, 0.185):
        # Dark fan shroud recess + thin glowing halo ring!
        add_cyl(bm, 0.074, 0.014, 24, (fx, -0.256, 0.25), rot_deg=(90.0, 0.0, 0.0), mat_idx=0)
        add_torus_ring(
            bm,
            0.074,
            0.005,
            28,
            8,
            (fx, -0.266, 0.25),
            rot_deg=(90.0, 0.0, 0.0),
            mat_idx=2,
        )

    finish_object(
        bm,
        "Server_Rack_Body",
        [
            mats["dark_metal"],
            mats["silver_metal"],
            mats["accent_glow"],
            mats["ceramic_cream"],
        ],
        parent=zone,
    )

    # 3 Dark Turbine Impellers (`Anim_Rack_Fan_0..2`) inside the halo rings!
    for fi, fx in enumerate((-0.185, 0.0, 0.185)):
        bm_fan = bmesh.new()
        add_cyl(bm_fan, 0.022, 0.018, 18, (0.0, 0.0, 0.0), rot_deg=(90.0, 0.0, 0.0), mat_idx=1)
        for blade in range(7):
            ba = (360.0 / 7.0) * blade
            rad = math.radians(ba)
            add_box(
                bm_fan,
                (0.046, 0.004, 0.016),
                (0.040 * math.cos(rad), 0.0, 0.040 * math.sin(rad)),
                rot_deg=(28.0, -ba, 0.0),
                mat_idx=0,
                bevel=0.001,
            )
        finish_object(
            bm_fan,
            f"Anim_Rack_Fan_{fi}",
            [mats["dark_metal"], mats["silver_metal"]],
            parent=zone,
            location=(fx, -0.262, 0.25),
        )

    bm_door = bmesh.new()
    add_box(bm_door, (0.65, 0.012, 1.68), (0.0, -0.315, 0.93), mat_idx=0)
    finish_object(bm_door, "Server_Rack_Glass", [mats["glass"]], parent=zone)
    return zone


def build_vinyl_and_gaming_zone(
    root: bpy.types.Object, mats: dict[str, bpy.types.Material]
) -> bpy.types.Object:
    zone = bpy.data.objects.new("Zone_VinylGaming", None)
    zone.location = (-1.56, -0.76, 0.0)
    zone.rotation_euler.z = math.radians(90.0)
    bpy.context.collection.objects.link(zone)
    zone.parent = root

    bm = bmesh.new()
    # Materials:
    # 0: walnut_wood, 1: walnut_dark, 2: dark_metal, 3: silver_metal, 4: accent_glow, 5: ceramic_cream
    # Mid-Century Slatted Tambour Credenza + Tapered Turned Wooden Legs
    add_box(bm, (1.48, 0.46, 0.42), (0.0, 0.02, 0.38), mat_idx=0, bevel=0.012)
    add_box(bm, (0.60, 0.14, 0.32), (-0.35, -0.16, 0.38), mat_idx=2)  # Open left record cubby
    # Slatted vertical tambour door strips across right half of credenza!
    for sl in range(16):
        sx = 0.02 + sl * 0.042
        add_box(
            bm,
            (0.032, 0.016, 0.34),
            (sx, -0.214, 0.38),
            mat_idx=1 if sl % 2 == 0 else 0,
            bevel=0.003,
        )
    # Tapered mid-century angled legs with brass ferrules
    for lx in (-0.62, 0.62):
        for ly in (-0.16, 0.18):
            add_cyl(bm, 0.014, 0.18, 14, (lx, ly, 0.09), mat_idx=1, radius2=0.022)
            add_cyl(bm, 0.015, 0.035, 14, (lx, ly, 0.018), mat_idx=3)

    # Multi-colored Vinyl Jacket Spines in left cubby
    sleeve_mats = (5, 4, 3, 5, 2, 4, 5, 3, 5, 4, 2, 5, 3, 5)
    for v, sm in enumerate(sleeve_mats):
        vx = -0.58 + v * 0.034
        add_box(
            bm,
            (0.015, 0.26, 0.285),
            (vx, -0.12, 0.37),
            rot_deg=(0.0, (v % 4 - 1.5) * 3.2, 0.0),
            mat_idx=sm,
            bevel=0.002,
        )

    # Technics SL-1200 Direct-Drive Turntable Deck (-0.22, 0.01, 0.615)
    add_box(bm, (0.45, 0.35, 0.046), (-0.22, 0.01, 0.613), mat_idx=2, bevel=0.008)
    for fx in (-0.40, -0.04):
        for fy in (-0.13, 0.15):
            add_cyl(bm, 0.020, 0.014, 14, (fx, fy, 0.592), mat_idx=3)
    # Gimbal tonearm base + counterweight + curved tonearm tube + cartridge + start/stop button + pitch fader
    add_cyl(bm, 0.032, 0.028, 20, (-0.055, 0.105, 0.646), mat_idx=3)
    add_cyl(bm, 0.014, 0.028, 16, (-0.045, 0.152, 0.658), rot_deg=(90.0, 0.0, 14.0), mat_idx=2)
    add_cyl(bm, 0.0045, 0.21, 12, (-0.092, 0.015, 0.660), rot_deg=(90.0, 0.0, 22.0), mat_idx=3)
    add_box(bm, (0.016, 0.028, 0.010), (-0.132, -0.075, 0.658), rot_deg=(0.0, 0.0, 28.0), mat_idx=4, bevel=0.002)
    add_box(bm, (0.028, 0.022, 0.006), (-0.405, -0.125, 0.638), mat_idx=3)  # Start/Stop button
    add_cyl(bm, 0.007, 0.022, 12, (-0.41, -0.085, 0.646), rot_deg=(20.0, 0.0, 0.0), mat_idx=4)  # Strobe target light
    add_box(bm, (0.022, 0.088, 0.005), (-0.035, -0.085, 0.638), mat_idx=3)  # Pitch fader slot

    # Twin Yamaha-HS-style Acoustic Studio Monitors with Concave White Cones!
    for sx in (-0.57, 0.13):
        # Angled isolation foam pad + matte black cabinet
        add_box(bm, (0.175, 0.20, 0.022), (sx, 0.04, 0.60), mat_idx=2, bevel=0.004)
        add_box(bm, (0.175, 0.195, 0.275), (sx, 0.04, 0.748), mat_idx=2, bevel=0.010)
        # Concave lathed white woofer cone + dark surround ring + center dust cap!
        add_lathe_profile(
            bm,
            [
                (0.062, 0.0, 2),
                (0.056, 0.004, 5),
                (0.022, -0.018, 5),
                (0.018, -0.010, 2),
                (0.002, -0.008, 2),
            ],
            28,
            (sx, -0.058, 0.705),
            rot_deg=(90.0, 0.0, 0.0),
        )
        # Waveguide tweeter
        add_lathe_profile(
            bm,
            [(0.028, 0.0, 2), (0.012, -0.008, 3), (0.002, -0.004, 3)],
            20,
            (sx, -0.058, 0.822),
            rot_deg=(90.0, 0.0, 0.0),
        )

    # Sculpted Bartop Retro Arcade Cabinet (+0.46, 0.03, 0.59)
    # Flared arcade side cheeks + recessed screen hood + marquee + control deck
    for side_x in (0.30, 0.62):
        add_box(bm, (0.024, 0.32, 0.44), (side_x, 0.03, 0.81), mat_idx=2, bevel=0.008)
        add_box(bm, (0.006, 0.012, 0.41), (side_x, -0.128, 0.81), mat_idx=4)  # Crisp front T-molding edge!
    add_box(bm, (0.30, 0.28, 0.41), (0.46, 0.05, 0.805), mat_idx=2, bevel=0.006)
    add_box(bm, (0.296, 0.035, 0.068), (0.46, -0.105, 0.99), rot_deg=(-8.0, 0.0, 0.0), mat_idx=4, bevel=0.004)  # Marquee
    # Angled arcade control panel + chrome joystick + 6 tactile buttons
    add_box(bm, (0.296, 0.14, 0.032), (0.46, -0.125, 0.665), rot_deg=(12.0, 0.0, 0.0), mat_idx=1, bevel=0.005)
    add_cyl(bm, 0.016, 0.004, 16, (0.385, -0.125, 0.684), mat_idx=2)  # Dust washer
    add_cyl(bm, 0.004, 0.038, 10, (0.385, -0.125, 0.702), mat_idx=3)
    add_lathe_profile(
        bm,
        [(0.001, -0.014, 4), (0.014, 0.0, 4), (0.001, 0.014, 4)],
        16,
        (0.385, -0.125, 0.724),
    )
    for btn in range(6):
        bx = 0.455 + (btn % 3) * 0.028
        by = -0.112 - (btn // 3) * 0.026
        add_cyl(bm, 0.009, 0.012, 12, (bx, by, 0.686), rot_deg=(12.0, 0.0, 0.0), mat_idx=4 if btn < 2 else 5)

    finish_object(
        bm,
        "Vinyl_Gaming_Credenza",
        [
            mats["walnut_wood"],
            mats["walnut_dark"],
            mats["dark_metal"],
            mats["silver_metal"],
            mats["accent_glow"],
            mats["ceramic_cream"],
        ],
        parent=zone,
    )

    # Hinged Smoked-Acrylic Turntable Dust Cover (propped open at 36°!)
    bm_cov = bmesh.new()
    add_box(bm_cov, (0.44, 0.34, 0.048), (0.0, -0.16, 0.024), bevel=0.006)
    cov_obj = finish_object(
        bm_cov,
        "Turntable_Dust_Cover",
        [mats["glass"]],
        parent=zone,
        location=(-0.22, 0.175, 0.638),
    )
    cov_obj.rotation_euler.x = math.radians(-34.0)

    # Live Animated Retro Pixel-Art CRT Screen inside Arcade Cabinet (`Arcade_Screen`)
    build_uv_screen_object(
        "Arcade_Screen",
        width=0.265,
        height=0.205,
        material=mats["screen_glow"],
        parent=zone,
        location=(0.46, -0.092, 0.835),
        rot_deg=(18.0, 0.0, 0.0),
        curve_depth=0.012,
        segs_x=6,
    )

    # Spinning Vinyl Platter + Grooved LP (`Anim_Vinyl_Platter`)
    bm_lp = bmesh.new()
    add_lathe_profile(
        bm_lp,
        [
            (0.152, 0.0, 0),
            (0.146, 0.012, 0),
            (0.142, 0.012, 1),
            (0.052, 0.015, 1),
            (0.050, 0.016, 2),
            (0.005, 0.016, 2),
        ],
        44,
    )
    add_box(bm_lp, (0.082, 0.010, 0.004), (0.0, 0.0, 0.0165), mat_idx=3)  # Label graphic bar
    add_cyl(bm_lp, 0.004, 0.024, 12, (0.0, 0.0, 0.018), mat_idx=0)
    finish_object(
        bm_lp,
        "Anim_Vinyl_Platter",
        [
            mats["silver_metal"],
            mats["dark_metal"],
            mats["accent_glow"],
            mats["ceramic_cream"],
        ],
        parent=zone,
        location=(-0.255, 0.0, 0.636),
    )

    # 6 Sleek Audio EQ Visualizer Bars mounted above credenza (`Anim_EQ_Bar_0..5`)
    for ei in range(6):
        bm_eq = bmesh.new()
        add_box(bm_eq, (0.026, 0.016, 0.18), (0.0, 0.0, 0.09), mat_idx=0, bevel=0.004)
        finish_object(
            bm_eq,
            f"Anim_EQ_Bar_{ei}",
            [mats["accent_glow"]],
            parent=zone,
            location=(-0.36 + ei * 0.052, 0.14, 0.62),
        )

    return zone


def build_trophy_and_greenery_zone(
    root: bpy.types.Object, mats: dict[str, bpy.types.Material]
) -> bpy.types.Object:
    deco_group = bpy.data.objects.new("Zone_TrophyShelf", None)
    deco_group.location = (-1.42, 1.62, 0.0)
    bpy.context.collection.objects.link(deco_group)
    deco_group.parent = root

    bm = bmesh.new()
    # Materials:
    # 0: walnut_wood, 1: dark_metal, 2: silver_metal, 3: accent_glow,
    # 4: plant_green, 5: plant_deep, 6: ceramic_cream, 7: warm_lamp
    for sz in (1.42, 1.86):
        add_box(bm, (0.88, 0.24, 0.030), (0.0, 0.22, sz), mat_idx=0, bevel=0.006)
        add_box(bm, (0.78, 0.012, 0.008), (0.0, 0.31, sz - 0.017), mat_idx=7)

    # Framed Gallery Poster Bezel on Top Shelf (-0.17, 0.23, 2.07)
    add_box(
        bm,
        (0.30, 0.024, 0.38),
        (-0.17, 0.23, 2.06),
        rot_deg=(-7.0, 0.0, 0.0),
        mat_idx=1,
        bevel=0.005,
    )

    # Warm Glowing Glass Globe Lamp + Sculpted Studio Condenser Mic on Top Shelf
    add_cyl(bm, 0.042, 0.022, 20, (0.24, 0.21, 1.886), mat_idx=0)
    add_lathe_profile(
        bm,
        [(0.022, 0.0, 7), (0.062, 0.055, 7), (0.048, 0.105, 7), (0.002, 0.122, 7)],
        24,
        (0.24, 0.21, 1.896),
    )
    # Broadcast mic trophy on lower shelf right
    add_cyl(bm, 0.044, 0.016, 20, (0.22, 0.20, 1.443), mat_idx=1)
    add_cyl(bm, 0.008, 0.11, 12, (0.22, 0.20, 1.50), mat_idx=2)
    add_torus_ring(bm, 0.034, 0.004, 20, 8, (0.22, 0.20, 1.58), rot_deg=(75.0, 0.0, 0.0), mat_idx=1, arc_fraction=0.55)
    add_cyl(bm, 0.022, 0.072, 18, (0.22, 0.20, 1.59), rot_deg=(16.0, 0.0, 0.0), mat_idx=2)

    # Multi-tone Art & Architecture Books with Spine Bands on Lower Shelf
    book_mats = (1, 6, 3, 1, 2, 6, 0, 1)
    for bk, bm_i in enumerate(book_mats):
        bx = -0.30 + bk * 0.038
        bh = 0.21 + (bk % 3) * 0.026
        tilt = -6.0 if bk == 7 else 0.0
        add_box(
            bm,
            (0.032, 0.165, bh),
            (bx + (0.02 if bk == 7 else 0.0), 0.21, 1.435 + bh * 0.5),
            rot_deg=(0.0, tilt, 0.0),
            mat_idx=bm_i,
            bevel=0.003,
        )

    # Lathed Fluted Ceramic Planter on Mid-Century Wooden Stand (-0.18, -0.05)
    for stand_a in (30.0, 150.0, 270.0):
        sr = math.radians(stand_a)
        add_cyl(
            bm,
            0.016,
            0.34,
            12,
            (-0.18 + 0.185 * math.cos(sr), -0.05 + 0.185 * math.sin(sr), 0.17),
            mat_idx=0,
        )
    add_lathe_profile(
        bm,
        [
            (0.002, 0.08, 6),
            (0.145, 0.08, 6),
            (0.188, 0.16, 6),
            (0.192, 0.39, 6),
            (0.176, 0.40, 6),
            (0.172, 0.37, 0),  # Rich dark soil inside rim
            (0.002, 0.37, 0),
        ],
        32,
        (-0.18, -0.05, 0.0),
    )

    # 9 Organic Curved Botanical Monstera/Ficus Leaves (two-tone lush foliage!)
    leaves_spec = [
        ((-0.18, -0.18, 0.62), -85.0, 32.0, 0.30, 0.19, 4),
        ((-0.04, -0.06, 0.68), -12.0, 28.0, 0.32, 0.20, 5),
        ((-0.12, 0.08, 0.76), 55.0, 24.0, 0.34, 0.21, 4),
        ((-0.30, 0.04, 0.72), 135.0, 30.0, 0.31, 0.19, 5),
        ((-0.31, -0.14, 0.58), 215.0, 38.0, 0.28, 0.17, 4),
        ((-0.10, -0.12, 0.86), -45.0, 18.0, 0.33, 0.20, 5),
        ((-0.24, -0.02, 0.92), 175.0, 16.0, 0.30, 0.18, 4),
        ((-0.16, 0.02, 0.98), 22.0, 12.0, 0.27, 0.16, 4),
        ((-0.05, -0.16, 0.54), -32.0, 42.0, 0.25, 0.15, 5),
    ]
    for bpos, yaw, pitch, ln, wd, lmat in leaves_spec:
        _add_arched_leaf(bm, bpos, yaw, pitch, ln, wd, 5, lmat)

    finish_object(
        bm,
        "Shelf_And_Planter",
        [
            mats["walnut_wood"],
            mats["dark_metal"],
            mats["silver_metal"],
            mats["accent_glow"],
            mats["plant_green"],
            mats["plant_deep"],
            mats["ceramic_cream"],
            mats["warm_lamp"],
        ],
        parent=deco_group,
    )

    # Framed Gallery Poster Canvas (`Poster_Art`, 0..1 UV mapped!)
    build_uv_screen_object(
        "Poster_Art",
        width=0.255,
        height=0.335,
        material=mats["screen_glow"],
        parent=deco_group,
        location=(-0.17, 0.215, 2.06),
        rot_deg=(-7.0, 0.0, 0.0),
    )

    return deco_group
