"""
Master builder for Yongjin's High-Detail 3D Cyber-Loft Studio (`public/models/cyber-studio.glb`).
"""

from __future__ import annotations

import importlib
import sys
from pathlib import Path
import bpy
from mathutils import Vector

SCRIPT_DIR = Path("/Users/yongjinhuang/Documents/personal/portfolio/scripts/blender")
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import studio_helpers
import studio_furniture
import studio_tech_and_vibe

importlib.reload(studio_helpers)
importlib.reload(studio_furniture)
importlib.reload(studio_tech_and_vibe)

from studio_helpers import clear_scene, make_mat
from studio_furniture import build_room_shell_and_window, build_workstation_zone
from studio_tech_and_vibe import (
    build_ai_server_rack_zone,
    build_trophy_and_greenery_zone,
    build_vinyl_and_gaming_zone,
)

EXPORT_PATH = Path(
    "/Users/yongjinhuang/Documents/personal/portfolio/public/models/cyber-studio.glb"
)


def create_studio_materials() -> dict[str, bpy.types.Material]:
    return {
        "dark_metal": make_mat(
            "Mat_Dark_Metal", (0.09, 0.10, 0.13, 1.0), metallic=0.86, roughness=0.28
        ),
        "silver_metal": make_mat(
            "Mat_Silver_Metal", (0.74, 0.77, 0.82, 1.0), metallic=0.88, roughness=0.20
        ),
        "walnut_wood": make_mat(
            "Mat_Walnut_Wood", (0.26, 0.16, 0.095, 1.0), metallic=0.03, roughness=0.44
        ),
        "walnut_dark": make_mat(
            "Mat_Walnut_Dark", (0.18, 0.105, 0.062, 1.0), metallic=0.03, roughness=0.48
        ),
        "ceramic_cream": make_mat(
            "Mat_Ceramic_Cream", (0.86, 0.84, 0.80, 1.0), metallic=0.02, roughness=0.34
        ),
        "wall_plaster": make_mat(
            "Mat_Wall_Plaster", (0.14, 0.155, 0.19, 1.0), metallic=0.0, roughness=0.80
        ),
        "woven_rug": make_mat(
            "Mat_Woven_Rug", (0.13, 0.14, 0.175, 1.0), metallic=0.0, roughness=0.94
        ),
        "chair_fabric": make_mat(
            "Mat_Chair_Fabric", (0.16, 0.175, 0.215, 1.0), metallic=0.04, roughness=0.68
        ),
        "plant_green": make_mat(
            "Mat_Plant_Green", (0.13, 0.38, 0.21, 1.0), metallic=0.0, roughness=0.38
        ),
        "plant_deep": make_mat(
            "Mat_Plant_Deep", (0.07, 0.24, 0.13, 1.0), metallic=0.0, roughness=0.42
        ),
        "warm_lamp": make_mat(
            "Mat_Warm_Lamp",
            (1.0, 0.86, 0.64, 1.0),
            metallic=0.0,
            roughness=0.22,
            emission=(1.0, 0.80, 0.48, 1.0),
            emission_strength=3.6,
        ),
        "accent_glow": make_mat(
            "Mat_Accent_Glow",
            (1.0, 0.68, 0.16, 1.0),
            metallic=0.15,
            roughness=0.18,
            emission=(1.0, 0.66, 0.14, 1.0),
            emission_strength=3.8,
        ),
        "screen_glow": make_mat(
            "Mat_Screen_Glow",
            (0.10, 0.16, 0.26, 1.0),
            metallic=0.05,
            roughness=0.12,
            emission=(0.18, 0.45, 0.85, 1.0),
            emission_strength=2.0,
        ),
        "glass": make_mat(
            "Mat_Studio_Glass",
            (0.76, 0.86, 1.0, 0.20),
            metallic=0.1,
            roughness=0.06,
            alpha=0.20,
        ),
    }


def setup_preview_lighting_and_camera() -> None:
    scene = bpy.context.scene
    if scene.world is None:
        scene.world = bpy.data.worlds.new("CyberStudioWorld")
    scene.world.use_nodes = True
    bg = next(
        (n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND"), None
    )
    if bg:
        bg.inputs[0].default_value = (0.018, 0.022, 0.032, 1.0)
        bg.inputs[1].default_value = 0.85

    lights = [
        ("Key_Isometric", (4.2, -4.4, 4.6), (0.94, 0.96, 1.0), 420.0, 4.2),
        ("Window_Neon_Cyan", (-3.6, 0.2, 2.0), (0.35, 0.65, 1.0), 220.0, 2.6),
        ("Desk_Warm_Glow", (-0.2, 1.1, 1.65), (1.0, 0.76, 0.38), 140.0, 1.4),
    ]
    for name, loc, col, energy, size in lights:
        ld = bpy.data.lights.new(name=name, type="AREA")
        ld.color = col
        ld.energy = energy
        ld.size = size
        lo = bpy.data.objects.new(name, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = Vector(loc)
        lo.rotation_euler = (
            Vector((0.0, 0.3, 0.9)) - lo.location
        ).to_track_quat("-Z", "Y").to_euler()

    cam_d = bpy.data.cameras.new("Studio_Iso_Cam")
    cam_d.lens = 42.0
    cam_o = bpy.data.objects.new("Studio_Iso_Cam", cam_d)
    bpy.context.collection.objects.link(cam_o)
    cam_o.location = Vector((4.35, -4.65, 3.45))
    cam_o.rotation_euler = (
        Vector((-0.15, 0.35, 0.95)) - cam_o.location
    ).to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_o


def main() -> None:
    clear_scene()
    mats = create_studio_materials()

    root = bpy.data.objects.new("Cyber_Studio_Root", None)
    bpy.context.collection.objects.link(root)

    build_room_shell_and_window(root, mats)
    build_workstation_zone(root, mats)
    build_ai_server_rack_zone(root, mats)
    build_vinyl_and_gaming_zone(root, mats)
    build_trophy_and_greenery_zone(root, mats)

    setup_preview_lighting_and_camera()

    EXPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    for child in root.children_recursive:
        child.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=str(EXPORT_PATH),
        export_format="GLB",
        use_selection=True,
        export_apply=False,
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="EXPORT",
        export_cameras=False,
        export_lights=False,
    )

    tris = sum(
        sum(len(p.vertices) - 2 for p in o.data.polygons)
        for o in bpy.data.objects
        if o.type == "MESH"
    )
    kb = EXPORT_PATH.stat().st_size / 1024.0
    print(f"Built High-Detail Cyber Studio: {EXPORT_PATH} ({kb:.1f} KB raw, {tris} tris)")


if __name__ == "__main__":
    main()
