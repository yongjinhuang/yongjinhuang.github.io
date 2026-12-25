"""
Room Architecture (seamless window wall, Venetian blinds with ladder cords, smooth Bauhaus lamp),
Curved 1500R Ultrawide Workstation with dual-arm mount, properly tilted 75% mechanical keyboard,
contoured ergonomic mouse, fully-connected Herman-Miller-inspired chair & MagSafe contact dock.
"""

from __future__ import annotations

import math
import bmesh
import bpy
from studio_helpers import (
    EMBED,
    FLOOR_PLANK_THICKNESS,
    FLOOR_Z,
    RUG_THICKNESS,
    RUG_TOP_Z,
    _xform,
    add_box,
    add_curved_monitor_housing,
    add_cyl,
    add_ergonomic_mouse,
    add_lathe_profile,
    add_torus_ring,
    add_wall_with_window,
    build_uv_screen_object,
    finish_object,
)


def build_room_shell_and_window(
    root: bpy.types.Object, mats: dict[str, bpy.types.Material]
) -> None:
    bm = bmesh.new()
    # Materials:
    # 0: dark_metal, 1: walnut_wood, 2: walnut_dark, 3: wall_plaster, 4: accent_glow, 5: woven_rug, 6: warm_lamp

    # Diorama architectural plinth (top at Z = 0.0)
    add_box(bm, (4.68, 4.28, 0.18), (0.0, 0.0, -0.09), mat_idx=0, bevel=0.014, bevel_segs=1)

    # Staggered multi-tone walnut floor planks (embedded 2mm into plinth, top at FLOOR_Z = 0.024)
    plank_h = FLOOR_PLANK_THICKNESS + 0.002
    plank_cz = FLOOR_Z - plank_h * 0.5
    plank_w = 4.4 / 16.0
    for col in range(16):
        px = -2.2 + plank_w * (col + 0.5)
        split_y = -0.35 if col % 2 == 0 else 0.45
        y_len_a = split_y - (-1.98)
        y_len_b = 1.98 - split_y
        add_box(
            bm,
            (plank_w - 0.005, y_len_a - 0.005, plank_h),
            (px, -1.98 + y_len_a * 0.5, plank_cz),
            mat_idx=1 if (col % 3 != 0) else 2,
            bevel=0.0025,
            bevel_segs=1,
        )
        add_box(
            bm,
            (plank_w - 0.005, y_len_b - 0.005, plank_h),
            (px, split_y + y_len_b * 0.5, plank_cz),
            mat_idx=2 if (col % 2 == 0) else 1,
            bevel=0.0025,
            bevel_segs=1,
        )

    # Seamless Left Picture Window Wall (single bridged mesh -> zero plaster seam grooves!)
    add_wall_with_window(
        bm,
        x_outer=-2.34,
        x_inner=-2.16,
        y_min=-2.02,
        y_max=2.116,
        z_min=-0.005,
        z_max=2.73,
        win_y_min=-1.09,
        win_y_max=1.19,
        win_z_min=0.77,
        win_z_max=2.37,
        mat_idx=3,
    )
    # Light-tight exterior recess backing attached directly behind x_outer = -2.34
    add_box(bm, (0.04, 2.38, 1.70), (-2.358, 0.05, 1.57), mat_idx=3)

    # Back Wall (embedded 3mm into left wall & 8mm into plinth -> clean 90 deg corner, zero Z-fighting)
    add_box(bm, (4.504, 0.16, 2.735), (0.088, 2.040, 1.360), mat_idx=3, bevel=0.004, bevel_segs=1)

    # Ceiling LED Cove Channels + Glow Strips (clean non-overlapping corner butt joint!)
    add_box(bm, (4.30, 0.040, 0.036), (0.07, 1.944, 2.67), mat_idx=0)
    add_box(bm, (4.26, 0.014, 0.018), (0.07, 1.922, 2.67), mat_idx=4)
    add_box(bm, (0.040, 3.84, 0.036), (-2.144, 0.00, 2.67), mat_idx=0)
    add_box(bm, (0.014, 3.80, 0.018), (-2.122, 0.00, 2.67), mat_idx=4)

    # Dark acoustic felt backing (embedded 4mm into back wall) + 17 walnut wood slats
    add_box(bm, (1.88, 0.018, 2.52), (0.08, 1.955, 1.34), mat_idx=0)
    for s in range(17):
        sx = -0.82 + s * 0.112
        add_box(
            bm,
            (0.048, 0.034, 2.50),
            (sx, 1.930, 1.34),
            mat_idx=1 if s % 2 == 0 else 2,
            bevel=0.003,
            bevel_segs=1,
        )

    # Single Continuous Walnut Window Sill (embedded 2mm into sill ledge at Z = 0.77, top at Z = 0.802)
    sill_top_z = 0.802
    add_box(bm, (0.245, 2.38, 0.034), (-2.160, 0.05, sill_top_z - 0.017), mat_idx=1, bevel=0.0035, bevel_segs=1)

    # Recessed Anodized Window Casement & Vertical Mullion (stepped jamb thickness & ends -> zero coplanarity)
    add_box(bm, (0.100, 2.276, 0.036), (-2.25, 0.05, 2.354), mat_idx=0, bevel=0.002, bevel_segs=1)
    add_box(bm, (0.092, 0.036, 1.540), (-2.25, -1.076, 1.568), mat_idx=0)
    add_box(bm, (0.092, 0.036, 1.540), (-2.25, 1.176, 1.568), mat_idx=0)
    add_box(bm, (0.080, 0.030, 1.540), (-2.25, 0.05, 1.568), mat_idx=0)

    # Architectural Wooden Venetian Blinds + Twin Vertical Ladder Cords + Tilt Wand
    add_box(bm, (0.072, 2.18, 0.048), (-2.195, 0.05, 2.316), mat_idx=2, bevel=0.003, bevel_segs=1)
    for sl in range(10):
        sz = 2.24 - sl * 0.052
        add_box(
            bm,
            (0.040, 2.16, 0.006),
            (-2.195, 0.05, sz),
            rot_deg=(0.0, 26.0, 0.0),
            mat_idx=1,
        )
    add_box(bm, (0.042, 2.16, 0.016), (-2.195, 0.05, 1.70), mat_idx=2, bevel=0.0025, bevel_segs=1)
    # Ladder cords physically connecting headrail -> all 10 slats -> bottom rail
    for cy in (-0.68, 0.78):
        add_cyl(bm, 0.0032, 0.62, 8, (-2.195, cy, 2.008), mat_idx=0)
    # Right-side walnut tilt wand attached to headrail
    add_cyl(bm, 0.004, 0.80, 8, (-2.168, 1.06, 1.91), mat_idx=2)

    # Smooth Bauhaus Mushroom Glass Lamp sitting cleanly atop the sill
    lamp_base_z = sill_top_z - EMBED
    add_lathe_profile(
        bm,
        [
            (0.0, 0.0, 2),
            (0.050, 0.0, 2),
            (0.048, 0.012, 2),
            (0.036, 0.108, 2),
            (0.025, 0.132, 0),
            (0.022, 0.145, 0),
            (0.0, 0.145, 0),
        ],
        24,
        (-2.115, 0.88, lamp_base_z),
    )
    # Smooth 12-ring cosine dome shade (zero faceting!)
    dome_profile: list[tuple[float, float, int]] = [(0.0, 0.135, 6), (0.024, 0.135, 6)]
    dome_r = 0.096
    dome_h = 0.125
    for k in range(11):
        ang = -0.06 * math.pi + (k / 10.0) * 0.56 * math.pi
        r = max(0.0, dome_r * math.cos(ang))
        z = 0.145 + dome_h * math.sin(ang)
        if k == 10:
            r = 0.0
        dome_profile.append((r, z, 6))
    add_lathe_profile(bm, dome_profile, 28, (-2.115, 0.88, lamp_base_z))

    # Baseboards (clean butt joint at corner -> zero coplanar top/bottom overlap!)
    add_box(bm, (4.48, 0.026, 0.088), (0.08, 1.949, FLOOR_Z + 0.042), mat_idx=0)
    add_box(bm, (0.026, 3.88, 0.088), (-2.149, -0.01, FLOOR_Z + 0.042), mat_idx=0)

    # Two-Layer Textured Woven Rug (covers desk & chair cleanly while staying clear of Server Rack!)
    rug_center = (0.02, 0.61)
    add_box(
        bm,
        (2.14, 2.18, 0.012),
        (rug_center[0], rug_center[1], FLOOR_Z + 0.0045),
        mat_idx=0,
        bevel=0.004,
        bevel_segs=1,
    )
    add_box(
        bm,
        (2.06, 2.10, RUG_THICKNESS),
        (rug_center[0], rug_center[1], RUG_TOP_Z - RUG_THICKNESS * 0.5),
        mat_idx=5,
        bevel=0.005,
        bevel_segs=1,
    )

    finish_object(
        bm,
        "Room_Architecture",
        [
            mats["dark_metal"],
            mats["walnut_wood"],
            mats["walnut_dark"],
            mats["wall_plaster"],
            mats["accent_glow"],
            mats["woven_rug"],
            mats["warm_lamp"],
        ],
        parent=root,
        uv_scale=0.55,
    )

    # Twilight & City Bokeh Window Scenery Plane (1.5mm proud of exterior backing -> zero Z-fighting, attached)
    build_uv_screen_object(
        "Window_Scenery",
        width=2.25,
        height=1.55,
        material=mats["screen_glow"],
        parent=root,
        location=(-2.336, 0.05, 1.57),
        rot_deg=(0.0, 0.0, -90.0),
    )

    bm_glass = bmesh.new()
    add_box(bm_glass, (0.008, 2.22, 1.54), (-2.25, 0.05, 1.57), mat_idx=0)
    finish_object(bm_glass, "Window_Glass", [mats["glass"]], parent=root, weighted_normals=False)


