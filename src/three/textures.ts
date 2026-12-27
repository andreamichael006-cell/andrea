import * as THREE from 'three';

function finishTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(32, 18, 48, 0.42)');
  grad.addColorStop(0.55, 'rgba(32, 18, 48, 0.16)');
  grad.addColorStop(1, 'rgba(32, 18, 48, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWoodFloorTexture(
  baseHex: string,
  lineHex: string,
  maxAnisotropy: number,
  repeatX = 3,
  repeatY = 2.5,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const plankCount = 4;
  const plankH = 256 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const y = i * plankH;
    // Slight warm plank brightness alternation
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(60,30,15,0.05)';
    ctx.fillRect(0, y, 256, plankH);

    // Subtle wood grain strokes
    ctx.strokeStyle = 'rgba(70,35,20,0.08)';
    ctx.lineWidth = 2;
    for (let g = 0; g < 6; g++) {
      ctx.beginPath();
      const gy = y + 8 + g * 9;
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(85, gy + (g % 2 ? 2 : -2), 170, gy, 256, gy + 1);
      ctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = lineHex;
    ctx.fillRect(0, y, 256, 2);

    // Staggered vertical end seam
    const seamX = ((i * 97 + 64) % 220) + 18;
    ctx.fillRect(seamX, y, 2, plankH);
  }
  return finishTexture(c, maxAnisotropy, repeatX, repeatY);
}

export function createCheckerTileTexture(
  colorA: string,
  colorB: string,
  maxAnisotropy: number,
  repeat = 5,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = colorB;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillRect(64, 64, 64, 64);

  // Subtle grout line
  ctx.strokeStyle = 'rgba(80,55,45,0.12)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 62, 62);
  ctx.strokeRect(65, 65, 62, 62);
  return finishTexture(c, maxAnisotropy, repeat, repeat);
}

export function createGrassTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#87c974';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const r = 4 + (i % 7);
    ctx.fillStyle =
      i % 3 === 0 ? 'rgba(255,255,220,0.10)' : 'rgba(56,120,52,0.10)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tiny grass blades
  ctx.strokeStyle = 'rgba(65, 130, 58, 0.25)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 120; i++) {
    const x = (i * 53 + 11) % 252;
    const y = (i * 97 + 19) % 248;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (i % 2 ? 2 : -2), y - 6);
    ctx.stroke();
  }
  return finishTexture(c, maxAnisotropy, 8, 8);
}

export function createSandTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f2da9f';
  ctx.fillRect(0, 0, 256, 256);

  // Soft wind ripples
  for (let y = 16; y < 256; y += 32) {
    ctx.strokeStyle = 'rgba(195, 155, 92, 0.22)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + 6, 170, y - 6, 256, y);
    ctx.stroke();
  }
  for (let i = 0; i < 360; i++) {
    const x = (i * 41) % 256;
    const y = (i * 89) % 256;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255,250,235,0.28)' : 'rgba(180,140,80,0.18)';
    ctx.fillRect(x, y, 2, 2);
  }
  return finishTexture(c, maxAnisotropy, 8, 8);
}

export function createRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff5fa';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#f7b2cd';
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 220, 220);

  ctx.strokeStyle = '#d3c1f2';
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, 184, 184);

  // Subtle geometric diamond center motif
  ctx.fillStyle = '#fbe1ec';
  ctx.beginPath();
  ctx.moveTo(128, 72);
  ctx.lineTo(184, 128);
  ctx.lineTo(128, 184);
  ctx.lineTo(72, 128);
  ctx.closePath();
  ctx.fill();

  return finishTexture(c, maxAnisotropy, 1, 1);
}

