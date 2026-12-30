import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LofiBeatSynth } from './lofi-beat-synth';
import {
  HOTSPOT_STATION_IDS,
  OVERVIEW_LOOK_TARGET,
  OVERVIEW_ORBIT_DEFAULT,
  STATION_PRESETS,
  clampOrbitState,
  computeOverviewCameraPos,
  damp,
  resolveStationFromObjectName,
  type OrbitSphericalState,
  type StudioStationId,
} from './studio-camera-presets';
import {
  createStudioProceduralTextures,
  type StudioProceduralTextures,
} from './studio-screen-textures';

export interface CyberStudioSceneOptions {
  readonly canvas: HTMLCanvasElement;
  readonly initialTheme: 'light' | 'dark';
  readonly initialAccentHex: string;
  readonly pinElementsRef: {
    current: Partial<
      Record<Exclude<StudioStationId, 'overview'>, HTMLElement | null>
    >;
  };
  readonly onReady?: () => void;
  readonly onSelectStation?: (station: StudioStationId) => void;
  readonly onHoverStation?: (
    station: Exclude<StudioStationId, 'overview'> | null
  ) => void;
  readonly onBeatStateChange?: (playing: boolean, stationIdx: number) => void;
  readonly onContextFailure?: () => void;
}

const STUDIO_MODEL_URL = '/models/cyber-studio.glb';

export class CyberStudioSceneController {
  private readonly opts: CyberStudioSceneOptions;
  private renderer: THREE.WebGLRenderer | null = null;
  private pmrem: THREE.PMREMGenerator | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(38, 1, 0.1, 45);
  private readonly timer = new THREE.Timer();
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2(-99, -99);

  public readonly beatSynth = new LofiBeatSynth();
  private readonly eqLevels = new Float32Array(6);

  // Camera & orbit state
  private activeStation: StudioStationId = 'overview';
  private hoveredStation: Exclude<StudioStationId, 'overview'> | null = null;
  private targetOrbit: OrbitSphericalState = { ...OVERVIEW_ORBIT_DEFAULT };
  private smoothOrbit: OrbitSphericalState = { ...OVERVIEW_ORBIT_DEFAULT };
  private readonly currentCamPos = new THREE.Vector3(3.95, 3.98, 4.02);
  private readonly currentLookAt = new THREE.Vector3(...OVERVIEW_LOOK_TARGET);
  private readonly targetCamPos = new THREE.Vector3();
  private readonly targetLookAt = new THREE.Vector3();
  private readonly projScratch = new THREE.Vector3();

  private pointerNormX = 0;
  private pointerNormY = 0;

  // Interactive & animated scene references
  private pickableMeshes: THREE.Object3D[] = [];
  private vinylPlatter: THREE.Object3D | null = null;
  private studioChair: THREE.Object3D | null = null;
  private rackFans: THREE.Object3D[] = [];
  private eqBars: THREE.Object3D[] = [];
  private chairRestRotY = 0;

  // Live procedural screen & scenery textures
  private textures: StudioProceduralTextures | null = null;
  private lastScreenDrawTime = -1;

  // Dynamic lighting & materials
  private keyLight!: THREE.DirectionalLight;
  private windowLight!: THREE.SpotLight;
  private deskWarmLight!: THREE.PointLight;
  private rackAccentLight!: THREE.PointLight;
  private hemiLight!: THREE.HemisphereLight;
  private accentGlowMat: THREE.MeshStandardMaterial | null = null;
  private wallMaterial: THREE.MeshStandardMaterial | null = null;
  private aoMaterials: THREE.MeshStandardMaterial[] = [];
  private createdMaterials: THREE.Material[] = [];

  private themeMode: 'light' | 'dark';
  private accentHex: string;
  private readonly currentAccent = new THREE.Color();
  private readonly targetAccent = new THREE.Color();
  private readonly currentBg = new THREE.Color();
  private readonly targetBg = new THREE.Color();

  private isLowPower = false;
  private reducedMotion = false;
  private tabHidden = false;
  private disposed = false;
  private viewportWidth = 1;
  private viewportHeight = 1;
  private canvasLeft = 0;
  private canvasTop = 0;
  private cleanupEvents: (() => void) | null = null;

