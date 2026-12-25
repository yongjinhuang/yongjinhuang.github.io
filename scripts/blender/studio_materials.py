"""
PBR material library, seamless procedural texture synthesis (numpy),
UV1 (`UVMap_AO`) atlas packing, and Cycles Ambient Occlusion baking for glTF/Web.
"""

from __future__ import annotations

import math
import bpy
import numpy as np


def _periodic_value_noise(
    h: int, w: int, grid_y: int, grid_x: int, seed: int
) -> np.ndarray:
    """Generates a mathematically seamless tileable smooth value-noise field in [0, 1]."""
    rng = np.random.default_rng(seed)
    grid = rng.random((grid_y, grid_x), dtype=np.float32)

    ys = np.linspace(0.0, grid_y, h, endpoint=False, dtype=np.float32)
    xs = np.linspace(0.0, grid_x, w, endpoint=False, dtype=np.float32)
    y0 = np.floor(ys).astype(np.int32) % grid_y
    x0 = np.floor(xs).astype(np.int32) % grid_x
    y1 = (y0 + 1) % grid_y
    x1 = (x0 + 1) % grid_x

    fy = ys - np.floor(ys)
    fx = xs - np.floor(xs)
    # Quintic smoothstep for C2 continuity across tile boundaries
    sy = fy * fy * fy * (fy * (fy * 6.0 - 15.0) + 10.0)
    sx = fx * fx * fx * (fx * (fx * 6.0 - 15.0) + 10.0)

    c00 = grid[np.ix_(y0, x0)]
    c10 = grid[np.ix_(y0, x1)]
    c01 = grid[np.ix_(y1, x0)]
    c11 = grid[np.ix_(y1, x1)]

    top = c00 * (1.0 - sx[None, :]) + c10 * sx[None, :]
    bot = c01 * (1.0 - sx[None, :]) + c11 * sx[None, :]
    return top * (1.0 - sy[:, None]) + bot * sy[:, None]


def _periodic_fbm(
    size: int, base_y: int, base_x: int, octaves: int, seed: int
) -> np.ndarray:
    acc = np.zeros((size, size), dtype=np.float32)
    amp = 1.0
    norm = 0.0
    for o in range(octaves):
        gy = min(size // 2, base_y * (2 ** o))
        gx = min(size // 2, base_x * (2 ** o))
        acc += amp * _periodic_value_noise(size, size, max(2, gy), max(2, gx), seed + o * 37)
        norm += amp
        amp *= 0.5
    return acc / max(norm, 1e-6)


def _height_to_normal_rgb(height: np.ndarray, strength: float) -> np.ndarray:
    """Converts a tileable heightfield in [0, 1] into an OpenGL (+Y) tangent normal RGB map."""
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5 * strength
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5 * strength
    nx = -dx
    ny = -dy
    nz = np.ones_like(height, dtype=np.float32)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz)
    rgb = np.stack(
        [
            nx * inv_len * 0.5 + 0.5,
            ny * inv_len * 0.5 + 0.5,
            nz * inv_len * 0.5 + 0.5,
        ],
        axis=-1,
    )
    return np.clip(rgb, 0.0, 1.0).astype(np.float32)


def _make_packed_image(
    name: str, rgb_or_gray: np.ndarray, colorspace: str = "Non-Color"
) -> bpy.types.Image:
    h, w = rgb_or_gray.shape[:2]
    if rgb_or_gray.ndim == 2:
        rgba = np.ones((h, w, 4), dtype=np.float32)
        rgba[..., 0] = rgb_or_gray
        rgba[..., 1] = rgb_or_gray
        rgba[..., 2] = rgb_or_gray
    else:
        rgba = np.ones((h, w, 4), dtype=np.float32)
        rgba[..., :3] = rgb_or_gray

    img = bpy.data.images.new(name=name, width=w, height=h, alpha=False)
    img.colorspace_settings.name = colorspace
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    return img


def _build_walnut_maps(
    size: int = 256,
    base_rgb: tuple[float, float, float] = (0.28, 0.165, 0.095),
    dark_rgb: tuple[float, float, float] = (0.14, 0.078, 0.042),
    seed: int = 11,
    prefix: str = "T_Walnut",
) -> dict[str, bpy.types.Image]:
    """Synthesizes fine straight-grained architectural walnut wood albedo, roughness & normal maps."""
    warp = _periodic_fbm(size, 2, 4, 3, seed)
    fine_fibers = _periodic_fbm(size, 4, 64, 3, seed + 101)
    xs = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)[None, :]
    ys = np.linspace(0.0, 1.0, size, endpoint=False, dtype=np.float32)[:, None]

    # Subtle straight cathedral wood rings with fine longitudinal pores (no wavy ripples)
    ring_phase = (xs * 18.0 + warp * 0.55 + 0.06 * np.sin(ys * 2.0 * math.pi)) * 2.0 * math.pi
    rings = 0.5 + 0.5 * np.sin(ring_phase)
    grain = np.clip(0.38 * (rings ** 1.2) + 0.62 * fine_fibers, 0.0, 1.0)

    b = np.array(base_rgb, dtype=np.float32)[None, None, :]
    d = np.array(dark_rgb, dtype=np.float32)[None, None, :]
    albedo = d * (1.0 - grain[..., None]) + b * grain[..., None]
    rough = np.clip(0.38 + (1.0 - grain) * 0.16, 0.28, 0.68)
    normal = _height_to_normal_rgb(grain, strength=0.75)

    return {
        "albedo": _make_packed_image(f"{prefix}_BC", albedo, "sRGB"),
        "roughness": _make_packed_image(f"{prefix}_R", rough, "Non-Color"),
        "normal": _make_packed_image(f"{prefix}_N", normal, "Non-Color"),
    }