export function createChalkboardTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2d5c4c';
  ctx.fillRect(0, 0, 512, 256);

  // Chalk dust smear
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  ctx.fillRect(28, 24, 456, 200);

  ctx.fillStyle = 'rgba(245, 252, 245, 0.85)';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('Today’s Notes', 46, 62);

  ctx.strokeStyle = 'rgba(245, 252, 245, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(46, 76);
  ctx.lineTo(240, 76);
  ctx.stroke();

  ctx.font = '22px Georgia, serif';
  ctx.fillStyle = 'rgba(245, 252, 245, 0.72)';
  ctx.fillText('a² + b² = c²', 52, 126);
  ctx.fillText('Read Chapter 4', 52, 168);

  // Little chalk sun/sketch on the right
  ctx.strokeStyle = 'rgba(255, 236, 179, 0.7)';
  ctx.beginPath();
  ctx.arc(395, 130, 38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(395, 92);
  ctx.lineTo(395, 130);
  ctx.lineTo(428, 146);
  ctx.stroke();

  return finishTexture(c, maxAnisotropy);
}

export function createWhiteboardTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f6f8fc';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = '#3b4f73';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Weekly Plan', 42, 56);

  // Simple pastel bar chart doodle
  const bars = [
    { x: 46, h: 65, color: '#7ea6e0' },
    { x: 102, h: 100, color: '#6fc3b2' },
    { x: 158, h: 82, color: '#f3a6b8' },
    { x: 214, h: 120, color: '#9c8be2' },
  ];
  bars.forEach((b) => {
    ctx.fillStyle = b.color;
    ctx.fillRect(b.x, 200 - b.h, 38, b.h);
  });
  ctx.strokeStyle = '#9aa8c4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(38, 200);
  ctx.lineTo(270, 200);
  ctx.stroke();

  // Checklist lines on right
  for (let i = 0; i < 4; i++) {
    const y = 88 + i * 32;
    ctx.fillStyle = '#8da0c0';
    ctx.fillRect(306, y, 16, 16);
    ctx.fillStyle = '#cfd8e8';
    ctx.fillRect(334, y + 4, 132 - (i % 2) * 28, 8);
  }
  return finishTexture(c, maxAnisotropy);
}

