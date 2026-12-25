import * as THREE from 'three';

export interface StudioProceduralTextures {
  readonly primaryTexture: THREE.CanvasTexture;
  readonly secondaryTexture: THREE.CanvasTexture;
  readonly windowTexture: THREE.CanvasTexture;
  readonly posterTexture: THREE.CanvasTexture;
  readonly arcadeTexture: THREE.CanvasTexture;
  updateDynamicScreens: (
    elapsed: number,
    accentHex: string,
    beatPlaying: boolean
  ) => void;
  updateThemeStaticScreens: (
    theme: 'light' | 'dark',
    accentHex: string
  ) => void;
  dispose: () => void;
}

function makeCanvas(
  w: number,
  h: number
): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  tex: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { canvas, ctx, tex };
}

export function createStudioProceduralTextures(
  initialTheme: 'light' | 'dark',
  initialAccentHex: string
): StudioProceduralTextures {
  const primary = makeCanvas(640, 272);
  const secondary = makeCanvas(240, 420);
  const windowView = makeCanvas(768, 512);
  const poster = makeCanvas(256, 340);
  const arcade = makeCanvas(256, 200);

  const drawWindow = (theme: 'light' | 'dark', accent: string) => {
    const ctx = windowView.ctx;
    if (!ctx) return;
    const { width: w, height: h } = windowView.canvas;

    // Rich atmospheric sky gradient (twilight city night vs warm golden-hour dusk)
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (theme === 'dark') {
      sky.addColorStop(0.0, '#070b18');
      sky.addColorStop(0.45, '#111c38');
      sky.addColorStop(0.78, '#1e294b');
      sky.addColorStop(1.0, '#2a243b');
    } else {
      sky.addColorStop(0.0, '#6aa6d8');
      sky.addColorStop(0.52, '#abcce8');
      sky.addColorStop(0.82, '#f5d0a9');
      sky.addColorStop(1.0, '#f3b78b');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Soft atmospheric horizon glow
    const glow = ctx.createRadialGradient(
      w * 0.62,
      h * 0.76,
      10,
      w * 0.62,
      h * 0.76,
      w * 0.55
    );
    glow.addColorStop(
      0,
      theme === 'dark' ? 'rgba(99, 102, 241, 0.24)' : 'rgba(253, 186, 116, 0.5)'
    );
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Moon / Warm Sun disc + Stars in dark mode
    if (theme === 'dark') {
      for (let s = 0; s < 55; s++) {
        const sx = (s * 137.5) % w;
        const sy = (s * 73.1) % (h * 0.58);
        ctx.fillStyle = `rgba(226, 232, 240, ${0.25 + (s % 5) * 0.14})`;
        ctx.fillRect(sx, sy, s % 7 === 0 ? 2.2 : 1.4, s % 7 === 0 ? 2.2 : 1.4);
      }
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(w * 0.74, h * 0.26, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0e162e';
      ctx.beginPath();
      ctx.arc(w * 0.74 - 8, h * 0.26 - 5, 19, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const sun = ctx.createRadialGradient(
        w * 0.7,
        h * 0.36,
        4,
        w * 0.7,
        h * 0.36,
        72
      );
      sun.addColorStop(0, 'rgba(255, 251, 235, 0.95)');
      sun.addColorStop(0.35, 'rgba(254, 215, 170, 0.45)');
      sun.addColorStop(1, 'rgba(254, 215, 170, 0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, w, h);
    }

    // Softly layered distant misty skyline silhouettes (painterly 2D layers, not blocky 3D cubes!)
    const backSil = [
      [0, 120],
      [58, 155],
      [112, 132],
      [165, 195],
      [212, 148],
      [274, 228],
      [326, 175],
      [392, 265],
      [438, 190],
      [495, 218],
      [556, 156],
      [625, 185],
      [690, 140],
      [768, 150],
    ];
    ctx.fillStyle =
      theme === 'dark' ? 'rgba(15, 23, 42, 0.65)' : 'rgba(100, 116, 139, 0.36)';
    for (let i = 0; i < backSil.length - 1; i++) {
      const [x0, bh] = backSil[i];
      const [x1] = backSil[i + 1];
      ctx.fillRect(x0, h - bh, x1 - x0 - 2, bh);
    }

    // Foreground architectural silhouette + soft out-of-focus city bokeh lights!
    const foreSil = [
      [18, 95],
      [84, 134],
      [146, 108],
      [228, 168],
      [295, 118],
      [355, 205],
      [418, 142],
      [476, 176],
      [548, 112],
      [612, 148],
      [688, 102],
    ];
    ctx.fillStyle = theme === 'dark' ? '#080c17' : 'rgba(51, 65, 85, 0.52)';
    for (const [bx, bh] of foreSil) {
      ctx.fillRect(bx, h - bh, 52, bh);
    }

    // Warm city window bokeh orbs
    const bokehColors =
      theme === 'dark'
        ? ['#fbbf24', '#38bdf8', accent, '#fde68a', '#f472b6']
        : ['rgba(255,247,237,0.55)', 'rgba(254,215,170,0.45)'];
    for (let b = 0; b < (theme === 'dark' ? 72 : 24); b++) {
      const bx = ((b * 97.3 + 24) % (w - 40)) + 20;
      const by = h - 22 - ((b * 43.7) % 145);
      const br = 3 + (b % 5) * 2.4;
      ctx.fillStyle = bokehColors[b % bokehColors.length];
      ctx.globalAlpha = theme === 'dark' ? 0.18 + (b % 4) * 0.12 : 0.32;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    windowView.tex.needsUpdate = true;
  };

  const drawPoster = (theme: 'light' | 'dark', accent: string) => {
    const ctx = poster.ctx;
    if (!ctx) return;
    const { width: w, height: h } = poster.canvas;

    // Minimalist Bauhaus / Blue-Note Vinyl Gallery Art Print
    ctx.fillStyle = theme === 'dark' ? '#f5f2eb' : '#f8f6f0';
    ctx.fillRect(0, 0, w, h);

    // Inner matte border
    ctx.fillStyle = '#14161c';
    ctx.fillRect(22, 24, w - 44, h - 88);

    // Bold geometric vinyl record + accent Bauhaus sun
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(w * 0.5, 136, 68, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#14161c';
    ctx.beginPath();
    ctx.arc(w * 0.5 + 18, 136, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#f5f2eb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * 0.5, 136, 22, 0, Math.PI * 2);
    ctx.stroke();

    // Clean gallery typography bars at bottom matte
    ctx.fillStyle = '#18181b';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('SHANGHAI · 1995', 22, h - 38);
    ctx.fillStyle = '#71717a';
    ctx.font = '10px monospace';
    ctx.fillText('SYSU · AI & SOUND', 22, h - 20);

    poster.tex.needsUpdate = true;
  };

  const updateDynamicScreens = (
    elapsed: number,
    accent: string,
    beatPlaying: boolean
  ) => {
    // 1. Curved 1500R Ultrawide Primary Screen
    if (primary.ctx) {
      const ctx = primary.ctx;
      const { width: w, height: h } = primary.canvas;

      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, w, 26);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(16, 13, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('FUYAO-GATEWAY // YONGJIN.STUDIO', 30, 17);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('SSE 5.0k QPS  [ONLINE]', w - 162, 17);

      // Left IDE / Career Architecture Window (NO 01/02 numbering!)
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(16, 38, 366, 218);

      ctx.fillStyle = accent;
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('KUNPENG · MULTI-AGENT DATA PLANE', 30, 62);

      const companies = [
        'Cognizant (Apple)   ·  Fuyao AI Gateway',
        'WildData            ·  Suppr K8s Platform',
        'Tarro               ·  Golang POS Engine',
        'Shopee              ·  5k QPS Billing Core',
        'Huawei              ·  CodeHubEdge Cloud',
      ];
      ctx.font = '11px monospace';
      companies.forEach((line, idx) => {
        const activeRow = Math.floor(elapsed * 0.55) % 5 === idx;
        if (activeRow) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.fillRect(24, 76 + idx * 32, 350, 24);
          ctx.fillStyle = accent;
        } else {
          ctx.fillStyle = '#cbd5e1';
        }
        ctx.fillText(line, 34, 92 + idx * 32);
      });

      // Right Live Telemetry Waveform Window
      ctx.strokeRect(396, 38, 228, 218);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.fillText('OTEL TRACE STREAM', 412, 60);

      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let x = 0; x <= 196; x += 6) {
        const wave =
          Math.sin(x * 0.07 + elapsed * 3.0) * 22 +
          Math.cos(x * 0.035 - elapsed * 1.7) * 12;
        const py = 148 + wave;
        if (x === 0) ctx.moveTo(412 + x, py);
        else ctx.lineTo(412 + x, py);
      }
      ctx.stroke();

      primary.tex.needsUpdate = true;
    }

    // 2. Vertical Code Monitor
    if (secondary.ctx) {
      const ctx = secondary.ctx;
      const { width: w, height: h } = secondary.canvas;
      ctx.fillStyle = '#080b12';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, w, 4);

      const widths = [
        148, 96, 174, 122, 76, 162, 134, 88, 178, 112, 68, 152, 128, 94, 166,
        118, 84, 144, 108,
      ];
      const shift = Math.floor(elapsed * 1.8) % widths.length;
      for (let i = 0; i < 19; i++) {
        const cw = widths[(i + shift) % widths.length];
        const indent = (i % 4 === 0 ? 0 : i % 2 === 0 ? 14 : 26) + 16;
        ctx.fillStyle =
          i % 5 === 0
            ? accent
            : i % 3 === 0
              ? 'rgba(148, 163, 184, 0.68)'
              : 'rgba(100, 116, 139, 0.42)';
        ctx.fillRect(indent, 22 + i * 20, Math.min(cw, w - indent - 14), 7);
      }
      secondary.tex.needsUpdate = true;
    }

    // 3. Bartop Retro Arcade CRT (animated synthwave grid + pixel ship!)
    if (arcade.ctx) {
      const ctx = arcade.ctx;
      const { width: w, height: h } = arcade.canvas;
      ctx.fillStyle = '#090614';
      ctx.fillRect(0, 0, w, h);

      // Synthwave sun
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.48, 34, Math.PI, 0);
      ctx.fill();

      // Scrolling perspective horizon grid
      ctx.strokeStyle = beatPlaying ? accent : '#38bdf8';
      ctx.lineWidth = 1.2;
      const horizon = h * 0.48;
      ctx.beginPath();
      ctx.moveTo(0, horizon);
      ctx.lineTo(w, horizon);
      for (let gx = -4; gx <= 4; gx++) {
        ctx.moveTo(w * 0.5 + gx * 12, horizon);
        ctx.lineTo(w * 0.5 + gx * 52, h);
      }
      const gridPhase = (elapsed * (beatPlaying ? 2.4 : 0.9)) % 1;
      for (let gy = 0; gy < 5; gy++) {
        const t = (gy + gridPhase) / 5;
        const y = horizon + t * t * (h - horizon);
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // Pixel starfighter banking left/right
      const shipX = w * 0.5 + Math.sin(elapsed * 2.1) * 48;
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(shipX - 8, h - 32, 16, 6);
      ctx.fillRect(shipX - 3, h - 38, 6, 6);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 10px monospace';
      ctx.fillText(beatPlaying ? '♫ 88 BPM LIVE' : 'INSERT COIN', 12, 18);

      arcade.tex.needsUpdate = true;
    }
  };

  drawWindow(initialTheme, initialAccentHex);
  drawPoster(initialTheme, initialAccentHex);
  updateDynamicScreens(0, initialAccentHex, false);

  return {
    primaryTexture: primary.tex,
    secondaryTexture: secondary.tex,
    windowTexture: windowView.tex,
    posterTexture: poster.tex,
    arcadeTexture: arcade.tex,
    updateDynamicScreens,
    updateThemeStaticScreens: (theme, accent) => {
      drawWindow(theme, accent);
      drawPoster(theme, accent);
    },
    dispose: () => {
      primary.tex.dispose();
      secondary.tex.dispose();
      windowView.tex.dispose();
      poster.tex.dispose();
      arcade.tex.dispose();
    },
  };
}
