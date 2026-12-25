export type StudioStationId =
  'overview' | 'workstation' | 'server_rack' | 'vinyl_arcade';

export interface StationCameraPreset {
  readonly id: StudioStationId;
  readonly cameraPos: readonly [number, number, number];
  readonly lookAt: readonly [number, number, number];
  /** World-space 3D anchor where the floating spatial hotspot badge attaches */
  readonly pinAnchor?: readonly [number, number, number];
}

export interface OrbitSphericalState {
  azimuth: number; // radians around Y, 0 = +Z front, +PI/4 = front-right isometric
  polar: number; // radians from +Y pole
  radius: number;
}

export const OVERVIEW_ORBIT_DEFAULT: Readonly<OrbitSphericalState> = {
  azimuth: 0.7,
  polar: 1.07,
  radius: 7.45,
};

export const OVERVIEW_ORBIT_LIMITS = {
  minAzimuth: -0.22,
  maxAzimuth: 1.34,
  minPolar: 0.62,
  maxPolar: 1.36,
  minRadius: 4.0,
  maxRadius: 9.6,
} as const;

export const OVERVIEW_LOOK_TARGET: readonly [number, number, number] = [
  -0.16, 0.96, -0.22,
];

export const STATION_PRESETS: Record<StudioStationId, StationCameraPreset> = {
  overview: {
    id: 'overview',
    cameraPos: [4.25, 4.35, 4.65],
    lookAt: OVERVIEW_LOOK_TARGET,
  },
  workstation: {
    id: 'workstation',
    // Offset lookAt right so the glowing dual monitors sit cleanly in the left viewport beside the right console
    cameraPos: [0.22, 1.38, 0.68],
    lookAt: [0.46, 1.12, -1.32],
    pinAnchor: [-0.04, 1.54, -1.32],
  },
  server_rack: {
    id: 'server_rack',
    cameraPos: [1.05, 1.32, 0.92],
    lookAt: [2.05, 1.02, -1.28],
    pinAnchor: [1.34, 1.88, -1.26],
  },
  vinyl_arcade: {
    id: 'vinyl_arcade',
    cameraPos: [0.55, 1.24, 1.18],
    lookAt: [-1.15, 0.76, 0.35],
    pinAnchor: [-1.42, 1.24, 0.74],
  },
};

export const HOTSPOT_STATION_IDS: readonly Exclude<
  StudioStationId,
  'overview'
>[] = ['workstation', 'server_rack', 'vinyl_arcade'];

export function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function damp(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  if (dt <= 0) return current;
  const f = 1 - Math.exp(-lambda * Math.min(dt, 0.1));
  return current + (target - current) * f;
}

export function clampOrbitState(
  state: OrbitSphericalState
): OrbitSphericalState {
  return {
    azimuth: clamp(
      state.azimuth,
      OVERVIEW_ORBIT_LIMITS.minAzimuth,
      OVERVIEW_ORBIT_LIMITS.maxAzimuth
    ),
    polar: clamp(
      state.polar,
      OVERVIEW_ORBIT_LIMITS.minPolar,
      OVERVIEW_ORBIT_LIMITS.maxPolar
    ),
    radius: clamp(
      state.radius,
      OVERVIEW_ORBIT_LIMITS.minRadius,
      OVERVIEW_ORBIT_LIMITS.maxRadius
    ),
  };
}

/**
 * Converts clamped isometric spherical coordinates into a 3D camera position
 * around `OVERVIEW_LOOK_TARGET`. Automatically pulls back slightly on narrow portrait screens.
 */
export function computeOverviewCameraPos(
  orbit: OrbitSphericalState,
  aspect: number
): [number, number, number] {
  const portraitPullback =
    aspect < 1.0 ? clamp(1.0 / Math.max(0.48, aspect), 1.0, 1.48) : 1.0;
  const r = orbit.radius * portraitPullback;
  const sinP = Math.sin(orbit.polar);
  const cosP = Math.cos(orbit.polar);
  const sinA = Math.sin(orbit.azimuth);
  const cosA = Math.cos(orbit.azimuth);

  return [
    OVERVIEW_LOOK_TARGET[0] + r * sinP * sinA,
    OVERVIEW_LOOK_TARGET[1] + r * cosP,
    OVERVIEW_LOOK_TARGET[2] + r * sinP * cosA,
  ];
}

/**
 * Maps a Blender hierarchy object name to its interactive station ID.
 */
export function resolveStationFromObjectName(
  name: string
): Exclude<StudioStationId, 'overview'> | null {
  if (
    name.includes('Workstation') ||
    name.includes('Screen_') ||
    name.includes('Studio_Chair') ||
    name.includes('Contact')
  ) {
    return 'workstation';
  }
  if (
    name.includes('ServerRack') ||
    name.includes('Server_Rack') ||
    name.includes('Rack_Fan')
  ) {
    return 'server_rack';
  }
  if (
    name.includes('Vinyl') ||
    name.includes('EQ_Bar') ||
    name.includes('Arcade') ||
    name.includes('Turntable')
  ) {
    return 'vinyl_arcade';
  }
  return null;
}