export function createWindowTexture(
  isNight: boolean,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (isNight) {
    grad.addColorStop(0, '#131338');
    grad.addColorStop(1, '#2f2964');
  } else {
    grad.addColorStop(0, '#8dd2ff');
    grad.addColorStop(1, '#dff4ff');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  if (isNight) {
    // Stars
    ctx.fillStyle = '#fff5c8';
    for (let i = 0; i < 36; i++) {
      const x = (i * 67 + 23) % 240;
      const y = (i * 43 + 17) % 190;
      const r = i % 5 === 0 ? 3.2 : 1.8;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crescent moon
    ctx.fillStyle = '#ffe999';
    ctx.beginPath();
    ctx.arc(182, 74, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b1a46';
    ctx.beginPath();
    ctx.arc(194, 66, 26, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Soft sun + puffy cloud
    ctx.fillStyle = '#fff0a8';
    ctx.beginPath();
    ctx.arc(188, 66, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(72, 118, 22, 0, Math.PI * 2);
    ctx.arc(98, 110, 28, 0, Math.PI * 2);
    ctx.arc(124, 120, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  // White window mullions
  ctx.fillStyle = isNight ? '#5f568e' : '#ffffff';
  ctx.fillRect(122, 0, 12, 256);
  ctx.fillRect(0, 122, 256, 12);

  return finishTexture(c, maxAnisotropy);
}

export function createCafeMenuTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#332829';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#c9936d';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 184);

  ctx.fillStyle = '#ffe9c6';
  ctx.font = 'bold 26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Cozy Café', 128, 46);

  ctx.font = '18px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f8e6d2';
  const items = [
    ['Latte', '$4'],
    ['Matcha', '$5'],
    ['Cake', '$6'],
    ['Tea', '$3'],
  ];
  items.forEach(([name, price], i) => {
    const y = 84 + i * 26;
    ctx.fillText(name, 34, y);
    ctx.textAlign = 'right';
    ctx.fillText(price, 222, y);
    ctx.textAlign = 'left';
  });
  return finishTexture(c, maxAnisotropy);
}

export function createPosterTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 200;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff8fb';
  ctx.fillRect(0, 0, 160, 200);

  // Soft pastel hills & heart sun
  ctx.fillStyle = '#ffd5e5';
  ctx.beginPath();
  ctx.arc(80, 74, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#b9e7d7';
  ctx.beginPath();
  ctx.arc(36, 188, 92, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = '#c8b8f0';
  ctx.beginPath();
  ctx.arc(134, 198, 86, Math.PI, 0);
  ctx.fill();

  ctx.strokeStyle = '#d3a588';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 152, 192);
  return finishTexture(c, maxAnisotropy);
}

export function createBrickTexture(
  baseHex: string,
  mortarHex: string,
  maxAnisotropy: number,
  repeatX = 3,
  repeatY = 2,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = mortarHex;
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const cols = 4;
  const bh = 256 / rows;
  const bw = 256 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : bw / 2;
    for (let col = -1; col <= cols; col++) {
      const shade = ((r * 7 + col * 13) % 5) * 0.025;
      ctx.fillStyle = baseHex;
      ctx.fillRect(col * bw + offset + 3, r * bh + 3, bw - 6, bh - 6);
      ctx.fillStyle =
        (r + col) % 2 === 0
          ? `rgba(255,255,255,${shade})`
          : `rgba(50,20,10,${shade + 0.02})`;
      ctx.fillRect(col * bw + offset + 3, r * bh + 3, bw - 6, bh - 6);
    }
  }
  return finishTexture(c, maxAnisotropy, repeatX, repeatY);
}

export function createCityWindowTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#9bd0f8');
  grad.addColorStop(1, '#e6f2ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Soft distant skyline silhouettes
  const towers = [
    { x: 10, w: 42, h: 120, col: '#95adc9' },
    { x: 46, w: 38, h: 162, col: '#849ec0' },
    { x: 80, w: 50, h: 105, col: '#a4b9d2' },
    { x: 126, w: 44, h: 185, col: '#7d97b8' },
    { x: 168, w: 40, h: 138, col: '#93abc7' },
    { x: 204, w: 44, h: 152, col: '#87a1c2' },
  ];
  towers.forEach((b) => {
    ctx.fillStyle = b.col;
    ctx.fillRect(b.x, 256 - b.h, b.w, b.h);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let y = 256 - b.h + 14; y < 240; y += 22) {
      for (let x = b.x + 8; x < b.x + b.w - 10; x += 14) {
        ctx.fillRect(x, y, 7, 10);
      }
    }
  });

  // Clean mullions
  ctx.fillStyle = '#dde4ef';
  ctx.fillRect(122, 0, 12, 256);
  ctx.fillRect(0, 146, 256, 10);
  return finishTexture(c, maxAnisotropy);
}

export function createCorkboardTexture(
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c89b6e';
  ctx.fillRect(0, 0, 256, 192);

  // Little pinned pastel sticky notes
  const notes = [
    { x: 24, y: 24, w: 62, h: 58, col: '#fff1a8', rot: -0.06 },
    { x: 108, y: 30, w: 58, h: 52, col: '#ffc9de', rot: 0.05 },
    { x: 178, y: 26, w: 56, h: 64, col: '#c6f0e3', rot: -0.04 },
    { x: 46, y: 104, w: 72, h: 58, col: '#dcd2ff', rot: 0.04 },
    { x: 140, y: 106, w: 66, h: 54, col: '#ffffff', rot: -0.05 },
  ];
  notes.forEach((n) => {
    ctx.save();
    ctx.translate(n.x + n.w / 2, n.y + n.h / 2);
    ctx.rotate(n.rot);
    ctx.fillStyle = n.col;
    ctx.fillRect(-n.w / 2, -n.h / 2, n.w, n.h);
    ctx.fillStyle = '#d9577a';
    ctx.beginPath();
    ctx.arc(0, -n.h / 2 + 8, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
  return finishTexture(c, maxAnisotropy);
}

export function createStripedWallpaperTexture(
  colorA: string,
  colorB: string,
  maxAnisotropy: number,
  repeatX = 4,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = colorB;
  ctx.fillRect(0, 0, 64, 128);
  return finishTexture(c, maxAnisotropy, repeatX, 1);
}