def _build_plaster_maps(size: int = 512, seed: int = 43) -> dict[str, bpy.types.Image]:
    """Subtle architectural lime-plaster roughness + micro-normal (color-neutral for Light/Dark)."""
    broad = _periodic_fbm(size, 6, 6, 4, seed)
    fine = _periodic_fbm(size, 24, 24, 3, seed + 55)
    h = 0.65 * broad + 0.35 * fine
    rough = np.clip(0.76 + (h - 0.5) * 0.18, 0.65, 0.94)
    normal = _height_to_normal_rgb(h, strength=1.15)
    return {
        "roughness": _make_packed_image("T_Plaster_R", rough, "Non-Color"),
        "normal": _make_packed_image("T_Plaster_N", normal, "Non-Color"),
    }


def _build_weave_maps(
    size: int = 256,
    freq: int = 48,
    rough_base: float = 0.88,
    normal_strength: float = 2.0,
    seed: int = 71,
    prefix: str = "T_Rug",
) -> dict[str, bpy.types.Image]:
    """Seamless woven textile basket-weave roughness & micro-normal."""
    xs = np.linspace(0.0, freq * 2.0 * math.pi, size, endpoint=False, dtype=np.float32)[None, :]
    ys = np.linspace(0.0, freq * 2.0 * math.pi, size, endpoint=False, dtype=np.float32)[:, None]
    warp_thread = 0.5 + 0.5 * np.sin(xs)
    weft_thread = 0.5 + 0.5 * np.sin(ys)
    checker = ((np.floor(xs / math.pi) + np.floor(ys / math.pi)) % 2.0).astype(np.float32)
    weave = checker * warp_thread + (1.0 - checker) * weft_thread
    fiber_var = _periodic_fbm(size, 8, 8, 3, seed)
    h = 0.72 * weave + 0.28 * fiber_var
    rough = np.clip(rough_base + (0.5 - h) * 0.12, 0.55, 0.98)
    normal = _height_to_normal_rgb(h, strength=normal_strength)
    return {
        "roughness": _make_packed_image(f"{prefix}_R", rough, "Non-Color"),
        "normal": _make_packed_image(f"{prefix}_N", normal, "Non-Color"),
    }


def _build_brushed_metal_maps(
    size: int = 256, rough_min: float = 0.20, rough_max: float = 0.34, seed: int = 97, prefix: str = "T_Metal"
) -> dict[str, bpy.types.Image]:
    """Directional brushed anodized aluminum roughness + subtle micro-normal."""
    streaks = _periodic_fbm(size, 6, 48, 3, seed)
    rough = np.clip(rough_min + streaks * (rough_max - rough_min), 0.12, 0.55)
    normal = _height_to_normal_rgb(streaks, strength=0.65)
    return {
        "roughness": _make_packed_image(f"{prefix}_R", rough, "Non-Color"),
        "normal": _make_packed_image(f"{prefix}_N", normal, "Non-Color"),
    }


def _set_bsdf_input(
    bsdf: bpy.types.Node, candidates: tuple[str, ...], value
) -> None:
    for name in candidates:
        sock = bsdf.inputs.get(name)
        if sock is not None:
            sock.default_value = value
            return


