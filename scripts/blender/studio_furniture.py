"""
Refined Room Architecture, Venetian-Blind Picture Window, Curved 1500R Ultrawide
Workstation, Coiled Aviator Keyboard, Sculpted Ergonomic Chair & Smart Contact Dock.
"""

from __future__ import annotations

import math
import bmesh
import bpy
from studio_helpers import (
    add_box,
    add_cyl,
    add_lathe_profile,
    add_torus_ring,
    build_uv_screen_object,
    finish_object,
)


def build_room_shell_and_window(
    root: bpy.types.Object, mats: dict[str, bpy.types.Material]
) -> None:
    bm = bmesh.new()
    # Materials:
    # 0: dark_metal, 1: walnut_wood, 2: walnut_dark, 3: wall_plaster, 4: accent_glow, 5: woven_rug, 6: warm_lamp
    add_box(bm, (4.68, 4.28, 0.18), (0.0, 0.0, -0.09), mat_idx=0, bevel=0.018)

    # Multi-tone staggered walnut floor planks (real architectural wood rhythm!)
    plank_w = 4.4 / 16.0
    for col in range(16):
        px = -2.2 + plank_w * (col + 0.5)
        split_y = -0.35 if col % 2 == 0 else 0.45
        y_len_a = split_y - (-1.98)
        y_len_b = 1.98 - split_y
        add_box(
            bm,
            (plank_w - 0.006, y_len_a - 0.006, 0.024),
            (px, -1.98 + y_len_a * 0.5, 0.012),
            mat_idx=1 if (col % 3 != 0) else 2,
            bevel=0.003,
        )
        add_box(
            bm,
            (plank_w - 0.006, y_len_b - 0.006, 0.024),
            (px, split_y + y_len_b * 0.5, 0.012),
            mat_idx=2 if (col % 2 == 0) else 1,
            bevel=0.003,
        )

    # Back Wall (starts cleanly at X = -2.16 flush with left wall inner face; Z >= 0.0 -> zero corner Z-fighting!)
    add_box(bm, (4.50, 0.16, 2.73), (0.09, 2.04, 1.365), mat_idx=3, bevel=0.006)
    add_box(bm, (4.26, 0.036, 0.026), (0.09, 1.94, 2.67), mat_idx=4)
    add_box(bm, (0.036, 3.80, 0.026), (-2.12, 0.01, 2.67), mat_idx=4)

    # Dark acoustic felt backing behind the wood slats
    add_box(bm, (1.88, 0.015, 2.52), (0.08, 1.955, 1.34), mat_idx=0)
    for s in range(17):
        sx = -0.82 + s * 0.112
        add_box(
            bm,
            (0.048, 0.036, 2.50),
            (sx, 1.94, 1.34),
            mat_idx=1 if s % 2 == 0 else 2,
            bevel=0.004,
        )

    # Left Picture Window Wall (X in [-2.34, -2.16]; Z in [0.00, 2.73]; cutout Y in [-1.09, +1.19], Z in [0.77, 2.37])
    add_box(bm, (0.18, 4.14, 0.77), (-2.25, 0.05, 0.385), mat_idx=3, bevel=0.006)
    add_box(bm, (0.18, 4.14, 0.36), (-2.25, 0.05, 2.55), mat_idx=3, bevel=0.006)
    add_box(bm, (0.18, 0.93, 1.60), (-2.25, -1.555, 1.57), mat_idx=3, bevel=0.004)
    add_box(bm, (0.18, 0.93, 1.60), (-2.25, 1.655, 1.57), mat_idx=3, bevel=0.004)
    # Sealed exterior recess backing strictly behind X = -2.34
    add_box(bm, (0.04, 2.36, 1.68), (-2.365, 0.05, 1.57), mat_idx=3)

    # Seamless Non-Coplanar Walnut Window Sill (inner bed + proud lip meet cleanly with zero air gap & zero wall coplanarity!)
    add_box(bm, (0.15, 2.276, 0.034), (-2.225, 0.05, 0.788), mat_idx=1, bevel=0.003)
    add_box(bm, (0.105, 2.40, 0.034), (-2.098, 0.05, 0.788), mat_idx=1, bevel=0.004)

    # Recessed Anodized Window Casement & Mullion (strictly inside X in [-2.30, -2.20])
    add_box(bm, (0.10, 2.276, 0.034), (-2.25, 0.05, 2.352), mat_idx=0, bevel=0.003)
    add_box(bm, (0.10, 0.034, 1.53), (-2.25, -1.071, 1.570), mat_idx=0)
    add_box(bm, (0.10, 0.034, 1.53), (-2.25, 1.171, 1.570), mat_idx=0)
    add_box(bm, (0.08, 0.030, 1.53), (-2.25, 0.05, 1.570), mat_idx=0)  # Vertical mullion

    # Architectural Wooden Venetian Blinds (upper 42% of window, cleanly inside casement)
    add_box(bm, (0.07, 2.18, 0.050), (-2.19, 0.05, 2.30), mat_idx=2, bevel=0.004)
    for sl in range(10):
        sz = 2.23 - sl * 0.052
        add_box(
            bm,
            (0.040, 2.16, 0.006),
            (-2.19, 0.05, sz),
            rot_deg=(0.0, 26.0, 0.0),
            mat_idx=1,
        )
    add_box(bm, (0.042, 2.16, 0.016), (-2.19, 0.05, 1.70), mat_idx=2, bevel=0.003)

    # Cozy Bauhaus Mushroom Glass Lamp sitting cleanly atop the sill (Z = 0.810)
    add_lathe_profile(
        bm,
        [
            (0.001, 0.0, 2),
            (0.048, 0.0, 2),
            (0.036, 0.11, 2),
            (0.022, 0.14, 0),
        ],
        24,
        (-2.12, 0.88, 0.810),
    )
    add_lathe_profile(
        bm,
        [
            (0.022, 0.13, 6),
            (0.095, 0.14, 6),
            (0.088, 0.21, 6),
            (0.048, 0.25, 6),
            (0.002, 0.26, 6),
        ],
        28,
        (-2.12, 0.88, 0.810),
    )

    # Baseboards (non-overlapping corner butt joint!) & Two-Layer Textured Rug
    add_box(bm, (4.38, 0.024, 0.085), (0.07, 1.948, 0.068), mat_idx=0)
    add_box(bm, (0.024, 3.90, 0.085), (-2.148, -0.02, 0.068), mat_idx=0)
    add_box(bm, (2.42, 1.92, 0.014), (0.06, 0.54, 0.025), mat_idx=0, bevel=0.006)
    add_box(bm, (2.34, 1.84, 0.018), (0.06, 0.54, 0.028), mat_idx=5, bevel=0.008)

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
    )

    # Painted Twilight & City Bokeh Window Scenery Plane (flush inside window recess at X = -2.31)
    # Facing +X into the room (rot_deg = (0, 0, -90) turns local -Y into +X!)
    build_uv_screen_object(
        "Window_Scenery",
        width=2.24,
        height=1.54,
        material=mats["screen_glow"],
        parent=root,
        location=(-2.325, 0.05, 1.57),
        rot_deg=(0.0, 0.0, -90.0),
    )

    bm_glass = bmesh.new()
    add_box(bm_glass, (0.010, 2.16, 1.48), (-2.25, 0.05, 1.57), mat_idx=0)
    finish_object(bm_glass, "Window_Glass", [mats["glass"]], parent=root)


