"""
Master builder for Yongjin's High-Detail 3D Cyber-Loft Studio (`public/models/cyber-studio.glb`).
Pipeline:
  1. P0 Hard-Surface Geometry + Weighted Normals + Unified Floor Elevations
  2. P1 Seamless Procedural PBR Textures (Walnut, Plaster, Weave, Brushed Metal)
        + Shared UV1 (`UVMap_AO`) Atlas & Cycles Ambient Occlusion Bake
  3. P2 Native glTF 2.0 Export with EXT_meshopt_compression + WebP Embedded Textures
"""

from __future__ import annotations

import argparse
import importlib
import sys
from pathlib import Path
import bpy
from mathutils import Vector

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import studio_helpers
import studio_materials
import studio_furniture
import studio_tech_and_vibe

importlib.reload(studio_helpers)
importlib.reload(studio_materials)
importlib.reload(studio_furniture)
importlib.reload(studio_tech_and_vibe)

from studio_helpers import clear_scene
from studio_materials import create_studio_materials, unwrap_and_bake_studio_ao
from studio_furniture import build_room_shell_and_window, build_workstation_zone
from studio_tech_and_vibe import (
    build_ai_server_rack_zone,
    build_trophy_and_greenery_zone,
    build_vinyl_and_gaming_zone,
)

REPO_ROOT = SCRIPT_DIR.parent.parent
DEFAULT_EXPORT_PATH = REPO_ROOT / "public" / "models" / "cyber-studio.glb"

GLASS_OBJECT_NAMES = {"Window_Glass", "Server_Rack_Glass", "Turntable_Dust_Cover"}
DISPLAY_OBJECT_NAMES = {
    "Screen_Primary",
    "Screen_Secondary",
    "Window_Scenery",
    "Poster_Art",
    "Arcade_Screen",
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


def build_scene(
    *,
    bake_ao: bool = True,
    ao_res: int = 1024,
    ao_samples: int = 32,
) -> tuple[bpy.types.Object, dict[str, bpy.types.Material]]:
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

    if bake_ao:
        # Bake one shared Cycles AO atlas across all unique solid studio meshes
        # (deduping instanced mesh datablocks like Anim_Rack_Fan_1..2 & Anim_EQ_Bar_1..5)
        seen_meshes: set[bpy.types.Mesh] = set()
        bake_objs: list[bpy.types.Object] = []
        glass_objs: list[bpy.types.Object] = []
        for obj in bpy.data.objects:
            if obj.type != "MESH":
                continue
            if obj.name in GLASS_OBJECT_NAMES:
                glass_objs.append(obj)
                continue
            if obj.name in DISPLAY_OBJECT_NAMES or obj.name.startswith("Anim_EQ_Bar_"):
                continue
            if obj.data in seen_meshes:
                continue
            seen_meshes.add(obj.data)
            bake_objs.append(obj)

        ao_materials = [
            mats["dark_metal"],
            mats["silver_metal"],
            mats["walnut_wood"],
            mats["walnut_dark"],
            mats["ceramic_cream"],
            mats["wall_plaster"],
            mats["woven_rug"],
            mats["chair_fabric"],
            mats["plant_green"],
            mats["plant_deep"],
        ]
        unwrap_and_bake_studio_ao(
            bake_objects=bake_objs,
            glass_objects=glass_objs,
            ao_materials=ao_materials,
            resolution=ao_res,
            samples=ao_samples,
        )

    return root, mats


def export_studio_glb(root: bpy.types.Object, export_path: Path) -> None:
    export_path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    for child in root.children_recursive:
        child.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=str(export_path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=80,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
        export_cameras=False,
        export_lights=False,
    )


def _parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description="Build & export Cyber Studio GLB")
    parser.add_argument("--out", type=Path, default=DEFAULT_EXPORT_PATH)
    parser.add_argument("--save-blend", type=Path, default=None)
    parser.add_argument("--no-ao", action="store_true")
    parser.add_argument("--ao-res", type=int, default=1024)
    parser.add_argument("--ao-samples", type=int, default=32)
    return parser.parse_args(argv)


def main() -> None:
    args = _parse_args()
    root, _ = build_scene(
        bake_ao=not args.no_ao,
        ao_res=args.ao_res,
        ao_samples=args.ao_samples,
    )

    if args.save_blend is not None:
        args.save_blend.parent.mkdir(parents=True, exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(args.save_blend))

    export_studio_glb(root, args.out)

    depsgraph = bpy.context.evaluated_depsgraph_get()
    tris = 0
    for o in bpy.data.objects:
        if o.type == "MESH":
            me = o.evaluated_get(depsgraph).to_mesh()
            tris += sum(len(p.vertices) - 2 for p in me.polygons)
            o.evaluated_get(depsgraph).to_mesh_clear()
    kb = args.out.stat().st_size / 1024.0
    print(f"Built Cyber Studio: {args.out} ({kb:.1f} KB draco+webp, {tris} tris)")


if __name__ == "__main__":
    main()
