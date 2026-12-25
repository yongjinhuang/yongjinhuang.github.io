"""
High-detail hard-surface & botanical props for Yongjin's 3D Cyber-Loft Studio:
  - Zone_ServerRack  : Grounded AI Compute Rack with external hardline coolant loops,
                       framed tempered glass door, and instanced slim turbine fans
  - Zone_VinylGaming : True open-cavity Mid-Century Tambour Credenza, Technics SL-1200 w/
                       hinged dust cover, unoccluded concave white-cone studio monitors,
                       solid-wall mounted 6-bar EQ spectrum analyzer, and recessed CRT Arcade
  - Zone_TrophyShelf : Mitered recessed `Poster_Art` gallery frame, smooth Bauhaus globe lamp,
                       broadcast mic, books, grounded planter & solid 2-sided botanical leaves
"""

from __future__ import annotations

import math
import bmesh
import bpy
from mathutils import Vector
from studio_helpers import (
    EMBED,
    FLOOR_Z,
    _xform,
    add_box,
    add_cyl,
    add_lathe_profile,
    add_smooth_sphere,
    add_solid_arched_leaf,
    add_torus_ring,
    build_uv_screen_object,
    finish_object,
)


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

    # 4 rubber leveling feet resting cleanly on FLOOR_Z (zero floor Z-fighting!)
    foot_h = 0.032
    foot_cz = FLOOR_Z - EMBED + foot_h * 0.5
    for fx in (-0.31, 0.31):
        for fy in (-0.25, 0.25):
            add_cyl(bm, 0.028, foot_h, 14, (fx, fy, foot_cz), mat_idx=0)

    # Interlocking aluminum frame cabinet (bottom, sides, back, top all cleanly seated)
    add_box(bm, (0.76, 0.66, 0.048), (0.0, 0.0, 0.074), mat_idx=0, bevel=0.008, bevel_segs=1)
    add_box(bm, (0.76, 0.66, 0.048), (0.0, 0.0, 1.854), mat_idx=0, bevel=0.008, bevel_segs=1)
    add_box(bm, (0.68, 0.040, 1.744), (0.0, 0.308, 0.964), mat_idx=0)
    add_box(bm, (0.042, 0.64, 1.744), (-0.358, 0.0, 0.964), mat_idx=0, bevel=0.004, bevel_segs=1)
    add_box(bm, (0.042, 0.64, 1.744), (0.358, 0.0, 0.964), mat_idx=0, bevel=0.004, bevel_segs=1)

    # Brushed silver inner rack mounting rails physically anchored to side walls via flanges
    for side in (-1.0, 1.0):
        add_box(bm, (0.042, 0.024, 1.735), (side * 0.322, -0.255, 0.964), mat_idx=1)

    # Top telemetry LED hairline seated cleanly inside top cabinet header
    add_box(bm, (0.58, 0.020, 0.014), (0.0, -0.322, 1.842), mat_idx=2)

    # External Twin Hardline Liquid-Cooling Manifolds (routed cleanly beside the 0.54m blades!)
    for side in (-1.0, 1.0):
        tx = side * 0.292
        add_cyl(bm, 0.010, 1.46, 12, (tx, -0.215, 0.99), mat_idx=2)
        # Top & bottom manifold anchor blocks connected to side walls
        add_box(bm, (0.068, 0.028, 0.028), (side * 0.312, -0.215, 1.715), mat_idx=1)
        add_box(bm, (0.068, 0.028, 0.028), (side * 0.312, -0.215, 0.265), mat_idx=1)
        # Horizontal 90-degree silver compression elbows into each GPU compute blade
        for bz in (1.46, 1.08, 0.70):
            add_cyl(bm, 0.014, 0.024, 12, (tx, -0.215, bz), mat_idx=1)
            add_cyl(bm, 0.008, 0.044, 10, (side * 0.272, -0.215, bz), rot_deg=(0.0, 90.0, 0.0), mat_idx=1)

    # 3 Multi-Fin GPU / AI Compute Nodes (width 0.53m so liquid loops stay completely clear!)
    for bi, bz in enumerate((1.46, 1.08, 0.70)):
        # Main 4U chassis anchored cleanly to rear wall & side rails
        add_box(bm, (0.53, 0.54, 0.225), (0.0, 0.025, bz), mat_idx=1, bevel=0.005, bevel_segs=1)
        add_box(bm, (0.51, 0.024, 0.192), (0.0, -0.252, bz), mat_idx=0, bevel=0.003, bevel_segs=1)
        # Milled pull handles seated into faceplate
        for hx in (-0.236, 0.236):
            add_torus_ring(
                bm,
                0.030,
                0.0055,
                14,
                8,
                (hx, -0.262, bz),
                rot_deg=(0.0, 90.0, 0.0),
                mat_idx=1,
                arc_fraction=0.52,
                start_angle_deg=-92.0,
            )
        # 10 precision aluminum heatsink fins across right half of blade
        for fin in range(10):
            fx = -0.025 + fin * 0.022
            add_box(bm, (0.006, 0.020, 0.128), (fx, -0.268, bz - 0.008), mat_idx=1)
        # Status OLED telemetry bar + 3 pinpoint activity LEDs
        add_box(bm, (0.14, 0.008, 0.010), (-0.135, -0.266, bz + 0.052), mat_idx=2)
        for led in range(3):
            add_cyl(
                bm,
                0.0048,
                0.008,
                10,
                (-0.185 + led * 0.022, -0.266, bz - 0.045),
                rot_deg=(90.0, 0.0, 0.0),
                mat_idx=2 if (led + bi) % 2 == 0 else 3,
            )

    # Bottom PSU / Cooling Shroud + 3 RGB Halo Fan Rings
    add_box(bm, (0.58, 0.56, 0.26), (0.0, 0.02, 0.26), mat_idx=0, bevel=0.005, bevel_segs=1)
    for fx in (-0.182, 0.0, 0.182):
        add_cyl(bm, 0.072, 0.014, 20, (fx, -0.262, 0.26), rot_deg=(90.0, 0.0, 0.0), mat_idx=0)
        add_torus_ring(
            bm,
            0.072,
            0.0048,
            24,
            8,
            (fx, -0.270, 0.26),
            rot_deg=(90.0, 0.0, 0.0),
            mat_idx=2,
        )

    # Slim Anodized Tempered-Glass Door Perimeter Frame + Hinges + Pull Handle (clean non-coplanar corners!)
    door_y = -0.318
    add_box(bm, (0.68, 0.018, 0.024), (0.0, door_y, 1.816), mat_idx=0)
    add_box(bm, (0.68, 0.018, 0.024), (0.0, door_y, 0.110), mat_idx=0)
    add_box(bm, (0.024, 0.015, 1.682), (-0.328, door_y, 0.963), mat_idx=0)
    add_box(bm, (0.024, 0.015, 1.682), (0.328, door_y, 0.963), mat_idx=0)
    # Hinge pins linking door frame to right cabinet upright + milled left handle
    for hz in (0.28, 1.64):
        add_cyl(bm, 0.009, 0.036, 10, (0.344, door_y + 0.012, hz), mat_idx=1)
    add_box(bm, (0.012, 0.024, 0.16), (-0.328, door_y - 0.018, 0.98), mat_idx=1, bevel=0.003, bevel_segs=1)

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
        uv_scale=1.2,
    )

    # 3 Instanced Dark Turbine Impellers (`Anim_Rack_Fan_0..2` sharing ONE mesh datablock!)
    bm_fan = bmesh.new()
    add_cyl(bm_fan, 0.021, 0.016, 14, (0.0, 0.0, 0.0), rot_deg=(90.0, 0.0, 0.0), mat_idx=1)
    for blade in range(7):
        ba = (360.0 / 7.0) * blade
        rad = math.radians(ba)
        add_box(
            bm_fan,
            (0.044, 0.0035, 0.014),
            (0.039 * math.cos(rad), 0.0, 0.039 * math.sin(rad)),
            rot_deg=(28.0, -ba, 0.0),
            mat_idx=0,
        )
    fan0 = finish_object(
        bm_fan,
        "Anim_Rack_Fan_0",
        [mats["dark_metal"], mats["silver_metal"]],
        parent=zone,
        location=(-0.182, -0.268, 0.26),
        uv_scale=4.0,
        weighted_normals=False,
    )
    for fi, fx in ((1, 0.0), (2, 0.182)):
        fan_inst = bpy.data.objects.new(f"Anim_Rack_Fan_{fi}", fan0.data)
        fan_inst.location = Vector((fx, -0.268, 0.26))
        bpy.context.collection.objects.link(fan_inst)
        fan_inst.parent = zone

    # Tempered glass pane seated cleanly inside door frame perimeter (zero floating!)
    bm_door = bmesh.new()
    add_box(bm_door, (0.638, 0.008, 1.688), (0.0, door_y, 0.963), mat_idx=0)
    finish_object(bm_door, "Server_Rack_Glass", [mats["glass"]], parent=zone, weighted_normals=False)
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

    # Tapered mid-century legs + proud brass ferrules grounded cleanly on FLOOR_Z!
    leg_bot = FLOOR_Z - EMBED
    for lx in (-0.62, 0.62):
        for ly in (-0.15, 0.18):
            add_cyl(bm, 0.0165, 0.036, 12, (lx, ly, leg_bot + 0.018), mat_idx=3)
            add_cyl(bm, 0.0135, 0.155, 12, (lx, ly, leg_bot + 0.105), mat_idx=1, radius2=0.022)

    # True Open-Cavity Mid-Century Tambour Credenza (Z in [0.194, 0.604] -> top at 0.604)
    cred_top_z = 0.604
    # Bottom & top slabs
    add_box(bm, (1.48, 0.46, 0.034), (0.0, 0.02, 0.211), mat_idx=0, bevel=0.005, bevel_segs=1)
    add_box(bm, (1.48, 0.46, 0.034), (0.0, 0.02, cred_top_z - 0.017), mat_idx=0, bevel=0.006, bevel_segs=1)
    # Left, right, center vertical dividers & rear cabinet panel (inset 4mm from top/bottom edges -> zero coplanarity!)
    add_box(bm, (0.034, 0.448, 0.346), (-0.720, 0.02, 0.399), mat_idx=0, bevel=0.004, bevel_segs=1)
    add_box(bm, (0.034, 0.448, 0.346), (0.720, 0.02, 0.399), mat_idx=0, bevel=0.004, bevel_segs=1)
    add_box(bm, (0.030, 0.414, 0.346), (-0.010, 0.032, 0.399), mat_idx=1)
    add_box(bm, (1.41, 0.026, 0.344), (0.0, 0.228, 0.399), mat_idx=2)

    # Right half recessed tambour backing + 16 vertical walnut tambour door slats (zero coplanarity!)
    add_box(bm, (0.70, 0.018, 0.342), (0.355, -0.184, 0.399), mat_idx=2)
    for sl in range(16):
        sx = 0.032 + sl * 0.042
        add_box(
            bm,
            (0.030, 0.016, 0.338),
            (sx, -0.199, 0.399),
            mat_idx=1 if sl % 2 == 0 else 0,
            bevel=0.0025,
            bevel_segs=1,
        )

    # Multi-tone Vinyl Record Jackets resting cleanly inside the TRUE open left cubby!
    sleeve_mats = (5, 4, 3, 5, 2, 4, 5, 3, 5, 4, 2, 5, 3, 5)
    for v, sm in enumerate(sleeve_mats):
        vx = -0.635 + v * 0.041
        tilt = (v % 4 - 1.5) * 2.4
        add_box(
            bm,
            (0.015, 0.30, 0.295),
            (vx, 0.01, 0.226 + 0.1475),
            rot_deg=(0.0, tilt, 0.0),
            mat_idx=sm,
            bevel=0.0018,
            bevel_segs=1,
        )

    # Technics SL-1200 Direct-Drive Turntable Deck seated on credenza top
    tt_z = cred_top_z - EMBED
    for fx in (-0.40, -0.04):
        for fy in (-0.13, 0.15):
            add_cyl(bm, 0.020, 0.016, 12, (fx, fy, tt_z + 0.008), mat_idx=3)
    add_box(bm, (0.45, 0.35, 0.044), (-0.22, 0.01, tt_z + 0.036), mat_idx=2, bevel=0.006, bevel_segs=1)
    deck_top = tt_z + 0.058

    # Connected Tonearm Assembly (gimbal base -> horizontal pivot -> counterweight -> tonearm -> headshell)
    add_cyl(bm, 0.032, 0.028, 18, (-0.055, 0.105, deck_top + 0.012), mat_idx=3)
    add_cyl(bm, 0.012, 0.028, 12, (-0.055, 0.105, deck_top + 0.026), rot_deg=(0.0, 90.0, -22.0), mat_idx=2)
    # Local +Z tilted +90 around X points along -Y; rot_z = -22 aims from counterweight (+X,+Y) to headshell (-X,-Y)!
    add_cyl(bm, 0.0052, 0.245, 10, (-0.086, 0.028, deck_top + 0.026), rot_deg=(90.0, 0.0, -22.0), mat_idx=3)
    add_cyl(bm, 0.014, 0.028, 14, (-0.042, 0.136, deck_top + 0.026), rot_deg=(90.0, 0.0, -22.0), mat_idx=2)
    add_box(bm, (0.018, 0.032, 0.012), (-0.134, -0.090, deck_top + 0.025), rot_deg=(0.0, 0.0, -22.0), mat_idx=4, bevel=0.002, bevel_segs=1)
    # Start/Stop button, strobe light, pitch fader & twin rear dust-cover hinge brackets
    add_box(bm, (0.028, 0.022, 0.007), (-0.405, -0.125, deck_top + 0.002), mat_idx=3)
    add_cyl(bm, 0.007, 0.022, 10, (-0.41, -0.085, deck_top + 0.010), rot_deg=(20.0, 0.0, 0.0), mat_idx=4)
    add_box(bm, (0.022, 0.088, 0.006), (-0.035, -0.085, deck_top + 0.002), mat_idx=3)
    for hx in (-0.36, -0.08):
        add_box(bm, (0.024, 0.018, 0.022), (hx, 0.174, deck_top + 0.009), mat_idx=3)

    # Twin Yamaha-HS-Style Acoustic Studio Monitors with UNOCCLUDED Concave White Woofer Cones!
    for sx in (-0.57, 0.13):
        add_box(bm, (0.176, 0.200, 0.020), (sx, 0.04, tt_z + 0.010), mat_idx=2, bevel=0.003, bevel_segs=1)
        add_box(bm, (0.176, 0.194, 0.275), (sx, 0.04, tt_z + 0.156), mat_idx=2, bevel=0.008, bevel_segs=1)
        # Front face of cabinet is at y = 0.04 - 0.097 = -0.057.
        # Driver mounting ring protrudes forward (-0.055 -> -0.072) so the concave white cone
        # sits ENTIRELY in front of the cabinet face (y = -0.071 -> -0.059) — ZERO black occlusion!
        add_lathe_profile(
            bm,
            [
                (0.0, -0.002, 2),    # Closed rear cap inside front baffle (zero boundary edges!)
                (0.068, -0.002, 2),  # Flange anchored 2mm into front baffle (y = -0.055)
                (0.068, 0.015, 2),   # Outer bezel rim (y = -0.072)
                (0.061, 0.017, 2),   # Dark rubber surround ridge (y = -0.074)
                (0.055, 0.014, 5),   # White woofer cone outer lip (y = -0.071)
                (0.021, 0.002, 5),   # Deep concave white cone inner throat (y = -0.059)
                (0.019, 0.007, 2),   # Center dark dome dust cap (y = -0.064)
                (0.0, 0.010, 2),     # Welded pole
            ],
            28,
            (sx, -0.057, tt_z + 0.114),
            rot_deg=(90.0, 0.0, 0.0),
        )
        # Waveguide tweeter proud of front baffle (watertight rear cap)
        add_lathe_profile(
            bm,
            [
                (0.0, -0.002, 2),
                (0.032, -0.002, 2),
                (0.032, 0.009, 2),
                (0.025, 0.008, 3),
                (0.014, 0.003, 3),
                (0.0, 0.007, 3),
            ],
            20,
            (sx, -0.057, tt_z + 0.232),
            rot_deg=(90.0, 0.0, 0.0),
        )

    # True Recessed Bartop Retro Arcade Cabinet (+0.46) — 100% Unobstructed CRT Bay!
    for side_x in (0.30, 0.62):
        add_box(bm, (0.024, 0.32, 0.44), (side_x, 0.03, tt_z + 0.220), mat_idx=2, bevel=0.006, bevel_segs=1)
        add_box(bm, (0.007, 0.014, 0.41), (side_x, -0.132, tt_z + 0.220), mat_idx=4)  # Crisp front T-molding
    # Recessed rear cabinet body (stops at y = -0.032, leaving a deep 10cm CRT recess!)
    add_box(bm, (0.302, 0.215, 0.410), (0.46, 0.078, tt_z + 0.215), mat_idx=2, bevel=0.004, bevel_segs=1)
    # Lower front pedestal & upper glowing marquee hood (distinct widths inside cheek -> zero coplanarity)
    add_box(bm, (0.306, 0.145, 0.090), (0.46, -0.060, tt_z + 0.051), mat_idx=2)
    add_box(bm, (0.298, 0.125, 0.072), (0.46, -0.062, tt_z + 0.398), mat_idx=2, bevel=0.003, bevel_segs=1)
    add_box(bm, (0.292, 0.020, 0.062), (0.46, -0.124, tt_z + 0.396), rot_deg=(-8.0, 0.0, 0.0), mat_idx=4, bevel=0.003, bevel_segs=1)
    # Angled dark CRT screen backing plate cleanly behind Arcade_Screen
    add_box(bm, (0.296, 0.016, 0.245), (0.46, -0.062, tt_z + 0.238), rot_deg=(18.0, 0.0, 0.0), mat_idx=2)
    # Angled control deck + chrome joystick + smooth spherical ball top + 6 tactile buttons
    add_box(bm, (0.298, 0.145, 0.032), (0.46, -0.124, tt_z + 0.080), rot_deg=(12.0, 0.0, 0.0), mat_idx=1, bevel=0.004, bevel_segs=1)
    add_cyl(bm, 0.016, 0.006, 14, (0.385, -0.124, tt_z + 0.098), mat_idx=2)
    add_cyl(bm, 0.0042, 0.040, 10, (0.385, -0.124, tt_z + 0.118), mat_idx=3)
    add_smooth_sphere(bm, 0.0145, (0.385, -0.124, tt_z + 0.142), mat_idx=4, segments=18, rings=10)
    for btn in range(6):
        bx = 0.455 + (btn % 3) * 0.028
        by = -0.112 - (btn // 3) * 0.026
        add_cyl(bm, 0.009, 0.013, 12, (bx, by, tt_z + 0.100), rot_deg=(12.0, 0.0, 0.0), mat_idx=4 if btn < 2 else 5)

    # Anodized Wall-Mount Audio EQ Spectrum Dock (mounted cleanly on solid left wall left of window!)
    # In Zone_VinylGaming local space: local_y = +0.585 -> world_x = -1.56 - 0.585 = -2.145 (embedded into wall at -2.16)
    # local_x = -0.57 -> world_y = -0.76 - 0.57 = -1.33 (solid plaster wall left of window opening!)
    eq_dock_x, eq_dock_y, eq_dock_z = -0.57, 0.584, 1.06
    add_box(bm, (0.38, 0.036, 0.028), (eq_dock_x, eq_dock_y, eq_dock_z), mat_idx=2, bevel=0.004, bevel_segs=1)
    add_box(bm, (0.36, 0.008, 0.006), (eq_dock_x, eq_dock_y - 0.018, eq_dock_z), mat_idx=3)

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
        uv_scale=1.2,
    )

    # Hinged Smoked-Acrylic Turntable Dust Cover (propped open cleanly at 34 deg on chrome hinges!)
    bm_cov = bmesh.new()
    add_box(bm_cov, (0.44, 0.34, 0.044), (0.0, -0.165, 0.022), bevel=0.005, bevel_segs=1)
    cov_obj = finish_object(
        bm_cov,
        "Turntable_Dust_Cover",
        [mats["glass"]],
        parent=zone,
        location=(-0.22, 0.174, deck_top + 0.006),
        weighted_normals=False,
    )
    cov_obj.rotation_euler.x = math.radians(-34.0)

    # Live Animated Retro Pixel-Art CRT Screen (`Arcade_Screen`, 2mm proud of recessed CRT backing!)
    build_uv_screen_object(
        "Arcade_Screen",
        width=0.268,
        height=0.208,
        material=mats["screen_glow"],
        parent=zone,
        location=(0.46, -0.072, tt_z + 0.238),
        rot_deg=(18.0, 0.0, 0.0),
        curve_depth=0.012,
        segs_x=8,
    )

    # Spinning Vinyl Platter + Grooved LP (`Anim_Vinyl_Platter`) — pole-welded, zero pinholes!
    bm_lp = bmesh.new()
    add_lathe_profile(
        bm_lp,
        [
            (0.0, 0.0, 0),
            (0.152, 0.0, 0),
            (0.146, 0.012, 0),
            (0.142, 0.012, 1),
            (0.052, 0.015, 1),
            (0.050, 0.016, 2),
            (0.0, 0.016, 2),
        ],
        36,
    )
    add_box(bm_lp, (0.080, 0.010, 0.004), (0.0, 0.0, 0.0175), mat_idx=3)
    add_cyl(bm_lp, 0.0042, 0.024, 12, (0.0, 0.0, 0.018), mat_idx=0)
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
        location=(-0.255, 0.0, deck_top - 0.001),
        uv_scale=2.5,
    )

    # 6 Instanced Wall-Mounted Audio EQ Visualizer Bars (`Anim_EQ_Bar_0..5`, sharing ONE mesh!)
    bm_eq = bmesh.new()
    add_box(bm_eq, (0.026, 0.016, 0.19), (0.0, 0.0, 0.095), mat_idx=0, bevel=0.003, bevel_segs=1)
    eq0 = finish_object(
        bm_eq,
        "Anim_EQ_Bar_0",
        [mats["accent_glow"]],
        parent=zone,
        location=(eq_dock_x - 0.130, eq_dock_y - 0.004, eq_dock_z + 0.012),
        uv_scale=4.0,
        weighted_normals=False,
    )
    for ei in range(1, 6):
        eq_inst = bpy.data.objects.new(f"Anim_EQ_Bar_{ei}", eq0.data)
        eq_inst.location = Vector((eq_dock_x - 0.130 + ei * 0.052, eq_dock_y - 0.004, eq_dock_z + 0.012))
        bpy.context.collection.objects.link(eq_inst)
        eq_inst.parent = zone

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

    # Two floating walnut shelves embedded 3mm into back wall (world Y = 1.96 -> local Y = 0.34)
    for sz in (1.42, 1.86):
        add_box(bm, (0.88, 0.244, 0.030), (0.0, 0.221, sz), mat_idx=0, bevel=0.005, bevel_segs=1)
        add_box(bm, (0.78, 0.012, 0.009), (0.0, 0.310, sz - 0.017), mat_idx=7)

    # Mitered Recessed Gallery Poster Frame on Top Shelf (seated cleanly on Z = 1.875!)
    frame_xf = _xform((-0.17, 0.232, 2.062), (-7.0, 0.0, 0.0))
    # Backboard
    add_box(bm, (0.296, 0.014, 0.376), (0.0, 0.006, 0.0), mat_idx=1, bevel=0.002, bevel_segs=1, parent_xform=frame_xf)
    # 4 proud perimeter frame rails forming a true recessed rabbet around Poster_Art (zero corner coplanarity)
    add_box(bm, (0.300, 0.014, 0.018), (0.0, -0.004, 0.181), mat_idx=1, bevel=0.002, bevel_segs=1, parent_xform=frame_xf)
    add_box(bm, (0.300, 0.014, 0.018), (0.0, -0.004, -0.181), mat_idx=1, bevel=0.002, bevel_segs=1, parent_xform=frame_xf)
    add_box(bm, (0.018, 0.011, 0.342), (-0.141, -0.003, 0.0), mat_idx=1, bevel=0.002, bevel_segs=1, parent_xform=frame_xf)
    add_box(bm, (0.018, 0.011, 0.342), (0.141, -0.003, 0.0), mat_idx=1, bevel=0.002, bevel_segs=1, parent_xform=frame_xf)

    # Smooth Bauhaus Opal Glass Globe Lamp on Top Shelf (zero faceting!)
    add_cyl(bm, 0.044, 0.026, 20, (0.24, 0.21, 1.886), mat_idx=0)
    add_smooth_sphere(
        bm,
        radius=0.064,
        center=(0.24, 0.21, 1.954),
        mat_idx=7,
        segments=24,
        rings=14,
        flatten_bottom_z=-0.056,
    )

    # Broadcast Condenser Mic Trophy on Lower Shelf Right
    add_cyl(bm, 0.044, 0.016, 20, (0.22, 0.20, 1.441), mat_idx=1)
    add_cyl(bm, 0.008, 0.115, 12, (0.22, 0.20, 1.500), mat_idx=2)
    add_torus_ring(
        bm,
        0.033,
        0.0042,
        18,
        8,
        (0.22, 0.20, 1.578),
        rot_deg=(76.0, 0.0, 0.0),
        mat_idx=1,
        arc_fraction=0.58,
        start_angle_deg=160.0,
    )
    add_cyl(bm, 0.022, 0.072, 16, (0.22, 0.20, 1.592), rot_deg=(16.0, 0.0, 0.0), mat_idx=2)

    # Multi-tone Art & Architecture Books seated cleanly on Lower Shelf
    book_mats = (1, 6, 3, 1, 2, 6, 0, 1)
    for bk, bm_i in enumerate(book_mats):
        bx = -0.30 + bk * 0.038
        bh = 0.21 + (bk % 3) * 0.026
        tilt = -6.0 if bk == 7 else 0.0
        add_box(
            bm,
            (0.032, 0.165, bh),
            (bx + (0.016 if bk == 7 else 0.0), 0.21, 1.433 + bh * 0.5),
            rot_deg=(0.0, tilt, 0.0),
            mat_idx=bm_i,
            bevel=0.0025,
            bevel_segs=1,
        )

    # Grounded Mid-Century Wooden Planter Stand + Smooth Pole-Welded Ceramic Planter
    stand_bot = FLOOR_Z - EMBED
    stand_h = 0.34
    # Central wooden joinery hub prevents radial struts from overlapping into non-manifold edges
    add_cyl(bm, 0.030, 0.028, 14, (-0.18, -0.05, stand_bot + 0.11), mat_idx=0)
    for stand_a in (30.0, 150.0, 270.0):
        sr = math.radians(stand_a)
        add_cyl(
            bm,
            0.016,
            stand_h,
            12,
            (-0.18 + 0.186 * math.cos(sr), -0.05 + 0.186 * math.sin(sr), stand_bot + stand_h * 0.5),
            mat_idx=0,
        )
        # Radial wood cross-strut cleanly spanning from central hub out to leg
        add_box(
            bm,
            (0.160, 0.022, 0.022),
            (-0.18 + 0.106 * math.cos(sr), -0.05 + 0.106 * math.sin(sr), stand_bot + 0.11),
            rot_deg=(0.0, 0.0, stand_a),
            mat_idx=0,
        )
    add_lathe_profile(
        bm,
        [
            (0.0, 0.105, 6),
            (0.145, 0.105, 6),
            (0.186, 0.175, 6),
            (0.192, 0.400, 6),
            (0.176, 0.410, 6),
            (0.172, 0.382, 0),
            (0.0, 0.382, 0),
        ],
        32,
        (-0.18, -0.05, 0.0),
    )

    # 10 Lush Solid Double-Sided Botanical Monstera/Ficus Leaves (never culled in Three.js!)
    soil_origin = Vector((-0.18, -0.05, 0.380))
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
        ((-0.23, -0.11, 0.78), -135.0, 22.0, 0.29, 0.18, 4),
    ]
    for bpos, yaw, pitch, ln, wd, lmat in leaves_spec:
        add_solid_arched_leaf(bm, soil_origin, bpos, yaw, pitch, ln, wd, 5, lmat)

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
        uv_scale=1.3,
    )

    # Framed Gallery Poster Canvas (`Poster_Art`, seated 2mm proud of recessed frame backboard!)
    build_uv_screen_object(
        "Poster_Art",
        width=0.264,
        height=0.344,
        material=mats["screen_glow"],
        parent=deco_group,
        location=(-0.17, 0.228, 2.062),
        rot_deg=(-7.0, 0.0, 0.0),
    )

    return deco_group