def _wire_uv0_image(
    nt: bpy.types.NodeTree,
    img: bpy.types.Image,
    scale: tuple[float, float] = (1.0, 1.0),
) -> bpy.types.Node:
    uv = nt.nodes.new("ShaderNodeUVMap")
    uv.uv_map = "UVMap"
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (scale[0], scale[1], 1.0)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(uv.outputs["UV"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex.inputs["Vector"])
    return tex


def make_pbr_mat(
    name: str,
    color: tuple[float, float, float, float],
    *,
    metallic: float = 0.0,
    roughness: float = 0.5,
    emission: tuple[float, float, float, float] | None = None,
    emission_strength: float = 0.0,
    alpha: float = 1.0,
    coat_weight: float = 0.0,
    coat_roughness: float = 0.12,
    maps: dict[str, bpy.types.Image] | None = None,
    uv_scale: tuple[float, float] = (1.0, 1.0),
    normal_strength: float = 0.45,
) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    _set_bsdf_input(bsdf, ("Base Color",), color)
    _set_bsdf_input(bsdf, ("Metallic",), metallic)
    _set_bsdf_input(bsdf, ("Roughness",), roughness)
    _set_bsdf_input(bsdf, ("Alpha",), alpha)
    if coat_weight > 0.0:
        _set_bsdf_input(bsdf, ("Coat Weight",), coat_weight)
        _set_bsdf_input(bsdf, ("Coat Roughness",), coat_roughness)
    if alpha < 1.0 and hasattr(mat, "surface_render_method"):
        mat.surface_render_method = "BLENDED"
    if emission is not None and emission_strength > 0.0:
        _set_bsdf_input(bsdf, ("Emission Color", "Emission"), emission)
        _set_bsdf_input(bsdf, ("Emission Strength",), emission_strength)

    if maps:
        if "albedo" in maps:
            tex_c = _wire_uv0_image(nt, maps["albedo"], uv_scale)
            nt.links.new(tex_c.outputs["Color"], bsdf.inputs["Base Color"])
        if "roughness" in maps:
            tex_r = _wire_uv0_image(nt, maps["roughness"], uv_scale)
            nt.links.new(tex_r.outputs["Color"], bsdf.inputs["Roughness"])
        if "normal" in maps:
            tex_n = _wire_uv0_image(nt, maps["normal"], uv_scale)
            nmap = nt.nodes.new("ShaderNodeNormalMap")
            nmap.uv_map = "UVMap"
            nmap.inputs["Strength"].default_value = normal_strength
            nt.links.new(tex_n.outputs["Color"], nmap.inputs["Color"])
            nt.links.new(nmap.outputs["Normal"], bsdf.inputs["Normal"])

    mat.diffuse_color = color
    return mat


def create_studio_materials() -> dict[str, bpy.types.Material]:
    walnut_maps = _build_walnut_maps(
        size=256,
        base_rgb=(0.30, 0.18, 0.105),
        dark_rgb=(0.16, 0.09, 0.048),
        seed=11,
        prefix="T_Walnut_Light",
    )
    # Dark walnut reuses the shared grain roughness & normal maps to save texture VRAM & bytes
    walnut_dark_albedo = _build_walnut_maps(
        size=256,
        base_rgb=(0.20, 0.115, 0.068),
        dark_rgb=(0.10, 0.055, 0.030),
        seed=29,
        prefix="T_Walnut_Dark_Tmp",
    )
    # Remove unused duplicate roughness/normal images immediately
    bpy.data.images.remove(walnut_dark_albedo["roughness"])
    bpy.data.images.remove(walnut_dark_albedo["normal"])
    walnut_dark_albedo["albedo"].name = "T_Walnut_Dark_BC"
    walnut_dark_maps = {
        "albedo": walnut_dark_albedo["albedo"],
        "roughness": walnut_maps["roughness"],
        "normal": walnut_maps["normal"],
    }

    plaster_maps = _build_plaster_maps(size=256, seed=43)
    rug_maps = _build_weave_maps(
        size=256, freq=36, rough_base=0.90, normal_strength=2.2, seed=71, prefix="T_Rug"
    )
    fabric_maps = _build_weave_maps(
        size=256, freq=44, rough_base=0.72, normal_strength=1.4, seed=83, prefix="T_Fabric"
    )
    metal_rough_only = _build_brushed_metal_maps(
        size=256, rough_min=0.18, rough_max=0.34, seed=97, prefix="T_BrushedMetal"
    )
    bpy.data.images.remove(metal_rough_only["normal"])
    shared_metal_maps = {"roughness": metal_rough_only["roughness"]}

    return {
        "dark_metal": make_pbr_mat(
            "Mat_Dark_Metal",
            (0.085, 0.095, 0.12, 1.0),
            metallic=0.84,
            roughness=0.28,
            maps=shared_metal_maps,
            uv_scale=(2.2, 2.2),
        ),
        "silver_metal": make_pbr_mat(
            "Mat_Silver_Metal",
            (0.76, 0.79, 0.84, 1.0),
            metallic=0.90,
            roughness=0.20,
            maps=shared_metal_maps,
            uv_scale=(2.5, 2.5),
        ),
        "walnut_wood": make_pbr_mat(
            "Mat_Walnut_Wood",
            (0.26, 0.16, 0.095, 1.0),
            metallic=0.0,
            roughness=0.44,
            coat_weight=0.18,
            coat_roughness=0.28,
            maps=walnut_maps,
            uv_scale=(1.35, 0.75),
            normal_strength=0.16,
        ),
        "walnut_dark": make_pbr_mat(
            "Mat_Walnut_Dark",
            (0.18, 0.105, 0.062, 1.0),
            metallic=0.0,
            roughness=0.48,
            coat_weight=0.14,
            coat_roughness=0.32,
            maps=walnut_dark_maps,
            uv_scale=(1.35, 0.75),
            normal_strength=0.16,
        ),
        "ceramic_cream": make_pbr_mat(
            "Mat_Ceramic_Cream",
            (0.87, 0.85, 0.80, 1.0),
            metallic=0.0,
            roughness=0.30,
            coat_weight=0.25,
            coat_roughness=0.14,
        ),
        "wall_plaster": make_pbr_mat(
            "Mat_Wall_Plaster",
            (0.14, 0.155, 0.19, 1.0),
            metallic=0.0,
            roughness=0.82,
            maps=plaster_maps,
            uv_scale=(0.75, 0.75),
            normal_strength=0.28,
        ),
        "woven_rug": make_pbr_mat(
            "Mat_Woven_Rug",
            (0.14, 0.15, 0.185, 1.0),
            metallic=0.0,
            roughness=0.92,
            maps=rug_maps,
            uv_scale=(3.2, 3.2),
            normal_strength=0.45,
        ),
        "chair_fabric": make_pbr_mat(
            "Mat_Chair_Fabric",
            (0.17, 0.185, 0.225, 1.0),
            metallic=0.0,
            roughness=0.72,
            maps=fabric_maps,
            uv_scale=(3.5, 3.5),
            normal_strength=0.32,
        ),
        "plant_green": make_pbr_mat(
            "Mat_Plant_Green",
            (0.12, 0.36, 0.20, 1.0),
            metallic=0.0,
            roughness=0.36,
            coat_weight=0.15,
            coat_roughness=0.26,
        ),
        "plant_deep": make_pbr_mat(
            "Mat_Plant_Deep",
            (0.065, 0.22, 0.12, 1.0),
            metallic=0.0,
            roughness=0.40,
            coat_weight=0.12,
            coat_roughness=0.28,
        ),
        "warm_lamp": make_pbr_mat(
            "Mat_Warm_Lamp",
            (1.0, 0.88, 0.68, 1.0),
            metallic=0.0,
            roughness=0.20,
            emission=(1.0, 0.82, 0.50, 1.0),
            emission_strength=3.2,
        ),
        "accent_glow": make_pbr_mat(
            "Mat_Accent_Glow",
            (1.0, 0.68, 0.16, 1.0),
            metallic=0.15,
            roughness=0.18,
            emission=(1.0, 0.66, 0.14, 1.0),
            emission_strength=3.4,
        ),
        "screen_glow": make_pbr_mat(
            "Mat_Screen_Glow",
            (0.10, 0.16, 0.26, 1.0),
            metallic=0.05,
            roughness=0.12,
            emission=(0.18, 0.45, 0.85, 1.0),
            emission_strength=2.0,
        ),
        "glass": make_pbr_mat(
            "Mat_Studio_Glass",
            (0.76, 0.86, 1.0, 0.14),
            metallic=0.08,
            roughness=0.04,
            alpha=0.14,
            coat_weight=1.0,
            coat_roughness=0.04,
        ),
    }


def _get_or_create_gltf_output_group() -> bpy.types.NodeTree:
    ng = bpy.data.node_groups.get("glTF Material Output")
    if ng is None:
        ng = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
        ng.interface.new_socket(
            name="Occlusion", in_out="INPUT", socket_type="NodeSocketFloat"
        )
    return ng


def unwrap_and_bake_studio_ao(
    bake_objects: list[bpy.types.Object],
    glass_objects: list[bpy.types.Object],
    ao_materials: list[bpy.types.Material],
    resolution: int = 1024,
    samples: int = 32,
) -> bpy.types.Image:
    """
    Creates a shared non-overlapping UV1 (`UVMap_AO`) atlas across `bake_objects`,
    bakes soft architectural Ambient Occlusion in Cycles, packs the result, and
    wires it to every PBR material's glTF Occlusion output (texCoord: 1).
    """
    # 1. Create UV1 layer on every target mesh (preserving UV0 `UVMap` as active render UV)
    for obj in bake_objects:
        me = obj.data
        uv1 = me.uv_layers.get("UVMap_AO") or me.uv_layers.new(name="UVMap_AO")
        me.uv_layers.active = uv1

    # 2. Multi-object Smart UV Project + tight pack into shared 0..1 atlas
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bake_objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = bake_objects[0]

    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(
        angle_limit=math.radians(66.0),
        island_margin=0.008,
        area_weight=0.0,
        correct_aspect=True,
        scale_to_bounds=False,
    )
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(margin=0.008, rotate=True)
    bpy.ops.object.mode_set(mode="OBJECT")

    # 3. Create target AO image & active bake Image Texture node on every target material
    ao_img = bpy.data.images.new(
        name="T_Studio_AO", width=resolution, height=resolution, alpha=False
    )
    ao_img.colorspace_settings.name = "Non-Color"

    # Collect every material assigned to any bake object so Cycles has an active image node
    all_assigned_mats: set[bpy.types.Material] = set()
    for obj in bake_objects:
        for slot in obj.material_slots:
            if slot.material is not None:
                all_assigned_mats.add(slot.material)

    temp_nodes: list[tuple[bpy.types.NodeTree, bpy.types.Node]] = []
    for mat in all_assigned_mats:
        nt = mat.node_tree
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.name = "AO_Bake_Target"
        tex.image = ao_img
        uvm = nt.nodes.new("ShaderNodeUVMap")
        uvm.uv_map = "UVMap_AO"
        nt.links.new(uvm.outputs["UV"], tex.inputs["Vector"])
        nt.nodes.active = tex
        temp_nodes.append((nt, tex))

    # 4. Hide transparent glass during AO bake so interiors stay bright and crisp
    prev_hide: list[tuple[bpy.types.Object, bool]] = []
    for g in glass_objects:
        prev_hide.append((g, g.hide_render))
        g.hide_render = True

    scene = bpy.context.scene
    prev_engine = scene.render.engine
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.use_denoising = False
    scene.world.light_settings.distance = 0.55 if hasattr(scene.world, "light_settings") else 0.55

    # Configure short-radius architectural contact AO via Cycles AO bake settings
    scene.render.bake.margin = 10
    scene.render.bake.margin_type = "EXTEND"
    scene.render.bake.use_clear = True

    bpy.ops.object.select_all(action="DESELECT")
    for obj in bake_objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = bake_objects[0]

    bpy.ops.object.bake(type="AO")

    # Mild contrast lift so deep crevices stay soft rather than crushed black
    px = np.empty(resolution * resolution * 4, dtype=np.float32)
    ao_img.pixels.foreach_get(px)
    px = px.reshape((resolution, resolution, 4))
    rgb = np.clip(0.24 + 0.76 * (px[..., :3] ** 0.88), 0.0, 1.0)
    px[..., :3] = rgb
    px[..., 3] = 1.0
    ao_img.pixels.foreach_set(px.ravel())
    ao_img.pack()

    # Restore glass visibility, render engine, and active UV0 (`UVMap`)
    for g, was_hidden in prev_hide:
        g.hide_render = was_hidden
    scene.render.engine = prev_engine

    for obj in bake_objects:
        uv0 = obj.data.uv_layers.get("UVMap")
        if uv0 is not None:
            obj.data.uv_layers.active = uv0
            obj.data.uv_layers.active_render = uv0

    # 5. Wire AO image to glTF Material Output (Occlusion) ONLY on shaded PBR materials
    # (Skip emissive/screen/glass materials so glows & screens stay 100% pure!)
    gltf_out_group = _get_or_create_gltf_output_group()
    ao_mat_set = set(ao_materials)
    for nt, tex in temp_nodes:
        # Remove temporary node from materials that should NOT carry AO
        mat_owner = next((m for m in all_assigned_mats if m.node_tree == nt), None)
        if mat_owner in ao_mat_set:
            grp = nt.nodes.new("ShaderNodeGroup")
            grp.node_tree = gltf_out_group
            nt.links.new(tex.outputs["Color"], grp.inputs["Occlusion"])
        else:
            nt.nodes.remove(tex)

    return ao_img