  constructor(options: CyberStudioSceneOptions) {
    this.opts = options;
    this.themeMode = options.initialTheme;
    this.accentHex = options.initialAccentHex;
    this.currentAccent.set(options.initialAccentHex);
    this.targetAccent.set(options.initialAccentHex);
    this.currentBg.set(options.initialTheme === 'dark' ? '#0b0d13' : '#ebeef4');
    this.targetBg.copy(this.currentBg);
    this.beatSynth.setOnChange(() => {
      this.opts.onBeatStateChange?.(
        this.beatSynth.isPlaying,
        this.beatSynth.currentStationIndex
      );
    });
  }

  public async init(): Promise<void> {
    if (this.disposed) return;

    this.isLowPower =
      window.innerWidth < 768 ||
      (window.matchMedia('(pointer: coarse)').matches &&
        (navigator.hardwareConcurrency ?? 8) <= 4);
    this.reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: this.opts.canvas,
        antialias: !this.isLowPower,
        alpha: false,
        powerPreference: this.isLowPower ? 'default' : 'high-performance',
      });
    } catch {
      this.opts.onContextFailure?.();
      return;
    }

    this.renderer = renderer;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = this.themeMode === 'dark' ? 1.14 : 1.05;
    renderer.shadowMap.enabled = !this.isLowPower;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene.background = this.currentBg;
    this.scene.fog = new THREE.FogExp2(
      this.currentBg.getHex(),
      this.themeMode === 'dark' ? 0.042 : 0.026
    );

    this.handleResize();

    const pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem = pmrem;
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = this.themeMode === 'dark' ? 0.38 : 0.76;

    this.setupLights();
    this.textures = createStudioProceduralTextures(
      this.themeMode,
      this.accentHex
    );
    this.bindInteractionEvents();

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    const gltfLoader = new GLTFLoader().setDRACOLoader(dracoLoader);

    try {
      const gltf = await gltfLoader.loadAsync(STUDIO_MODEL_URL);
      dracoLoader.dispose();
      if (this.disposed) {
        this.disposeTree(gltf.scene);
        return;
      }
      this.mountStudioModel(gltf.scene);
    } catch {
      dracoLoader.dispose();
      if (!this.disposed) {
        this.opts.onContextFailure?.();
      }
      return;
    }

    try {
      await renderer.compileAsync(this.scene, this.camera);
    } catch {
      // Safe fallback
    }

    if (this.disposed || !this.renderer) return;

    // Render static shadow map once (room architecture doesn't move; saves shadow draws every frame!)
    if (renderer.shadowMap.enabled) {
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
    }

    this.timer.connect(document);
    this.stepFrame(0.016, 0);
    renderer.render(this.scene, this.camera);
    this.opts.onReady?.();

    renderer.setAnimationLoop(this.animate);
  }

  public setStation(station: StudioStationId): void {
    this.activeStation = station;
  }

  public toggleBeat(): boolean {
    return this.beatSynth.toggle();
  }

  public selectRadioStation(index: number): void {
    this.beatSynth.selectStation(index);
  }

  public setAccentColor(hex: string): void {
    this.accentHex = hex;
    this.targetAccent.set(hex);
    this.textures?.updateThemeStaticScreens(this.themeMode, hex);
    this.lastScreenDrawTime = -1;
  }

  public setThemeMode(mode: 'light' | 'dark'): void {
    this.themeMode = mode;
    this.targetBg.set(mode === 'dark' ? '#0b0d13' : '#ebeef4');
    if (this.renderer) {
      this.renderer.toneMappingExposure = mode === 'dark' ? 1.14 : 1.05;
      if (this.renderer.shadowMap.enabled) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
    this.scene.environmentIntensity = mode === 'dark' ? 0.38 : 0.76;
    this.applyLightingForTheme(mode);
    this.textures?.updateThemeStaticScreens(mode, this.accentHex);
    this.lastScreenDrawTime = -1;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;

    this.cleanupEvents?.();
    this.cleanupEvents = null;
    this.beatSynth.dispose();

    if (this.renderer) {
      this.renderer.setAnimationLoop(null);
    }
    this.timer.disconnect();
    this.timer.dispose();

    this.textures?.dispose();
    this.textures = null;
    this.keyLight?.shadow?.map?.dispose();
    this.keyLight?.dispose();
    this.windowLight?.dispose();
    this.deskWarmLight?.dispose();
    this.rackAccentLight?.dispose();
    this.hemiLight?.dispose();
    this.createdMaterials.forEach((m) => m.dispose());
    this.createdMaterials = [];
    this.aoMaterials = [];
    this.disposeTree(this.scene);

    this.envRT?.dispose();
    this.pmrem?.dispose();
    this.renderer?.dispose();
    this.renderer = null;
  }

  private setupLights(): void {
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e1b18, 0.55);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xf8fafc, 1.8);
    this.keyLight.position.set(4.5, 6.2, 4.8);
    if (!this.isLowPower) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 1.0;
      this.keyLight.shadow.camera.far = 16.0;
      const d = 3.4;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0008;
    }
    this.scene.add(this.keyLight);

    // Moonlight / Sunbeam streaming through the left Shanghai skyline window
    this.windowLight = new THREE.SpotLight(
      0x60a5fa,
      8.5,
      11.0,
      Math.PI * 0.28,
      0.55,
      1.3
    );
    this.windowLight.position.set(-4.2, 2.5, -0.1);
    this.windowLight.target.position.set(0.2, 0.4, -0.3);
    this.scene.add(this.windowLight);
    this.scene.add(this.windowLight.target);

    // Cozy warm architect desk lamp pool
    this.deskWarmLight = new THREE.PointLight(0xffb454, 2.2, 3.6, 1.6);
    this.deskWarmLight.position.set(-0.25, 1.38, -1.15);
    this.scene.add(this.deskWarmLight);

    // Dynamic accent glow from AI Server Rack & Desk LED strip
    this.rackAccentLight = new THREE.PointLight(
      this.currentAccent,
      2.6,
      4.2,
      1.6
    );
    this.rackAccentLight.position.set(1.25, 1.25, -1.05);
    this.scene.add(this.rackAccentLight);

    this.applyLightingForTheme(this.themeMode);
  }

  private applyLightingForTheme(mode: 'light' | 'dark'): void {
    if (!this.keyLight) return;
    if (mode === 'dark') {
      // Moody midnight cyber-loft: subtle cool key, vivid Shanghai neon window, cozy warm desk lamp
      this.hemiLight.intensity = 0.42;
      this.keyLight.color.set('#cbd5e1');
      this.keyLight.intensity = 1.05;
      this.windowLight.color.set('#38bdf8');
      this.windowLight.intensity = 9.5;
      this.deskWarmLight.intensity = 2.6;
      this.rackAccentLight.intensity = 3.1;
      this.wallMaterial?.color.set('#1a1d26');
      for (const m of this.aoMaterials) m.aoMapIntensity = 0.85;
    } else {
      // Sunlit Shanghai architect loft: golden morning sunlight through window, crisp plaster walls
      this.hemiLight.intensity = 1.05;
      this.keyLight.color.set('#fffbeb');
      this.keyLight.intensity = 2.35;
      this.windowLight.color.set('#fde68a');
      this.windowLight.intensity = 11.0;
      this.deskWarmLight.intensity = 1.1;
      this.rackAccentLight.intensity = 1.8;
      this.wallMaterial?.color.set('#cfd6e2');
      for (const m of this.aoMaterials) m.aoMapIntensity = 0.68;
    }
  }

  private mountStudioModel(root: THREE.Group): void {
    this.accentGlowMat = new THREE.MeshStandardMaterial({
      color: this.currentAccent.clone(),
      emissive: this.currentAccent.clone(),
      emissiveIntensity: 2.6,
      roughness: 0.2,
      metalness: 0.15,
    });

    const makeDisplayMat = (tex: THREE.CanvasTexture | undefined) =>
      new THREE.MeshBasicMaterial({
        map: tex ?? null,
        toneMapped: false,
        side: THREE.DoubleSide,
      });

    const primaryScreenMat = makeDisplayMat(this.textures?.primaryTexture);
    const secondaryScreenMat = makeDisplayMat(this.textures?.secondaryTexture);
    const windowSceneryMat = makeDisplayMat(this.textures?.windowTexture);
    const posterArtMat = makeDisplayMat(this.textures?.posterTexture);
    const arcadeScreenMat = makeDisplayMat(this.textures?.arcadeTexture);

    // Crisp low-haze smoked tempered glass so internal GPU blades & vinyl platter stay razor sharp
    const glassPhysicalMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.12,
      roughness: 0.04,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 0.9,
      depthWrite: false,
    });

    this.createdMaterials.push(
      this.accentGlowMat,
      primaryScreenMat,
      secondaryScreenMat,
      windowSceneryMat,
      posterArtMat,
      arcadeScreenMat,
      glassPhysicalMat
    );

    const replacedGlbMats = new Set<THREE.Material>();

    root.traverse((obj) => {
      if (obj.name === 'Anim_Vinyl_Platter') this.vinylPlatter = obj;
      if (obj.name === 'Anim_Studio_Chair') {
        this.studioChair = obj;
        this.chairRestRotY = obj.rotation.y;
      }
      if (obj.name.startsWith('Anim_Rack_Fan_')) this.rackFans.push(obj);
      if (obj.name.startsWith('Anim_EQ_Bar_')) this.eqBars.push(obj);

      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;

      const isGlassOrDisplay =
        mesh.name === 'Window_Glass' ||
        mesh.name === 'Server_Rack_Glass' ||
        mesh.name === 'Turntable_Dust_Cover' ||
        mesh.name === 'Window_Scenery';

      if (!this.isLowPower && !isGlassOrDisplay) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }

      // Register interactive station meshes for raycasting
      const station =
        resolveStationFromObjectName(mesh.name) ??
        resolveStationFromObjectName(mesh.parent?.name ?? '');
      if (station) {
        mesh.userData.stationId = station;
        this.pickableMeshes.push(mesh);
      }

      const recordOld = (m: THREE.Material | THREE.Material[]) => {
        if (Array.isArray(m)) m.forEach((x) => replacedGlbMats.add(x));
        else if (m) replacedGlbMats.add(m);
      };

      if (mesh.name === 'Screen_Primary') {
        recordOld(mesh.material);
        mesh.material = primaryScreenMat;
        return;
      }
      if (mesh.name === 'Screen_Secondary') {
        recordOld(mesh.material);
        mesh.material = secondaryScreenMat;
        return;
      }
      if (mesh.name === 'Window_Scenery') {
        recordOld(mesh.material);
        mesh.material = windowSceneryMat;
        return;
      }
      if (mesh.name === 'Poster_Art') {
        recordOld(mesh.material);
        mesh.material = posterArtMat;
        return;
      }
      if (mesh.name === 'Arcade_Screen') {
        recordOld(mesh.material);
        mesh.material = arcadeScreenMat;
        return;
      }

      const upgradeMat = (mat: THREE.Material): THREE.Material => {
        if (mat.name === 'Mat_Accent_Glow' && this.accentGlowMat) {
          replacedGlbMats.add(mat);
          return this.accentGlowMat;
        }
        if (mat.name === 'Mat_Wall_Plaster') {
          this.wallMaterial = mat as THREE.MeshStandardMaterial;
        }
        if (mat.name === 'Mat_Studio_Glass') {
          replacedGlbMats.add(mat);
          return glassPhysicalMat;
        }
        const std = mat as THREE.MeshStandardMaterial;
        if (std.isMeshStandardMaterial && std.aoMap) {
          if (!this.aoMaterials.includes(std)) {
            this.aoMaterials.push(std);
          }
        }
        return mat;
      };

      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map(upgradeMat);
      } else if (mesh.material) {
        mesh.material = upgradeMat(mesh.material);
      }
    });

    replacedGlbMats.forEach((m) => m.dispose());

    this.applyLightingForTheme(this.themeMode);
    this.scene.add(root);
  }

  private handleResize = (): void => {
    if (!this.renderer) return;
    const canvas = this.opts.canvas;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(
      1,
      Math.round(rect.width) || canvas.clientWidth || window.innerWidth
    );
    const h = Math.max(
      1,
      Math.round(rect.height) || canvas.clientHeight || window.innerHeight - 64
    );
    this.viewportWidth = w;
    this.viewportHeight = h;
    this.canvasLeft = rect.left;
    this.canvasTop = rect.top;
    const dpr = Math.min(
      window.devicePixelRatio || 1,
      this.isLowPower ? 1.5 : 2
    );
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  private bindInteractionEvents(): void {
    const canvas = this.opts.canvas;
    const activePointers = new Map<number, { x: number; y: number }>();
    let downX = 0;
    let downY = 0;
    let movedDist = 0;
    let multiTouchGesture = false;
    let lastPinchDist = 0;

    const getPinchDistance = (): number => {
      const pts = Array.from(activePointers.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    };

    const clearHover = () => {
      if (this.hoveredStation !== null) {
        this.hoveredStation = null;
        canvas.style.cursor = 'grab';
        this.opts.onHoverStation?.(null);
      }
    };

    const resetPointers = () => {
      for (const pid of activePointers.keys()) {
        if (canvas.hasPointerCapture(pid)) {
          try {
            canvas.releasePointerCapture(pid);
          } catch {
            // Ignore already-released pointer captures
          }
        }
      }
      activePointers.clear();
      multiTouchGesture = false;
      lastPinchDist = 0;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic pointer capture failures
      }

      if (activePointers.size === 1) {
        downX = e.clientX;
        downY = e.clientY;
        movedDist = 0;
        multiTouchGesture = false;
      } else if (activePointers.size >= 2) {
        multiTouchGesture = true;
        lastPinchDist = getPinchDistance();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const tracked = activePointers.get(e.pointerId);
      const w = Math.max(1, this.viewportWidth);
      const h = Math.max(1, this.viewportHeight);
      this.pointerNormX = ((e.clientX - this.canvasLeft) / w) * 2 - 1;
      this.pointerNormY = -(((e.clientY - this.canvasTop) / h) * 2 - 1);
      this.pointerNdc.set(this.pointerNormX, this.pointerNormY);

      if (tracked) {
        const prevX = tracked.x;
        const prevY = tracked.y;
        tracked.x = e.clientX;
        tracked.y = e.clientY;

        if (activePointers.size >= 2) {
          multiTouchGesture = true;
          const dist = getPinchDistance();
          if (
            lastPinchDist > 0 &&
            dist > 0 &&
            this.activeStation === 'overview'
          ) {
            const delta = lastPinchDist - dist;
            this.targetOrbit = clampOrbitState({
              ...this.targetOrbit,
              radius: this.targetOrbit.radius + delta * 0.012,
            });
          }
          lastPinchDist = dist;
          return;
        }

        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        movedDist = Math.max(
          movedDist,
          Math.hypot(e.clientX - downX, e.clientY - downY)
        );

        if (this.activeStation === 'overview') {
          this.targetOrbit = clampOrbitState({
            azimuth: this.targetOrbit.azimuth - dx * 0.0052,
            polar: this.targetOrbit.polar - dy * 0.0042,
            radius: this.targetOrbit.radius,
          });
        }
        return;
      }

      // Skip hover raycast when pointer is over UI drawers, cards, or navbar
      if (e.target !== canvas) {
        clearHover();
        return;
      }

      // Hover raycast for interactive 3D furniture
      if (e.pointerType === 'mouse' && this.pickableMeshes.length > 0) {
        this.raycaster.setFromCamera(this.pointerNdc, this.camera);
        const hits = this.raycaster.intersectObjects(
          this.pickableMeshes,
          false
        );
        const hitStation =
          (hits[0]?.object.userData.stationId as
            Exclude<StudioStationId, 'overview'> | undefined) ?? null;

        if (hitStation !== this.hoveredStation) {
          this.hoveredStation = hitStation;
          canvas.style.cursor = hitStation ? 'pointer' : 'grab';
          this.opts.onHoverStation?.(hitStation);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
      if (canvas.hasPointerCapture(e.pointerId)) {
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore already-released capture
        }
      }

      if (activePointers.size > 0) {
        lastPinchDist = activePointers.size >= 2 ? getPinchDistance() : 0;
        return;
      }

      const wasMultiTouch = multiTouchGesture;
      multiTouchGesture = false;
      lastPinchDist = 0;

      // Clean click (< 6px drag travel, single pointer) -> raycast 3D station!
      if (!wasMultiTouch && movedDist < 6 && this.pickableMeshes.length > 0) {
        const w = Math.max(1, this.viewportWidth);
        const h = Math.max(1, this.viewportHeight);
        this.pointerNdc.set(
          ((e.clientX - this.canvasLeft) / w) * 2 - 1,
          -(((e.clientY - this.canvasTop) / h) * 2 - 1)
        );
        this.raycaster.setFromCamera(this.pointerNdc, this.camera);
        const hits = this.raycaster.intersectObjects(
          this.pickableMeshes,
          false
        );
        const hitStation = hits[0]?.object.userData.stationId as
          Exclude<StudioStationId, 'overview'> | undefined;

        if (hitStation) {
          this.activeStation = hitStation;
          this.opts.onSelectStation?.(hitStation);
        } else if (this.activeStation !== 'overview') {
          this.activeStation = 'overview';
          this.opts.onSelectStation?.('overview');
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (this.activeStation !== 'overview') return;
      e.preventDefault();
      this.targetOrbit = clampOrbitState({
        ...this.targetOrbit,
        radius: this.targetOrbit.radius + e.deltaY * 0.0035,
      });
    };

    const onVisibility = () => {
      this.tabHidden = document.visibilityState === 'hidden';
      if (!this.tabHidden) {
        this.timer.reset();
      }
    };

    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      this.reducedMotion = e.matches;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.opts.onContextFailure?.();
    };

    const onPointerCancel = (e: PointerEvent) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
      if (canvas.hasPointerCapture(e.pointerId)) {
        try {
          canvas.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore already-released capture
        }
      }
      if (activePointers.size < 2) {
        lastPinchDist = 0;
      }
    };

    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerCancel, {
      passive: true,
    });
    canvas.addEventListener('lostpointercapture', onPointerCancel);
    window.addEventListener('blur', resetPointers);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', this.handleResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    motionMq.addEventListener('change', onReducedMotionChange);
    canvas.addEventListener('webglcontextlost', onContextLost);

    this.cleanupEvents = () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      canvas.removeEventListener('lostpointercapture', onPointerCancel);
      window.removeEventListener('blur', resetPointers);
      canvas.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', this.handleResize);
      document.removeEventListener('visibilitychange', onVisibility);
      motionMq.removeEventListener('change', onReducedMotionChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
    };
  }

  private animate = (): void => {
    if (this.disposed || !this.renderer || this.tabHidden) return;

    this.timer.update();
    const dt = Math.min(Math.max(this.timer.getDelta(), 0.001), 0.05);
    const elapsed = this.timer.getElapsed();

    this.stepFrame(dt, elapsed);
    this.renderer.render(this.scene, this.camera);
  };

  private stepFrame(dt: number, elapsed: number): void {
    // 1. Morph accent & studio background colors smoothly
    const colorRate = Math.min(1, dt * 5.0);
    this.currentAccent.lerp(this.targetAccent, colorRate);
    this.currentBg.lerp(this.targetBg, colorRate);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(this.currentBg);
    }

    this.rackAccentLight.color.copy(this.currentAccent);
    if (this.accentGlowMat) {
      this.accentGlowMat.color.copy(this.currentAccent);
      this.accentGlowMat.emissive.copy(this.currentAccent);
      this.accentGlowMat.emissiveIntensity =
        this.hoveredStation !== null ? 3.5 : 2.7;
    }

    // 2. Refresh live monitor & arcade CRT canvases at ~10Hz
    if (
      this.lastScreenDrawTime < 0 ||
      (!this.reducedMotion && elapsed - this.lastScreenDrawTime > 0.1)
    ) {
      this.lastScreenDrawTime = elapsed;
      this.textures?.updateDynamicScreens(
        elapsed,
        this.accentHex,
        this.beatSynth.isPlaying
      );
    }

    // 3. Camera flight interpolation (Overview Orbit vs Focused Station Close-up)
    const orbitSpeed = this.reducedMotion ? 28.0 : 7.0;
    if (this.activeStation === 'overview') {
      this.smoothOrbit.azimuth = damp(
        this.smoothOrbit.azimuth,
        this.targetOrbit.azimuth,
        orbitSpeed,
        dt
      );
      this.smoothOrbit.polar = damp(
        this.smoothOrbit.polar,
        this.targetOrbit.polar,
        orbitSpeed,
        dt
      );
      this.smoothOrbit.radius = damp(
        this.smoothOrbit.radius,
        this.targetOrbit.radius,
        orbitSpeed,
        dt
      );
      const pos = computeOverviewCameraPos(
        this.smoothOrbit,
        this.camera.aspect
      );
      this.targetCamPos.set(pos[0], pos[1], pos[2]);
      this.targetLookAt.set(...OVERVIEW_LOOK_TARGET);
    } else {
      const preset = STATION_PRESETS[this.activeStation];
      const sway = this.reducedMotion ? 0 : 0.06;
      this.targetCamPos.set(
        preset.cameraPos[0] + this.pointerNormX * sway,
        preset.cameraPos[1] + this.pointerNormY * sway * 0.7,
        preset.cameraPos[2]
      );
      this.targetLookAt.set(
        preset.lookAt[0],
        preset.lookAt[1],
        preset.lookAt[2]
      );
    }

    const camSpeed = this.reducedMotion
      ? 28.0
      : this.activeStation === 'overview'
        ? 7.5
        : 5.2;
    this.currentCamPos.x = damp(
      this.currentCamPos.x,
      this.targetCamPos.x,
      camSpeed,
      dt
    );
    this.currentCamPos.y = damp(
      this.currentCamPos.y,
      this.targetCamPos.y,
      camSpeed,
      dt
    );
    this.currentCamPos.z = damp(
      this.currentCamPos.z,
      this.targetCamPos.z,
      camSpeed,
      dt
    );
    this.currentLookAt.x = damp(
      this.currentLookAt.x,
      this.targetLookAt.x,
      camSpeed + 1,
      dt
    );
    this.currentLookAt.y = damp(
      this.currentLookAt.y,
      this.targetLookAt.y,
      camSpeed + 1,
      dt
    );
    this.currentLookAt.z = damp(
      this.currentLookAt.z,
      this.targetLookAt.z,
      camSpeed + 1,
      dt
    );

    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    // 4. Animate room props (Vinyl platter, 6 Audio EQ Bars, AI Server Fans, Gentle Chair Swivel)
    if (!this.reducedMotion) {
      const vinylRpm = this.beatSynth.isPlaying ? 3.49 : 0.65; // 33.3 RPM when playing!
      if (this.vinylPlatter) {
        this.vinylPlatter.rotation.y -= vinylRpm * dt;
      }
      for (let i = 0; i < this.rackFans.length; i++) {
        // Rack fan face normal is Z in Three.js after glTF export
        this.rackFans[i].rotation.z += (4.5 + i * 0.6) * dt;
      }
      if (this.studioChair) {
        this.studioChair.rotation.y =
          this.chairRestRotY + Math.sin(elapsed * 0.55) * 0.08;
      }
      this.beatSynth.sampleEqBands(this.eqLevels, elapsed);
      for (let i = 0; i < this.eqBars.length; i++) {
        const targetScaleY = this.eqLevels[i] ?? 0.2;
        const bar = this.eqBars[i];
        bar.scale.y = damp(bar.scale.y, targetScaleY, 14, dt);
      }
    } else {
      const staticLevels = [0.28, 0.42, 0.35, 0.48, 0.32, 0.24];
      for (let i = 0; i < this.eqBars.length; i++) {
        this.eqBars[i].scale.y = staticLevels[i % staticLevels.length];
      }
    }

    // 5. Project 3D Spatial Hotspot Pins directly onto DOM elements (zero React re-renders!)
    this.camera.updateMatrixWorld();
    const w = Math.max(1, this.viewportWidth);
    const h = Math.max(1, this.viewportHeight);
    const pinMap = this.opts.pinElementsRef.current;

    for (const id of HOTSPOT_STATION_IDS) {
      const el = pinMap[id];
      const anchor = STATION_PRESETS[id].pinAnchor;
      if (!el || !anchor) continue;

      this.projScratch.set(anchor[0], anchor[1], anchor[2]);
      this.projScratch.project(this.camera);

      const visible =
        this.activeStation === 'overview' &&
        this.projScratch.z < 1.0 &&
        this.projScratch.z > -1.0;

      if (!visible) {
        el.style.opacity = '0';
        el.style.visibility = 'hidden';
        el.style.pointerEvents = 'none';
        continue;
      }

      const rawX = (this.projScratch.x * 0.5 + 0.5) * w;
      const rawY = (-this.projScratch.y * 0.5 + 0.5) * h;
      const padX = w < 640 ? 28 : 86;
      const sx = Math.min(w - padX, Math.max(padX, rawX));
      const sy = Math.min(h - 84, Math.max(36, rawY));
      el.style.visibility = 'visible';
      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  }

  private disposeTree(root: THREE.Object3D): void {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    const texs = new Set<THREE.Texture>();

    root.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) geos.add(m.geometry);
      const list = Array.isArray(m.material)
        ? m.material
        : m.material
          ? [m.material]
          : [];
      for (const mat of list) {
        mats.add(mat);
        for (const v of Object.values(mat)) {
          if (v && typeof v === 'object' && 'isTexture' in v) {
            texs.add(v as THREE.Texture);
          }
        }
      }
    });

    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  }
}