def build_workstation_zone(
    root: bpy.types.Object, mats: dict[str, bpy.types.Material]
) -> tuple[bpy.types.Object, bpy.types.Object]:
    zone = bpy.data.objects.new("Zone_Workstation", None)
    zone.location = (0.05, 1.28, 0.0)
    bpy.context.collection.objects.link(zone)
    zone.parent = root

    bm = bmesh.new()
    # Materials:
    # 0: walnut_wood, 1: dark_metal, 2: silver_metal, 3: accent_glow, 4: woven_rug, 5: warm_lamp, 6: ceramic_cream

    desk_top_z = 0.771
    desk_h = 0.038
    desk_cz = desk_top_z - desk_h * 0.5  # 0.752

    # Chamfered walnut standing desktop + rear ambient LED strip + under-desk cable tray + height paddle
    add_box(bm, (1.84, 0.80, desk_h), (0.0, 0.0, desk_cz), mat_idx=0, bevel=0.008, bevel_segs=1)
    add_box(bm, (1.74, 0.020, 0.015), (0.0, 0.404, desk_cz - 0.003), mat_idx=3)
    # Under-desk cable tray + mounting brackets attached to desktop underside
    add_box(bm, (0.50, 0.14, 0.078), (0.14, 0.24, 0.696), mat_idx=1, bevel=0.005, bevel_segs=1)
    add_box(bm, (0.09, 0.06, 0.022), (0.66, -0.372, 0.724), mat_idx=1, bevel=0.003, bevel_segs=1)
    add_box(bm, (0.032, 0.008, 0.010), (0.66, -0.404, 0.724), mat_idx=3)

    # Dual-motor telescopic standing desk legs seated cleanly on RUG_TOP_Z
    foot_h = 0.030
    foot_cz = RUG_TOP_Z - EMBED + foot_h * 0.5
    for lx in (-0.75, 0.75):
        add_box(bm, (0.072, 0.64, foot_h), (lx, 0.0, foot_cz), mat_idx=1, bevel=0.006, bevel_segs=1)
        add_box(bm, (0.068, 0.084, 0.41), (lx, 0.04, foot_cz + 0.215), mat_idx=1, bevel=0.004, bevel_segs=1)
        add_box(bm, (0.056, 0.070, 0.34), (lx, 0.04, 0.575), mat_idx=2, bevel=0.003, bevel_segs=1)

    # Wool Felt Desk Mat (top at mat_top_z = 0.775)
    mat_top_z = desk_top_z + 0.004
    add_box(bm, (0.94, 0.40, 0.006), (-0.04, -0.12, mat_top_z - 0.003), mat_idx=4, bevel=0.002, bevel_segs=1)

    # Walnut Monitor Riser + legs embedded into desktop
    add_box(bm, (1.08, 0.24, 0.022), (-0.02, 0.21, 0.868), mat_idx=0, bevel=0.004, bevel_segs=1)
    for rx in (-0.43, 0.39):
        add_box(bm, (0.026, 0.19, 0.092), (rx, 0.21, 0.814), mat_idx=1, bevel=0.0025, bevel_segs=1)

    # Sculpted Brushed Aluminum Mac Studio seated cleanly on desktop
    add_box(bm, (0.195, 0.195, 0.084), (0.22, 0.21, desk_top_z - EMBED + 0.042), mat_idx=2, bevel=0.022, bevel_segs=2)
    add_box(bm, (0.046, 0.008, 0.008), (0.19, 0.111, 0.796), mat_idx=1)
    add_box(bm, (0.008, 0.008, 0.008), (0.28, 0.111, 0.796), mat_idx=5)

    # Dual-Arm Articulated Pneumatic Monitor Mount (supports BOTH curved ultrawide AND right vertical screen!)
    # Desk clamp collar + vertical pole embedded into desktop (non-coplanar with rear desk lip)
    add_box(bm, (0.08, 0.084, 0.052), (-0.08, 0.350, desk_top_z - 0.014), mat_idx=1, bevel=0.004, bevel_segs=1)
    add_cyl(bm, 0.026, 0.49, 16, (-0.08, 0.32, 1.012), mat_idx=1)
    # Primary VESA arm -> curved ultrawide monitor rear
    add_box(bm, (0.042, 0.130, 0.036), (-0.07, 0.262, 1.185), rot_deg=(0.0, 0.0, 6.0), mat_idx=1, bevel=0.004, bevel_segs=1)
    add_box(bm, (0.11, 0.016, 0.11), (-0.06, 0.198, 1.185), mat_idx=1, bevel=0.003, bevel_segs=1)
    # Secondary articulated arm -> vertical side monitor rear (fixes floating right monitor!)
    add_box(bm, (0.44, 0.034, 0.032), (0.125, 0.292, 1.185), rot_deg=(0.0, 0.0, -7.0), mat_idx=1, bevel=0.004, bevel_segs=1)
    add_cyl(bm, 0.022, 0.044, 14, (0.335, 0.266, 1.185), mat_idx=2)  # Elbow pivot joint
    add_box(bm, (0.35, 0.032, 0.030), (0.485, 0.190, 1.188), rot_deg=(0.0, 0.0, -27.0), mat_idx=1, bevel=0.004, bevel_segs=1)
    add_box(bm, (0.10, 0.020, 0.10), (0.635, 0.106, 1.19), rot_deg=(-2.0, 0.0, -24.0), mat_idx=1, bevel=0.003, bevel_segs=1)

    # Seamless Single-Shell Curved 1500R 38" Ultrawide Monitor Housing (zero piano-teeth seams!)
    uw_w, uw_h, uw_d, uw_curve = 0.98, 0.43, 0.028, 0.055
    add_curved_monitor_housing(
        bm,
        width=uw_w,
        height=uw_h,
        depth=uw_d,
        curve_depth=uw_curve,
        bezel_w=0.015,
        center=(-0.06, 0.18, 1.185),
        segs_x=20,
        mat_body=1,
        mat_bezel=1,
    )
    # BenQ ScreenBar Halo + clamp saddle resting directly on top-center bezel
    add_box(bm, (0.068, 0.052, 0.024), (-0.06, 0.175, 1.404), mat_idx=1, bevel=0.004, bevel_segs=1)
    add_cyl(bm, 0.011, 0.46, 16, (-0.06, 0.150, 1.416), rot_deg=(0.0, 90.0, 0.0), mat_idx=1)
    add_box(bm, (0.42, 0.009, 0.007), (-0.06, 0.146, 1.406), mat_idx=5)

    # Vertical Side Code Monitor Housing (clean non-overlapping 4-rail front bezel)
    sec_xf = _xform((0.63, 0.09, 1.19), (-2.0, 0.0, -24.0))
    add_box(bm, (0.318, 0.024, 0.536), (0.0, 0.003, 0.0), mat_idx=1, bevel=0.004, bevel_segs=1, parent_xform=sec_xf)
    add_box(bm, (0.314, 0.007, 0.015), (0.0, -0.0105, 0.2605), mat_idx=1, parent_xform=sec_xf)
    add_box(bm, (0.314, 0.007, 0.015), (0.0, -0.0105, -0.2605), mat_idx=1, parent_xform=sec_xf)
    add_box(bm, (0.015, 0.0055, 0.504), (-0.151, -0.010, 0.0), mat_idx=1, parent_xform=sec_xf)
    add_box(bm, (0.015, 0.0055, 0.504), (0.151, -0.010, 0.0), mat_idx=1, parent_xform=sec_xf)

    # Custom CNC 75% Mechanical Keyboard (ALL keycaps & rotary knob share exact 4.5 deg tilt!)
    kb_xf = _xform((-0.08, -0.13, mat_top_z + 0.011), (4.5, 0.0, 0.0))
    add_box(bm, (0.348, 0.142, 0.022), (0.0, 0.0, 0.0), mat_idx=2, bevel=0.005, bevel_segs=1, parent_xform=kb_xf)
    # Brass/accent rotary volume encoder knob seated in top-right deck
    add_cyl(bm, 0.0105, 0.015, 14, (0.142, 0.048, 0.016), mat_idx=3, parent_xform=kb_xf)
    for kr in range(4):
        for kc in range(11):
            if kr == 0 and kc == 10:
                continue
            ky = 0.046 - kr * 0.028
            if kr == 3 and kc in (4, 5, 6):
                if kc == 5:
                    add_box(
                        bm,
                        (0.078, 0.020, 0.011),
                        (-0.140 + kc * 0.028, ky, 0.015),
                        mat_idx=6,
                        bevel=0.0018,
                        bevel_segs=1,
                        parent_xform=kb_xf,
                    )
                continue
            kx = -0.140 + kc * 0.028
            is_accent = (kr == 0 and kc == 0) or (kr == 2 and kc == 10)
            is_alpha = 1 <= kc <= 9 and kr < 3
            add_box(
                bm,
                (0.022, 0.020, 0.011),
                (kx, ky, 0.015),
                mat_idx=3 if is_accent else (6 if is_alpha else 1),
                bevel=0.0018,
                bevel_segs=1,
                parent_xform=kb_xf,
            )

    # Connected Coiled Aviator Cable (USB-C plug -> lead -> 9 coils -> GX16 plug -> rear lead to riser)
    cable_z = mat_top_z + 0.006
    add_cyl(bm, 0.005, 0.046, 10, (-0.185, -0.042, cable_z), rot_deg=(90.0, 0.0, 0.0), mat_idx=1)
    for c in range(9):
        add_torus_ring(
            bm,
            0.0095,
            0.0030,
            14,
            8,
            (-0.182 + c * 0.0068, -0.018, mat_top_z + 0.009),
            rot_deg=(0.0, 84.0, 0.0),
            mat_idx=1,
        )
    add_cyl(bm, 0.0062, 0.036, 12, (-0.104, -0.018, cable_z), rot_deg=(0.0, 90.0, 0.0), mat_idx=2)
    add_cyl(bm, 0.0032, 0.14, 10, (-0.088, 0.050, cable_z - 0.002), rot_deg=(90.0, 0.0, 0.0), mat_idx=1)

    # Sculpted Ergonomic Wireless Mouse (elongated contoured silhouette + scroll wheel)
    add_ergonomic_mouse(bm, (0.23, -0.13, mat_top_z - 0.001), mat_body=1, mat_wheel=2)

    # Lathed Ceramic Mug with Curved Handle & Espresso Inside + Cork Coaster seated cleanly atop desk mat
    add_cyl(bm, 0.052, 0.007, 24, (-0.43, -0.13, mat_top_z + 0.0020), mat_idx=0)
    add_lathe_profile(
        bm,
        [
            (0.0, 0.0, 6),
            (0.038, 0.0, 6),
            (0.042, 0.088, 6),
            (0.037, 0.088, 6),
            (0.035, 0.072, 1),
            (0.0, 0.072, 1),
        ],
        24,
        (-0.43, -0.13, mat_top_z + 0.0048),
    )
    add_torus_ring(
        bm,
        0.025,
        0.0055,
        16,
        8,
        (-0.466, -0.13, mat_top_z + 0.049),
        rot_deg=(90.0, 0.0, 0.0),
        mat_idx=6,
        arc_fraction=0.60,
        start_angle_deg=110.0,
    )

    # Articulated Conical Studio Task Lamp (fully closed shade + connected elbow knuckles!)
    add_cyl(bm, 0.076, 0.016, 24, (-0.74, 0.20, desk_top_z + 0.006), mat_idx=1)
    add_cyl(bm, 0.010, 0.44, 14, (-0.72, 0.19, 0.99), rot_deg=(-4.0, 6.0, 0.0), mat_idx=1)
    add_cyl(bm, 0.014, 0.026, 14, (-0.695, 0.175, 1.205), rot_deg=(90.0, 0.0, 0.0), mat_idx=2)  # Elbow knuckle
    add_cyl(bm, 0.0085, 0.24, 14, (-0.61, 0.145, 1.265), rot_deg=(12.0, 62.0, -18.0), mat_idx=2)
    add_lathe_profile(
        bm,
        [
            (0.0, 0.098, 1),
            (0.020, 0.095, 1),
            (0.068, 0.0, 1),
            (0.062, 0.004, 5),
            (0.0, 0.036, 5),
        ],
        24,
        (-0.51, 0.115, 1.275),
        rot_deg=(16.0, 22.0, 0.0),
    )

    finish_object(
        bm,
        "Workstation_Desk_Mesh",
        [
            mats["walnut_wood"],
            mats["dark_metal"],
            mats["silver_metal"],
            mats["accent_glow"],
            mats["woven_rug"],
            mats["warm_lamp"],
            mats["ceramic_cream"],
        ],
        parent=zone,
        uv_scale=1.1,
    )

    # Curved 1500R Primary Screen (1.6mm proud of recessed monitor bed -> crisp, zero Z-fighting)
    build_uv_screen_object(
        "Screen_Primary",
        width=0.946,
        height=0.396,
        material=mats["screen_glow"],
        parent=zone,
        location=(-0.06, 0.167, 1.185),
        curve_depth=0.055,
        segs_x=20,
    )
    # Flat Vertical Secondary Screen (1.6mm proud of bezel backing)
    build_uv_screen_object(
        "Screen_Secondary",
        width=0.286,
        height=0.504,
        material=mats["screen_glow"],
        parent=zone,
        location=(0.625, 0.078, 1.19),
        rot_deg=(-2.0, 0.0, -24.0),
    )

    # Sculpted Herman-Miller-Inspired Ergonomic Chair (`Anim_Studio_Chair`) — grounded on RUG_TOP_Z!
    bm_ch = bmesh.new()
    caster_r = 0.024
    caster_z = RUG_TOP_Z - 0.001 + caster_r  # Bottom sits cleanly on rug top (0.0365)

    # Central hub + pneumatic gas cylinder extending cleanly into under-seat tilt mechanism (non-coplanar top!)
    add_cyl(bm_ch, 0.034, 0.065, 16, (0.0, 0.0, caster_z + 0.058), mat_idx=0)
    add_cyl(bm_ch, 0.024, 0.31, 16, (0.0, 0.0, caster_z + 0.215), mat_idx=0)
    add_box(bm_ch, (0.18, 0.22, 0.056), (0.0, -0.02, 0.422), mat_idx=0, bevel=0.008, bevel_segs=1)

    for leg in range(5):
        la = (2.0 * math.pi * leg) / 5.0
        ca, sa = math.cos(la), math.sin(la)
        # Tapered aluminum 5-star arm + vertical caster stem + dual-wheel caster
        add_box(
            bm_ch,
            (0.30, 0.032, 0.024),
            (0.145 * ca, 0.145 * sa, caster_z + 0.052),
            rot_deg=(0.0, 7.0, math.degrees(la)),
            mat_idx=2,
            bevel=0.005,
            bevel_segs=1,
        )
        add_cyl(bm_ch, 0.011, 0.042, 10, (0.285 * ca, 0.285 * sa, caster_z + 0.022), mat_idx=0)
        add_cyl(
            bm_ch,
            caster_r,
            0.032,
            16,
            (0.285 * ca, 0.285 * sa, caster_z),
            rot_deg=(90.0, 0.0, math.degrees(la) + 90.0),
            mat_idx=0,
        )

    # Contoured waterfall seat cushion seated directly onto tilt mechanism
    add_box(bm_ch, (0.50, 0.47, 0.070), (0.0, 0.02, 0.472), rot_deg=(3.0, 0.0, 0.0), mat_idx=1, bevel=0.028, bevel_segs=2)
    # Continuous curved S-spine ergonomic backrest + connected aluminum Y-spine + headrest stalk!
    add_box(bm_ch, (0.45, 0.052, 0.21), (0.0, -0.205, 0.615), rot_deg=(-11.0, 0.0, 0.0), mat_idx=1, bevel=0.020, bevel_segs=2)
    add_box(bm_ch, (0.46, 0.050, 0.23), (0.0, -0.226, 0.815), rot_deg=(-3.0, 0.0, 0.0), mat_idx=1, bevel=0.020, bevel_segs=2)
    add_box(bm_ch, (0.42, 0.048, 0.155), (0.0, -0.220, 0.985), rot_deg=(6.0, 0.0, 0.0), mat_idx=1, bevel=0.020, bevel_segs=2)
    # Die-cast aluminum Y-spine connecting seat mechanism -> full backrest -> headrest!
    add_box(bm_ch, (0.058, 0.20, 0.032), (0.0, -0.155, 0.435), rot_deg=(8.0, 0.0, 0.0), mat_idx=2, bevel=0.006, bevel_segs=1)
    add_box(bm_ch, (0.054, 0.030, 0.61), (0.0, -0.258, 0.740), rot_deg=(-2.5, 0.0, 0.0), mat_idx=2, bevel=0.006, bevel_segs=1)
    add_box(bm_ch, (0.34, 0.026, 0.036), (0.0, -0.264, 0.86), mat_idx=2, bevel=0.005, bevel_segs=1)
    # Forward-angled headrest neck stalk bridging Y-spine top cleanly into contoured headrest!
    add_box(bm_ch, (0.042, 0.024, 0.165), (0.0, -0.236, 1.080), rot_deg=(-16.0, 0.0, 0.0), mat_idx=2, bevel=0.004, bevel_segs=1)
    add_box(bm_ch, (0.27, 0.054, 0.128), (0.0, -0.198, 1.150), rot_deg=(12.0, 0.0, 0.0), mat_idx=1, bevel=0.022, bevel_segs=2)

    # Sculpted cantilever armrests connected directly into under-seat frame
    for ax in (-0.27, 0.27):
        add_box(bm_ch, (0.14, 0.032, 0.024), (ax * 0.74, -0.05, 0.435), mat_idx=2, bevel=0.004, bevel_segs=1)
        add_box(bm_ch, (0.032, 0.040, 0.235), (ax, -0.055, 0.55), rot_deg=(-6.0, 0.0, 0.0), mat_idx=2, bevel=0.004, bevel_segs=1)
        add_box(bm_ch, (0.072, 0.24, 0.026), (ax, 0.01, 0.668), mat_idx=0, bevel=0.009, bevel_segs=2)

    chair_obj = finish_object(
        bm_ch,
        "Anim_Studio_Chair",
        [mats["dark_metal"], mats["chair_fabric"], mats["silver_metal"]],
        parent=zone,
        location=(-0.06, -0.66, 0.0),
        uv_scale=1.6,
    )
    chair_obj.rotation_euler.z = math.radians(-16.0)

    # Smart MagSafe Contact & Badge Dock (`Zone_ContactDock` seated cleanly on desktop!)
    contact_zone = bpy.data.objects.new("Zone_ContactDock", None)
    contact_zone.location = (-0.64, 1.06, desk_top_z - EMBED)
    bpy.context.collection.objects.link(contact_zone)
    contact_zone.parent = root

    bm_dock = bmesh.new()
    add_box(bm_dock, (0.22, 0.14, 0.018), (0.0, 0.0, 0.009), mat_idx=0, bevel=0.005, bevel_segs=1)
    # MagSafe aluminum pedestal + smartphone seated cleanly onto puck
    add_cyl(bm_dock, 0.0085, 0.105, 14, (0.048, 0.010, 0.058), rot_deg=(-18.0, 0.0, 0.0), mat_idx=0)
    add_cyl(bm_dock, 0.028, 0.010, 18, (0.048, -0.006, 0.104), rot_deg=(72.0, 0.0, 0.0), mat_idx=0)
    phone_xf = _xform((0.048, -0.013, 0.106), (-18.0, 0.0, -5.0))
    add_box(bm_dock, (0.072, 0.009, 0.146), (0.0, 0.0, 0.0), mat_idx=1, bevel=0.004, bevel_segs=1, parent_xform=phone_xf)
    add_box(bm_dock, (0.063, 0.003, 0.134), (0.0, -0.005, 0.0), mat_idx=2, parent_xform=phone_xf)
    # Metal business card holder on left of dock
    add_box(bm_dock, (0.095, 0.026, 0.022), (-0.052, 0.0, 0.026), mat_idx=1, bevel=0.0035, bevel_segs=1)
    card_xf = _xform((-0.052, 0.0, 0.054), (-10.0, 0.0, 0.0))
    add_box(bm_dock, (0.086, 0.004, 0.056), (0.0, 0.0, 0.0), mat_idx=0, bevel=0.0012, bevel_segs=1, parent_xform=card_xf)
    add_box(bm_dock, (0.074, 0.003, 0.006), (0.0, -0.0028, 0.014), mat_idx=2, parent_xform=card_xf)

    finish_object(
        bm_dock,
        "Contact_Smart_Dock",
        [mats["silver_metal"], mats["dark_metal"], mats["accent_glow"]],
        parent=contact_zone,
        uv_scale=2.0,
    )

    return zone, contact_zone