def build_workstation_zone(
    root: bpy.types.Object, mats: dict[str, bpy.types.Material]
) -> tuple[bpy.types.Object, bpy.types.Object]:
    zone = bpy.data.objects.new("Zone_Workstation", None)
    zone.location = (0.05, 1.28, 0.0)
    bpy.context.collection.objects.link(zone)
    zone.parent = root

    bm = bmesh.new()
    # Materials: 0: walnut_wood, 1: dark_metal, 2: silver_metal, 3: accent_glow, 4: woven_rug, 5: warm_lamp, 6: keycap_light
    # Chamfered walnut standing desktop + rear ambient LED strip + under-desk cable tray + dual-motor legs
    add_box(bm, (1.84, 0.80, 0.040), (0.0, 0.0, 0.75), mat_idx=0, bevel=0.010)
    add_box(bm, (1.74, 0.022, 0.016), (0.0, 0.39, 0.745), mat_idx=3)
    add_box(bm, (0.48, 0.14, 0.08), (0.15, 0.24, 0.69), mat_idx=1, bevel=0.006)  # Cable tray
    # Motorized height-controller paddle under front-right lip
    add_box(bm, (0.09, 0.06, 0.022), (0.66, -0.38, 0.722), mat_idx=1, bevel=0.004)
    add_box(bm, (0.032, 0.006, 0.010), (0.66, -0.412, 0.722), mat_idx=3)

    for lx in (-0.75, 0.75):
        add_box(bm, (0.072, 0.66, 0.034), (lx, 0.0, 0.036), mat_idx=1, bevel=0.008)
        add_box(bm, (0.068, 0.085, 0.42), (lx, 0.04, 0.25), mat_idx=1, bevel=0.005)
        add_box(bm, (0.056, 0.072, 0.38), (lx, 0.04, 0.56), mat_idx=2, bevel=0.004)  # Inner telescopic stage

    # Wool Felt Desk Mat + Walnut Monitor Riser + Brushed Aluminum Mac Studio
    add_box(bm, (0.94, 0.40, 0.006), (-0.04, -0.12, 0.773), mat_idx=4, bevel=0.003)
    add_box(bm, (1.08, 0.24, 0.022), (-0.02, 0.21, 0.868), mat_idx=0, bevel=0.005)
    for rx in (-0.43, 0.39):
        add_box(bm, (0.026, 0.19, 0.088), (rx, 0.21, 0.814), mat_idx=1, bevel=0.003)

    # Sculpted Mac Studio (rounded corners + front Thunderbolt slots + white status dot)
    add_box(bm, (0.195, 0.195, 0.084), (0.22, 0.21, 0.812), mat_idx=2, bevel=0.024, bevel_segs=3)
    add_box(bm, (0.045, 0.006, 0.008), (0.19, 0.112, 0.795), mat_idx=1)
    add_box(bm, (0.008, 0.006, 0.008), (0.28, 0.112, 0.795), mat_idx=5)

    # Articulated Pneumatic Monitor Arm
    add_cyl(bm, 0.028, 0.44, 18, (-0.08, 0.31, 1.08), mat_idx=1)
    add_box(bm, (0.24, 0.04, 0.036), (-0.06, 0.25, 1.18), rot_deg=(0.0, 0.0, 12.0), mat_idx=1, bevel=0.005)

    # Curved 1500R 38" Ultrawide Monitor Bezel (16 segments matching curved screen!)
    uw_w, uw_h, uw_curve = 0.98, 0.43, 0.055
    for seg in range(16):
        u = (seg + 0.5) / 16.0
        sx = -0.06 + (u - 0.5) * uw_w
        sy = 0.18 - uw_curve * (4.0 * (u - 0.5) ** 2)
        yaw_deg = math.degrees(math.atan(8.0 * uw_curve * (u - 0.5) / uw_w))
        add_box(
            bm,
            (uw_w / 16.0 + 0.003, 0.028, uw_h),
            (sx, sy, 1.185),
            rot_deg=(0.0, 0.0, yaw_deg),
            mat_idx=1,
            bevel=0.003,
        )
    # BenQ ScreenBar Halo mounted on top center of Ultrawide!
    add_cyl(bm, 0.011, 0.46, 16, (-0.06, 0.145, 1.415), rot_deg=(0.0, 90.0, 0.0), mat_idx=1)
    add_box(bm, (0.42, 0.010, 0.006), (-0.06, 0.140, 1.406), mat_idx=5)

    # Vertical Side Code Monitor Bezel
    add_box(
        bm,
        (0.32, 0.028, 0.54),
        (0.63, 0.09, 1.19),
        rot_deg=(-2.0, 0.0, -24.0),
        mat_idx=1,
        bevel=0.006,
    )

    # Custom CNC 75% Mechanical Keyboard + Two-Tone Keycaps + Rotary Knob + Coiled Aviator Cable!
    add_box(
        bm,
        (0.35, 0.142, 0.024),
        (-0.08, -0.13, 0.786),
        rot_deg=(4.5, 0.0, 0.0),
        mat_idx=2,
        bevel=0.006,
    )
    # Top-right brass/accent rotary volume encoder knob
    add_cyl(bm, 0.011, 0.016, 16, (0.072, -0.078, 0.804), mat_idx=3)
    for kr in range(4):
        for kc in range(11):
            if kr == 0 and kc == 10:
                continue  # Rotary knob slot
            # Bottom row wide spacebar
            if kr == 3 and kc in (4, 5, 6):
                if kc == 5:
                    add_box(bm, (0.078, 0.020, 0.012), (-0.225 + kc * 0.028, -0.082 - kr * 0.027, 0.801), mat_idx=6, bevel=0.002)
                continue
            kx = -0.225 + kc * 0.028
            ky = -0.082 - kr * 0.027
            is_accent = (kr == 0 and kc == 0) or (kr == 2 and kc == 10)
            is_alpha = 1 <= kc <= 9 and kr < 3
            add_box(
                bm,
                (0.022, 0.020, 0.012),
                (kx, ky, 0.801),
                mat_idx=3 if is_accent else (6 if is_alpha else 1),
                bevel=0.002,
            )

    # Coiled Aviator Cable on deskmat behind keyboard!
    for c in range(10):
        add_torus_ring(
            bm,
            0.011,
            0.0032,
            14,
            8,
            (-0.18 + c * 0.007, -0.02, 0.786),
            rot_deg=(0.0, 82.0, 0.0),
            mat_idx=2 if c == 9 else 1,
        )
    add_cyl(bm, 0.006, 0.032, 12, (-0.09, -0.02, 0.784), rot_deg=(0.0, 90.0, 0.0), mat_idx=2)  # GX16 Aviator plug

    # Sculpted Ergonomic Wireless Mouse (contoured dome + scroll wheel)
    add_lathe_profile(
        bm,
        [(0.032, 0.0, 1), (0.034, 0.014, 1), (0.022, 0.032, 1), (0.002, 0.036, 1)],
        20,
        (0.23, -0.13, 0.776),
    )
    add_cyl(bm, 0.007, 0.005, 12, (0.23, -0.105, 0.806), rot_deg=(0.0, 90.0, 0.0), mat_idx=2)

    # Lathed Ceramic Mug with Curved Handle & Espresso Inside + Cork Coaster
    add_cyl(bm, 0.052, 0.007, 24, (-0.43, -0.13, 0.774), mat_idx=0)
    add_lathe_profile(
        bm,
        [
            (0.002, 0.0, 6),
            (0.038, 0.0, 6),
            (0.042, 0.088, 6),
            (0.037, 0.088, 6),
            (0.035, 0.072, 1),  # Dark espresso surface inside!
            (0.002, 0.072, 1),
        ],
        24,
        (-0.43, -0.13, 0.778),
    )
    add_torus_ring(
        bm,
        0.024,
        0.0055,
        18,
        8,
        (-0.47, -0.13, 0.822),
        rot_deg=(90.0, 0.0, 0.0),
        mat_idx=6,
        arc_fraction=0.55,
    )

    # Warm Conical Studio Task Lamp on left of desk
    add_cyl(bm, 0.076, 0.014, 24, (-0.74, 0.20, 0.777), mat_idx=1)
    add_cyl(bm, 0.010, 0.44, 14, (-0.74, 0.20, 0.99), rot_deg=(-8.0, 8.0, 0.0), mat_idx=1)
    add_cyl(bm, 0.009, 0.30, 14, (-0.64, 0.16, 1.26), rot_deg=(0.0, 56.0, -18.0), mat_idx=2)
    add_lathe_profile(
        bm,
        [(0.018, 0.09, 1), (0.068, 0.0, 1), (0.062, 0.005, 5), (0.002, 0.03, 5)],
        24,
        (-0.52, 0.11, 1.28),
        rot_deg=(18.0, 22.0, 0.0),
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
    )

    # Curved 1500R Primary Screen + Flat Vertical Secondary Screen (both strictly facing -Y!)
    build_uv_screen_object(
        "Screen_Primary",
        width=0.94,
        height=0.395,
        material=mats["screen_glow"],
        parent=zone,
        location=(-0.06, 0.152, 1.185),
        curve_depth=0.055,
        segs_x=16,
    )
    build_uv_screen_object(
        "Screen_Secondary",
        width=0.288,
        height=0.505,
        material=mats["screen_glow"],
        parent=zone,
        location=(0.622, 0.073, 1.19),
        rot_deg=(-2.0, 0.0, -24.0),
    )

    # Sculpted Herman-Miller-Inspired Ergonomic Chair (`Anim_Studio_Chair`)
    bm_ch = bmesh.new()
    # Pneumatic cylinder + 5-star curved aluminum base + twin-wheel casters
    add_cyl(bm_ch, 0.026, 0.30, 18, (0.0, 0.0, 0.25), mat_idx=0)
    for leg in range(5):
        la = (2.0 * math.pi * leg) / 5.0
        ca, sa = math.cos(la), math.sin(la)
        add_box(
            bm_ch,
            (0.31, 0.034, 0.026),
            (0.15 * ca, 0.15 * sa, 0.082),
            rot_deg=(0.0, 9.0, math.degrees(la)),
            mat_idx=2,
            bevel=0.006,
        )
        # Dual-wheel caster roller
        add_cyl(
            bm_ch,
            0.026,
            0.032,
            16,
            (0.295 * ca, 0.295 * sa, 0.028),
            rot_deg=(90.0, 0.0, math.degrees(la) + 90.0),
            mat_idx=0,
        )

    # Contoured waterfall seat cushion (heavily beveled multi-segment cushion!)
    add_box(bm_ch, (0.50, 0.47, 0.072), (0.0, 0.02, 0.44), rot_deg=(3.0, 0.0, 0.0), mat_idx=1, bevel=0.032, bevel_segs=3)
    # Curved S-spine ergonomic backrest (3 smoothly angled lumbar->thoracic->shoulder bands + aluminum spine!)
    add_box(bm_ch, (0.45, 0.052, 0.22), (0.0, -0.205, 0.60), rot_deg=(-12.0, 0.0, 0.0), mat_idx=1, bevel=0.022, bevel_segs=3)
    add_box(bm_ch, (0.46, 0.050, 0.24), (0.0, -0.228, 0.80), rot_deg=(-3.0, 0.0, 0.0), mat_idx=1, bevel=0.022, bevel_segs=3)
    add_box(bm_ch, (0.42, 0.048, 0.16), (0.0, -0.222, 0.97), rot_deg=(6.0, 0.0, 0.0), mat_idx=1, bevel=0.022, bevel_segs=3)
    # Contoured headrest + Die-cast aluminum Y-spine on rear of chair
    add_box(bm_ch, (0.27, 0.054, 0.13), (0.0, -0.20, 1.135), rot_deg=(12.0, 0.0, 0.0), mat_idx=1, bevel=0.024, bevel_segs=3)
    add_box(bm_ch, (0.055, 0.035, 0.56), (0.0, -0.252, 0.72), rot_deg=(-4.0, 0.0, 0.0), mat_idx=2, bevel=0.008)
    add_box(bm_ch, (0.34, 0.030, 0.04), (0.0, -0.258, 0.85), mat_idx=2, bevel=0.006)
    # Sculpted cantilever armrests
    for ax in (-0.27, 0.27):
        add_box(bm_ch, (0.032, 0.042, 0.21), (ax, -0.06, 0.54), rot_deg=(-8.0, 0.0, 0.0), mat_idx=2, bevel=0.005)
        add_box(bm_ch, (0.072, 0.24, 0.026), (ax, 0.01, 0.645), mat_idx=0, bevel=0.010, bevel_segs=2)

    chair_obj = finish_object(
        bm_ch,
        "Anim_Studio_Chair",
        [mats["dark_metal"], mats["chair_fabric"], mats["silver_metal"]],
        parent=zone,
        location=(-0.06, -0.66, 0.0),
    )
    chair_obj.rotation_euler.z = math.radians(-16.0)

    # Smart MagSafe Contact & Badge Dock (`Zone_ContactDock`)
    contact_zone = bpy.data.objects.new("Zone_ContactDock", None)
    contact_zone.location = (-0.64, 1.06, 0.77)
    bpy.context.collection.objects.link(contact_zone)
    contact_zone.parent = root

    bm_dock = bmesh.new()
    add_box(bm_dock, (0.22, 0.14, 0.018), (0.0, 0.0, 0.009), mat_idx=0, bevel=0.006)
    # MagSafe aluminum pedestal + floating smartphone + engraved acrylic ID card
    add_cyl(bm_dock, 0.008, 0.11, 14, (0.048, 0.01, 0.062), rot_deg=(-18.0, 0.0, 0.0), mat_idx=0)
    add_cyl(bm_dock, 0.028, 0.008, 20, (0.048, -0.008, 0.105), rot_deg=(72.0, 0.0, 0.0), mat_idx=0)
    add_box(bm_dock, (0.072, 0.009, 0.148), (0.048, -0.015, 0.105), rot_deg=(-18.0, 0.0, -6.0), mat_idx=1, bevel=0.008)
    add_box(bm_dock, (0.064, 0.003, 0.136), (0.048, -0.020, 0.105), rot_deg=(-18.0, 0.0, -6.0), mat_idx=2)
    # Architectural metal business card holder on left of dock
    add_box(bm_dock, (0.095, 0.024, 0.022), (-0.052, 0.0, 0.026), mat_idx=1, bevel=0.004)
    add_box(bm_dock, (0.086, 0.004, 0.056), (-0.052, 0.0, 0.052), rot_deg=(-10.0, 0.0, 0.0), mat_idx=0, bevel=0.002)
    add_box(bm_dock, (0.076, 0.005, 0.006), (-0.052, -0.003, 0.068), rot_deg=(-10.0, 0.0, 0.0), mat_idx=2)

    finish_object(
        bm_dock,
        "Contact_Smart_Dock",
        [mats["silver_metal"], mats["dark_metal"], mats["accent_glow"]],
        parent=contact_zone,
    )

    return zone, contact_zone
