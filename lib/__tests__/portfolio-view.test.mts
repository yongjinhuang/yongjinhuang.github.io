import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEFAULT_PORTFOLIO_VIEW,
  buildPortfolioViewBootstrapScript,
  isPortfolioViewMode,
  parseViewModeFromSearch,
  resolveInitialPortfolioView,
} from '../portfolio-view.ts';
import {
  OVERVIEW_ORBIT_DEFAULT,
  OVERVIEW_ORBIT_LIMITS,
  clampOrbitState,
  computeOverviewCameraPos,
  resolveStationFromObjectName,
} from '../three/studio-camera-presets.ts';

describe('portfolio-view utilities', () => {
  it('validates supported view modes', () => {
    assert.equal(isPortfolioViewMode('immersive'), true);
    assert.equal(isPortfolioViewMode('classic'), true);
    assert.equal(isPortfolioViewMode('3d'), false);
    assert.equal(isPortfolioViewMode(null), false);
  });

  it('parses ?view query parameter case-insensitively', () => {
    assert.equal(parseViewModeFromSearch('?view=classic'), 'classic');
    assert.equal(parseViewModeFromSearch('view=IMMERSIVE&foo=1'), 'immersive');
    assert.equal(parseViewModeFromSearch('?view=unknown'), null);
    assert.equal(parseViewModeFromSearch(''), null);
  });

  it('resolves initial view with WebGL -> query -> storage -> default precedence', () => {
    assert.equal(resolveInitialPortfolioView(), DEFAULT_PORTFOLIO_VIEW);

    assert.equal(
      resolveInitialPortfolioView({
        search: '?view=classic',
        storedValue: 'immersive',
        webglSupported: true,
      }),
      'classic'
    );

    assert.equal(
      resolveInitialPortfolioView({
        search: '',
        storedValue: 'classic',
        webglSupported: true,
      }),
      'classic'
    );

    assert.equal(
      resolveInitialPortfolioView({
        search: '?view=immersive',
        storedValue: 'immersive',
        webglSupported: false,
      }),
      'classic'
    );
  });

  it('emits a self-invoking pre-hydration bootstrap script', () => {
    const script = buildPortfolioViewBootstrapScript();
    assert.match(script, /data-portfolio-view/);
    assert.match(script, /portfolio-view-mode/);
  });
});

describe('studio-camera-presets', () => {
  it('clamps isometric orbit inside cutaway studio walls', () => {
    const clamped = clampOrbitState({
      azimuth: 9.0,
      polar: 0.1,
      radius: 99,
    });
    assert.equal(clamped.azimuth, OVERVIEW_ORBIT_LIMITS.maxAzimuth);
    assert.equal(clamped.polar, OVERVIEW_ORBIT_LIMITS.minPolar);
    assert.equal(clamped.radius, OVERVIEW_ORBIT_LIMITS.maxRadius);
  });

  it('pulls camera back automatically on narrow mobile portrait viewports', () => {
    const desktop = computeOverviewCameraPos(OVERVIEW_ORBIT_DEFAULT, 1.6);
    const mobile = computeOverviewCameraPos(OVERVIEW_ORBIT_DEFAULT, 0.5);
    const distDesktop = Math.hypot(...desktop);
    const distMobile = Math.hypot(...mobile);
    assert.ok(distMobile > distDesktop);
  });

  it('maps Blender mesh hierarchy names to interactive studio stations', () => {
    assert.equal(resolveStationFromObjectName('Screen_Primary'), 'workstation');
    assert.equal(
      resolveStationFromObjectName('Server_Rack_Body'),
      'server_rack'
    );
    assert.equal(
      resolveStationFromObjectName('Anim_Vinyl_Platter'),
      'vinyl_arcade'
    );
    assert.equal(
      resolveStationFromObjectName('Contact_Smart_Dock'),
      'workstation'
    );
    assert.equal(resolveStationFromObjectName('Arcade_Screen'), 'vinyl_arcade');
    assert.equal(resolveStationFromObjectName('Room_Architecture'), null);
  });
});
