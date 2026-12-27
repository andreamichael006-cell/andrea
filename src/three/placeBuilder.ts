import * as THREE from 'three';
import type { PlaceId } from '../types';
import { PLACES } from '../story/storyData';
import {
  createBrickTexture,
  createCafeMenuTexture,
  createChalkboardTexture,
  createCheckerTileTexture,
  createCityWindowTexture,
  createCorkboardTexture,
  createGrassTexture,
  createPosterTexture,
  createRugTexture,
  createSandTexture,
  createStripedWallpaperTexture,
  createWhiteboardTexture,
  createWindowTexture,
  createWoodFloorTexture,
} from './textures';

export interface BuiltPlace {
  group: THREE.Group;
  update: (t: number) => void;
  dispose: () => void;
  hemisphereSky: number;
  hemisphereGround: number;
  hemisphereIntensity: number;
  sunColor: number;
  sunIntensity: number;
  spotColor: number;
  spotIntensity: number;
}

export function buildPlace(placeId: PlaceId, maxAnisotropy: number): BuiltPlace {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const animators: ((t: number) => void)[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(tex: T): T => {
    textures.push(tex);
    return tex;
  };

  const mat = (
    color: number,
    roughness = 0.78,
    metalness = 0,
    extra: Partial<THREE.MeshStandardMaterialParameters> = {},
  ): THREE.MeshStandardMaterial =>
    trackMat(
      new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }),
    );

  const add = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    m: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    cast = true,
    receive = true,
  ): THREE.Mesh => {
    trackGeo(geo);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  };

  const box = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    m: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    cast = true,
    receive = true,
  ) => add(parent, new THREE.BoxGeometry(w, h, d), m, x, y, z, cast, receive);

  // Helper: catenary string-light garland across 3D space
  const addFairyLights = (
    parent: THREE.Object3D,
    p0: THREE.Vector3,
    mid: THREE.Vector3,
    p1: THREE.Vector3,
    count: number,
    bulbColor: number,
  ) => {
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
    const cordGeo = trackGeo(new THREE.TubeGeometry(curve, 20, 0.014, 6, false));
    const cordMat = mat(0x3a2e38, 0.7);
    const cord = new THREE.Mesh(cordGeo, cordMat);
    parent.add(cord);

    const bulbGeo = trackGeo(new THREE.SphereGeometry(0.055, 8, 8));
    const bulbMat = mat(bulbColor, 0.25, 0, {
      emissive: bulbColor,
      emissiveIntensity: 1.35,
    });
    const bulbs: THREE.Mesh[] = [];
    for (let i = 1; i < count; i++) {
      const pt = curve.getPoint(i / count);
      const b = new THREE.Mesh(bulbGeo, bulbMat);
      b.position.set(pt.x, pt.y - 0.06, pt.z);
      parent.add(b);
      bulbs.push(b);
    }
    animators.push((t) => {
      bulbMat.emissiveIntensity = 1.15 + Math.sin(t * 2.2) * 0.28;
    });
  };

  // Helper: angled translucent sunbeam / moonbeam shaft
  const addLightShaft = (
    parent: THREE.Object3D,
    color: number,
    opacity: number,
    x: number,
    y: number,
    z: number,
    rotZ: number,
    rotX: number,
    radiusBottom = 1.35,
    length = 4.2,
  ) => {
    const geo = trackGeo(new THREE.ConeGeometry(radiusBottom, length, 20, 1, true));
    const m = trackMat(
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    );
    const shaft = new THREE.Mesh(geo, m);
    shaft.position.set(x, y, z);
    shaft.rotation.set(rotX, 0, rotZ);
    parent.add(shaft);
  };

  // Helper: gentle floating 3D dust motes / petals / sparkles
  const addParticles = (
    count: number,
    color: number,
    size: number,
    spreadX: number,
    minY: number,
    maxY: number,
    spreadZ: number,
    driftSpeed: number,
    fall = false,
  ) => {
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * spreadX;
      positions[i * 3 + 1] = minY + Math.random() * (maxY - minY);
      positions[i * 3 + 2] = (Math.random() - 0.5) * spreadZ;
      phases[i] = Math.random() * Math.PI * 2;
    }
    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pMat = trackMat(
      new THREE.PointsMaterial({
        color,
        size,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      }),
    );
    const points = new THREE.Points(geo, pMat);
    group.add(points);

    const baseX = positions.slice();
    const baseY = positions.slice();
    animators.push((t) => {
      const attr = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        const ph = phases[i];
        const x = baseX[i * 3] + Math.sin(t * driftSpeed + ph) * 0.25;
        let y: number;
        if (fall) {
          const span = maxY - minY;
          y = maxY - (((t * driftSpeed * 0.7 + ph * 0.4) % span) + span) % span;
        } else {
          y = baseY[i * 3 + 1] + Math.sin(t * driftSpeed * 0.9 + ph) * 0.18;
        }
        attr.setXYZ(i, x, y, positions[i * 3 + 2]);
      }
      attr.needsUpdate = true;
    });
  };

  // Helper: puffy 3D cloud drifting across outdoor sky
  const addClouds = (color: number, count: number) => {
    const cloudMat = mat(color, 0.96);
    const clouds: { g: THREE.Group; baseX: number; speed: number }[] = [];
    for (let i = 0; i < count; i++) {
      const cg = new THREE.Group();
      const baseX = -8 + i * 5.2;
      cg.position.set(baseX, 3.6 + (i % 2) * 0.75, -6.5 - (i % 3) * 1.4);
      const s = 0.85 + (i % 3) * 0.22;
      cg.scale.setScalar(s);
      add(cg, new THREE.SphereGeometry(0.65, 14, 12), cloudMat, 0, 0, 0, false, false);
      add(cg, new THREE.SphereGeometry(0.5, 12, 10), cloudMat, -0.58, -0.1, 0.08, false, false);
      add(cg, new THREE.SphereGeometry(0.52, 12, 10), cloudMat, 0.58, -0.08, -0.06, false, false);
      group.add(cg);
      clouds.push({ g: cg, baseX, speed: 0.2 + (i % 2) * 0.08 });
    }
    animators.push((t) => {
      clouds.forEach((c) => {
        c.g.position.x = c.baseX + Math.sin(t * c.speed) * 1.1;
      });
    });
  };

  // Helper: hanging glowing pendant lamp
  const addPendantLamp = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    shadeColor: number,
    glowColor: number,
  ) => {
    const cord = add(
      parent,
      new THREE.CylinderGeometry(0.015, 0.015, 1.35, 8),
      mat(0x3a2e38, 0.5),
      x,
      y + 0.78,
      z,
      false,
      false,
    );
    cord.castShadow = false;
    add(
      parent,
      new THREE.ConeGeometry(0.28, 0.24, 18, 1, true),
      mat(shadeColor, 0.45, 0.2, { side: THREE.DoubleSide }),
      x,
      y + 0.08,
      z,
      false,
      false,
    );
    add(
      parent,
      new THREE.SphereGeometry(0.1, 12, 10),
      mat(glowColor, 0.18, 0, { emissive: glowColor, emissiveIntensity: 1.25 }),
      x,
      y - 0.02,
      z,
      false,
      false,
    );
  };

  // Helper: build full 3-wall cutaway room shell with crown molding & baseboards
  const buildRoomShell = (
    wallMat: THREE.Material,
    sideWallMat: THREE.Material,
    trimMat: THREE.Material,
    depth = 5.4,
    width = 8.4,
    height = 4.2,
    backZ = -2.6,
  ) => {
    // Back wall
    box(group, width, height, 0.18, wallMat, 0, height / 2, backZ, false, true);
    box(group, width, 0.22, 0.24, trimMat, 0, 0.11, backZ + 0.06, false, true);
    box(group, width, 0.18, 0.24, trimMat, 0, height - 0.09, backZ + 0.06, false, true);

    // Side cutaway walls (extending forward toward stage wings)
    const sideZ = backZ + depth / 2;
    [-width / 2, width / 2].forEach((sx) => {
      box(group, 0.18, height, depth, sideWallMat, sx, height / 2, sideZ, false, true);
      box(group, 0.24, 0.22, depth, trimMat, sx + (sx < 0 ? 0.04 : -0.04), 0.11, sideZ, false, true);
      box(group, 0.24, 0.18, depth, trimMat, sx + (sx < 0 ? 0.04 : -0.04), height - 0.09, sideZ, false, true);
    });
  };

  // Helper: simple cute wooden chair
  const addChair = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    rotY: number,
    woodMat: THREE.Material,
    cushionMat?: THREE.Material,
  ) => {
    const ch = new THREE.Group();
    ch.position.set(x, 0, z);
    ch.rotation.y = rotY;
    parent.add(ch);
    box(ch, 0.44, 0.06, 0.44, woodMat, 0, 0.42, 0);
    if (cushionMat) {
      box(ch, 0.38, 0.05, 0.38, cushionMat, 0, 0.465, 0);
    }
    [
      [-0.18, -0.18],
      [0.18, -0.18],
      [-0.18, 0.18],
      [0.18, 0.18],
    ].forEach(([lx, lz]) => {
      box(ch, 0.055, 0.42, 0.055, woodMat, lx, 0.21, lz);
    });
    // Backrest posts & slats
    [-0.18, 0.18].forEach((bx) => {
      box(ch, 0.05, 0.56, 0.05, woodMat, bx, 0.72, -0.18);
    });
    box(ch, 0.42, 0.16, 0.04, woodMat, 0, 0.88, -0.18);
    box(ch, 0.36, 0.06, 0.035, woodMat, 0, 0.66, -0.18);
  };

  // Helper: bookshelf filled with colorful books
  const addBookshelf = (
    parent: THREE.Object3D,
    x: number,
    z: number,
    rotY: number,
    woodMat: THREE.Material,
  ) => {
    const bs = new THREE.Group();
    bs.position.set(x, 0, z);
    bs.rotation.y = rotY;
    parent.add(bs);
    box(bs, 0.96, 1.85, 0.36, woodMat, 0, 0.925, 0);
    // Shelves inset visual
    const bookColors = [0xff8fb0, 0x67c9b4, 0xffd066, 0x9c8be2, 0x7cb0f0, 0xf28f6b];
    [0.42, 0.88, 1.34].forEach((sy, row) => {
      box(bs, 0.86, 0.36, 0.28, mat(0x4b3844, 0.9), 0, sy, 0.06, false, false);
      for (let b = 0; b < 5; b++) {
        const bw = 0.11 + (b % 2) * 0.03;
        const bh = 0.22 + ((b + row) % 3) * 0.04;
        box(
          bs,
          bw,
          bh,
          0.22,
          mat(bookColors[(b + row * 2) % bookColors.length], 0.8),
          -0.31 + b * 0.15,
          sy - 0.16 + bh / 2,
          0.11,
        );
      }
    });
  };

  const meta = PLACES[placeId];

  // Tuned warm/cool + theatrical spotlight config per place
  let hemisphereSky = 0xfff6ff;
  let hemisphereGround = 0x8a72a6;
  let hemisphereIntensity = 0.82;
  let sunColor = 0xfff0dd;
  let sunIntensity = 1.05;
  let spotColor = 0xffeacc;
  let spotIntensity = 12;

  if (placeId === 'night') {
    hemisphereSky = 0x656bbf;
    hemisphereGround = 0x352748;
    hemisphereIntensity = 0.56;
    sunColor = 0xa9b8ff;
    sunIntensity = 0.5;
    spotColor = 0xffd699;
    spotIntensity = 10;
  } else if (placeId === 'park' || placeId === 'beach') {
    hemisphereSky = 0xe8f6ff;
    hemisphereGround = placeId === 'beach' ? 0xd9bf8c : 0x6fa861;
    hemisphereIntensity = 1.05;
    sunColor = 0xfff3d4;
    sunIntensity = 1.4;
    spotColor = 0xfff4dd;
    spotIntensity = 10;
  } else if (placeId === 'cafe') {
    hemisphereSky = 0xffeeda;
    hemisphereGround = 0x7b5645;
    hemisphereIntensity = 0.8;
    sunColor = 0xffdfb8;
    sunIntensity = 1.0;
    spotColor = 0xffd59e;
    spotIntensity = 14;
  }

  // Floor setup — indoor stage vs expansive outdoor terrain running into horizon fog
  if (meta.isOutdoor) {
    const floorTex = trackTex(
      placeId === 'beach'
        ? createSandTexture(maxAnisotropy)
        : createGrassTexture(maxAnisotropy),
    );
    const ground = add(
      group,
      new THREE.PlaneGeometry(58, 58),
      mat(0xffffff, 0.94, 0, { map: floorTex }),
      0,
      0,
      0,
      false,
      true,
    );
    ground.rotation.x = -Math.PI / 2;
  } else {
    let floorTex: THREE.CanvasTexture;
    if (placeId === 'cafe') {
      floorTex = trackTex(createCheckerTileTexture('#f7ecdf', '#c78c72', maxAnisotropy, 5));
    } else if (placeId === 'bedroom' || placeId === 'night') {
      floorTex = trackTex(
        createWoodFloorTexture(
          placeId === 'night' ? '#5e466e' : '#cfa282',
          placeId === 'night' ? '#422e50' : '#9c6e50',
          maxAnisotropy,
          3.8,
          2.6,
        ),
      );
    } else if (placeId === 'office') {
      floorTex = trackTex(createCheckerTileTexture('#adb6cc', '#a1aac0', maxAnisotropy, 6));
    } else {
      floorTex = trackTex(createWoodFloorTexture('#d1c4b2', '#aa9b88', maxAnisotropy, 4, 3));
    }
    box(
      group,
      9.4,
      0.24,
      6.0,
      mat(0xffffff, placeId === 'cafe' ? 0.55 : 0.84, 0, { map: floorTex }),
      0,
      -0.12,
      0.1,
      false,
      true,
    );
  }

  // Place-specific 3D play sets
  if (placeId === 'bedroom' || placeId === 'night') {
    const isNight = placeId === 'night';
    const stripeTex = trackTex(
      createStripedWallpaperTexture(
        isNight ? '#3f3870' : '#f7cce0',
        isNight ? '#49417e' : '#fbdbe9',
        maxAnisotropy,
        6,
      ),
    );
    const wallMat = mat(0xffffff, 0.92, 0, { map: stripeTex });
    const sideWallMat = mat(isNight ? 0x3b3569 : 0xf4c3d9, 0.92);
    const trimMat = mat(isNight ? 0x625a9c : 0xfff7fb, 0.8);
    const woodMat = mat(isNight ? 0x6e5478 : 0xc08a6b, 0.72);

    buildRoomShell(wallMat, sideWallMat, trimMat);

    // Cozy patterned rug (raised slightly to avoid Z-fighting)
    const rugTex = trackTex(createRugTexture(maxAnisotropy));
    box(
      group,
      3.8,
      0.035,
      2.5,
      mat(0xffffff, 0.96, 0, {
        map: rugTex,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
      0.15,
      0.018,
      0.25,
      false,
      true,
    );

    // Draped canopy fairy lights across back corners & ceiling depth
    addFairyLights(
      group,
      new THREE.Vector3(-4.0, 3.65, -2.35),
      new THREE.Vector3(0, 3.15, -2.32),
      new THREE.Vector3(4.0, 3.65, -2.35),
      11,
      0xffe49e,
    );
    addFairyLights(
      group,
      new THREE.Vector3(-4.0, 3.55, -2.3),
      new THREE.Vector3(-4.0, 3.25, -0.2),
      new THREE.Vector3(-4.0, 3.55, 1.9),
      7,
      0xffd6ec,
    );

    // Cozy Bed with layered pillows & plush teddy bear
    const bedGroup = new THREE.Group();
    bedGroup.position.set(-2.3, 0, -1.25);
    group.add(bedGroup);
    const duvetMat = mat(isNight ? 0x7b6bc7 : 0x9d8be0, 0.92);
    const sheetMat = mat(0xfffaf6, 0.88);
    const accentQuiltMat = mat(isNight ? 0x6454b0 : 0xff9dc2, 0.9);
    [
      [-0.72, -0.92],
      [0.72, -0.92],
      [-0.72, 0.92],
      [0.72, 0.92],
    ].forEach(([lx, lz]) => {
      box(bedGroup, 0.14, 0.28, 0.14, woodMat, lx, 0.14, lz);
    });
    box(bedGroup, 1.62, 0.18, 2.02, woodMat, 0, 0.29, 0);
    box(bedGroup, 1.66, 1.08, 0.15, woodMat, 0, 0.78, -0.98);
    box(bedGroup, 1.48, 0.24, 1.88, sheetMat, 0, 0.49, 0);
    box(bedGroup, 1.54, 0.22, 1.28, duvetMat, 0, 0.58, 0.28);
    box(bedGroup, 1.56, 0.23, 0.42, accentQuiltMat, 0, 0.585, 0.78);
    box(bedGroup, 1.12, 0.2, 0.48, sheetMat, 0, 0.68, -0.62).rotation.x = 0.08;
    box(bedGroup, 0.45, 0.28, 0.22, accentQuiltMat, -0.25, 0.74, -0.35).rotation.set(-0.2, 0.2, 0.08);
    // Cute teddy bear sitting on the bed!
    const teddy = new THREE.Group();
    teddy.position.set(0.32, 0.72, -0.45);
    teddy.rotation.y = -0.35;
    bedGroup.add(teddy);
    const bearMat = mat(0xb87b52, 0.92);
    add(teddy, new THREE.SphereGeometry(0.14, 12, 10), bearMat, 0, 0.12, 0);
    add(teddy, new THREE.SphereGeometry(0.11, 12, 10), bearMat, 0, 0.3, 0.02);
    [-0.08, 0.08].forEach((ex) => {
      add(teddy, new THREE.SphereGeometry(0.04, 8, 8), bearMat, ex, 0.39, 0.01);
    });

    // Nightstand + glowing lamp
    const stand = new THREE.Group();
    stand.position.set(-0.98, 0, -1.92);
    group.add(stand);
    box(stand, 0.58, 0.64, 0.48, woodMat, 0, 0.32, 0);
    box(stand, 0.46, 0.18, 0.04, trimMat, 0, 0.44, 0.24);
    add(stand, new THREE.CylinderGeometry(0.05, 0.11, 0.24, 14), mat(0x9b7a62, 0.5), 0, 0.76, 0);
    const shadeMat = mat(isNight ? 0xffe49e : 0xfff4d6, 0.6, 0, {
      emissive: isNight ? 0xffcc66 : 0xffe8b0,
      emissiveIntensity: isNight ? 1.1 : 0.32,
    });
    add(stand, new THREE.CylinderGeometry(0.12, 0.22, 0.26, 18), shadeMat, 0, 0.96, 0);
    if (isNight) {
      const lampLight = new THREE.PointLight(0xffc970, 5.2, 7.5, 1.5);
      lampLight.position.set(0, 0.92, 0.2);
      stand.add(lampLight);
    }

    // Window with draped side curtains & angled sun/moon light shaft!
    const winTex = trackTex(createWindowTexture(isNight, maxAnisotropy));
    box(group, 1.64, 1.44, 0.1, trimMat, 0.55, 2.2, -2.48, false, false);
    const paneMat = mat(0xffffff, 0.32, 0, {
      map: winTex,
      emissive: isNight ? 0x2f2f78 : 0xb2e3ff,
      emissiveMap: winTex,
      emissiveIntensity: isNight ? 0.85 : 0.42,
    });
    box(group, 1.44, 1.24, 0.04, paneMat, 0.55, 2.2, -2.43, false, false);
    box(group, 1.78, 0.1, 0.22, trimMat, 0.55, 1.46, -2.4, true, true);
    // Curtains flanking window
    const curtainMat = mat(isNight ? 0x6f5ba8 : 0xff9ec2, 0.94);
    [-0.36, 1.46].forEach((cx) => {
      add(group, new THREE.CylinderGeometry(0.13, 0.18, 1.9, 12), curtainMat, cx, 2.15, -2.35, false, false).scale.z = 0.6;
    });
    // Light shaft streaming into room from window
    addLightShaft(
      group,
      isNight ? 0xaec2ff : 0xfff3d4,
      isNight ? 0.09 : 0.08,
      0.55,
      1.2,
      -0.8,
      0.16,
      0.65,
      1.4,
      3.8,
    );

    // Floating shelf + little framed poster on back & left wall
    const posterTex = trackTex(createPosterTexture(maxAnisotropy));
    box(group, 0.8, 1.0, 0.06, mat(0xffffff, 0.72, 0, { map: posterTex }), -2.15, 2.35, -2.46, false, false);
    box(group, 1.2, 0.08, 0.26, woodMat, -3.95, 2.15, -0.35);
    box(group, 0.18, 0.26, 0.14, mat(0x67c9b4, 0.8), -3.95, 2.32, -0.5);
    add(group, new THREE.CylinderGeometry(0.1, 0.08, 0.16, 12), mat(0xdc8566, 0.8), -3.95, 2.27, -0.08);
    add(group, new THREE.SphereGeometry(0.14, 12, 10), mat(0x52a866, 0.84), -3.95, 2.44, -0.08);

    // Right wall: tall wardrobe + cozy armchair
    box(group, 1.1, 2.15, 0.62, woodMat, 2.75, 1.075, -2.05);
    box(group, 1.18, 0.14, 0.7, woodMat, 2.75, 2.2, -2.03);
    box(group, 0.03, 1.9, 0.02, mat(0x6e4a38, 0.75), 2.75, 1.08, -1.73, false, false);
    [-0.09, 0.09].forEach((dx) => {
      add(group, new THREE.SphereGeometry(0.035, 10, 8), mat(0xf2cf72, 0.3, 0.75), 2.75 + dx, 1.08, -1.71, false, false);
    });
    addBookshelf(group, 3.85, -0.55, -Math.PI / 2, woodMat);
    addPendantLamp(group, 0, 3.45, -0.1, isNight ? 0x62579c : 0xffb8d1, 0xffe9b0);

    addParticles(
      isNight ? 36 : 24,
      isNight ? 0xfff3b8 : 0xffe9f5,
      isNight ? 0.09 : 0.06,
      7.2,
      0.5,
      3.8,
      4.0,
      isNight ? 0.65 : 0.45,
      false,
    );
  } else if (placeId === 'college' || placeId === 'office') {
    const isCollege = placeId === 'college';
    const wallMat = mat(isCollege ? 0xf5f0e6 : 0xedf1f7, 0.9);
    const sideWallMat = mat(isCollege ? 0xede6d9 : 0xe4e9f2, 0.9);
    const wainscotMat = mat(isCollege ? 0xd4bb9b : 0xc6d0e3, 0.85);
    const frameMat = mat(isCollege ? 0x8a5b3e : 0x8e99ad, 0.52, isCollege ? 0 : 0.45);

    buildRoomShell(wallMat, sideWallMat, wainscotMat);
    box(group, 8.4, 0.95, 0.22, wainscotMat, 0, 0.475, -2.56, false, true);

    // Chalkboard / Whiteboard
    const boardTex = trackTex(
      isCollege ? createChalkboardTexture(maxAnisotropy) : createWhiteboardTexture(maxAnisotropy),
    );
    box(group, 3.5, 1.6, 0.1, frameMat, 0, 2.2, -2.5, false, false);
    box(group, 3.3, 1.42, 0.04, mat(0xffffff, 0.62, 0, { map: boardTex }), 0, 2.2, -2.44, false, false);
    box(group, 2.8, 0.07, 0.14, frameMat, 0, 1.38, -2.4);

    // Left angled wall: tall sunlit window (college) or city skyline window (office) + light shaft
    const winTex = trackTex(
      isCollege ? createWindowTexture(false, maxAnisotropy) : createCityWindowTexture(maxAnisotropy),
    );
    box(group, 0.1, 1.75, 2.1, mat(0xffffff, 0.5), -4.08, 2.25, -0.45, false, false);
    box(
      group,
      0.06,
      1.58,
      1.92,
      mat(0xffffff, 0.3, 0, { map: winTex, emissive: 0xc2e2ff, emissiveMap: winTex, emissiveIntensity: 0.35 }),
      -4.04,
      2.25,
      -0.45,
      false,
      false,
    );
    addLightShaft(group, 0xfff5db, 0.075, -2.4, 1.45, -0.35, -0.78, 0.15, 1.5, 4.2);

    // Cork bulletin board (college) or bookshelf (office) on right wall
    if (isCollege) {
      const corkTex = trackTex(createCorkboardTexture(maxAnisotropy));
      box(group, 0.1, 1.15, 1.55, frameMat, 4.08, 2.2, -0.5, false, false);
      box(group, 0.06, 1.0, 1.4, mat(0xffffff, 0.85, 0, { map: corkTex }), 4.04, 2.2, -0.5, false, false);
      addBookshelf(group, 3.65, -2.15, 0, mat(0x9a6a4b, 0.78));
    } else {
      addBookshelf(group, 3.6, -2.1, 0, mat(0x6c7a94, 0.6));
      addBookshelf(group, 3.85, -0.25, -Math.PI / 2, mat(0x6c7a94, 0.6));
    }

    // Wall clock
    const clockGroup = new THREE.Group();
    clockGroup.position.set(2.65, 2.65, -2.46);
    group.add(clockGroup);
    add(clockGroup, new THREE.CylinderGeometry(0.3, 0.3, 0.07, 24), frameMat, 0, 0, 0).rotation.x = Math.PI / 2;
    add(clockGroup, new THREE.CylinderGeometry(0.24, 0.24, 0.08, 24), mat(0xffffff, 0.6), 0, 0, 0.01).rotation.x = Math.PI / 2;
    box(clockGroup, 0.025, 0.15, 0.02, mat(0x2a2438, 0.4), 0, 0.055, 0.06, false, false);
    box(clockGroup, 0.12, 0.022, 0.02, mat(0x2a2438, 0.4), 0.045, 0, 0.06, false, false);

    // Overhead hanging pendant lamps
    addPendantLamp(group, -1.75, 3.45, -0.65, isCollege ? 0x3b6e5c : 0x5c6d8a, 0xfff0c8);
    addPendantLamp(group, 1.75, 3.45, -0.65, isCollege ? 0x3b6e5c : 0x5c6d8a, 0xfff0c8);

    // Desks + chairs + rich study/work props
    const deskTopMat = mat(isCollege ? 0xc88d5d : 0xdde3ee, isCollege ? 0.7 : 0.45);
    const deskLegMat = mat(isCollege ? 0x6f5b4f : 0x5c687e, 0.45, 0.38);
    [-2.05, 2.05].forEach((x, idx) => {
      const desk = new THREE.Group();
      desk.position.set(x, 0, -1.05);
      group.add(desk);
      box(desk, 1.32, 0.08, 0.72, deskTopMat, 0, 0.76, 0);
      [
        [-0.58, -0.28],
        [0.58, -0.28],
        [-0.58, 0.28],
        [0.58, 0.28],
      ].forEach(([lx, lz]) => {
        box(desk, 0.075, 0.74, 0.075, deskLegMat, lx, 0.37, lz);
      });
      addChair(group, x, -0.42, Math.PI, isCollege ? mat(0x9a6a4b, 0.75) : mat(0x4b556a, 0.5), mat(isCollege ? 0x4b8774 : 0x6d93c4, 0.85));

      if (isCollege) {
        box(desk, 0.36, 0.06, 0.26, mat(idx === 0 ? 0xff8fb0 : 0x63b9a4, 0.78), -0.22, 0.83, 0);
        box(desk, 0.32, 0.05, 0.22, mat(0xfff1a8, 0.78), -0.2, 0.885, 0.02).rotation.y = 0.2;
        if (idx === 0) {
          // Little classroom globe!
          add(desk, new THREE.CylinderGeometry(0.08, 0.1, 0.04, 14), mat(0x6e4a38, 0.5), 0.35, 0.82, -0.08);
          add(desk, new THREE.SphereGeometry(0.14, 16, 12), mat(0x5da9e9, 0.45), 0.35, 0.99, -0.08);
        } else {
          // Cute pastel backpack beside desk
          box(group, 0.38, 0.44, 0.22, mat(0xff8fb0, 0.88), 2.75, 0.22, -0.75);
        }
      } else {
        // Dual-tone monitor + keyboard + mug + desk lamp
        box(desk, 0.62, 0.36, 0.04, mat(0x2e3645, 0.32, 0.45), 0, 1.09, -0.15);
        box(desk, 0.54, 0.28, 0.02, mat(0xadd0f7, 0.2, 0, { emissive: 0x4f84c4, emissiveIntensity: 0.32 }), 0, 1.09, -0.125, false, false);
        box(desk, 0.08, 0.15, 0.08, mat(0x4b5568, 0.35, 0.5), 0, 0.875, -0.15);
        box(desk, 0.42, 0.025, 0.14, mat(0x3a4354, 0.5), 0, 0.81, 0.12);
        add(desk, new THREE.CylinderGeometry(0.055, 0.05, 0.1, 14), mat(0xffffff, 0.3), 0.42, 0.85, 0.1);
      }
    });

    // Tall corner potted plant
    const pot = new THREE.Group();
    pot.position.set(-3.25, 0, -1.95);
    group.add(pot);
    add(pot, new THREE.CylinderGeometry(0.28, 0.2, 0.42, 16), mat(0xcf7c5c, 0.82), 0, 0.21, 0);
    add(pot, new THREE.CylinderGeometry(0.045, 0.06, 0.9, 10), mat(0x7c5439, 0.9), 0, 0.72, 0);
    add(pot, new THREE.SphereGeometry(0.36, 16, 14), mat(0x4ea363, 0.82), 0, 1.18, 0);
    add(pot, new THREE.SphereGeometry(0.26, 14, 12), mat(0x68bd79, 0.82), 0.22, 1.38, 0.08);
    add(pot, new THREE.SphereGeometry(0.22, 14, 12), mat(0x68bd79, 0.82), -0.2, 1.32, -0.06);

    addParticles(18, 0xfff5db, 0.05, 7.0, 0.6, 3.6, 3.5, 0.35, false);
  } else if (placeId === 'cafe') {
    const brickTex = trackTex(createBrickTexture('#b96f59', '#e8d7cb', maxAnisotropy, 4, 2));
    const upperWallMat = mat(0xf7dfc9, 0.9);
    const sideWallMat = mat(0xecc6ac, 0.9);
    const woodMat = mat(0x6d4234, 0.72);
    const creamMat = mat(0xfff7ee, 0.82);

    buildRoomShell(upperWallMat, sideWallMat, woodMat);
    // Warm brick wainscot on lower back wall
    box(group, 8.3, 1.35, 0.22, mat(0xffffff, 0.9, 0, { map: brickTex }), 0, 0.675, -2.54, false, true);

    // Striped café awning across top back wall
    for (let i = -4; i <= 4; i++) {
      box(
        group,
        0.92,
        0.4,
        0.38,
        mat(Math.abs(i) % 2 === 0 ? 0xfff6ee : 0xd66363, 0.82),
        i * 0.92,
        3.25,
        -2.32,
        false,
        false,
      ).rotation.x = 0.28;
    }

    // Café espresso counter in midground behind dolls
    const counter = new THREE.Group();
    counter.position.set(0, 0, -1.78);
    group.add(counter);
    box(counter, 4.4, 0.92, 0.78, woodMat, 0, 0.46, 0);
    box(counter, 4.55, 0.08, 0.88, mat(0xfff4e8, 0.42), 0, 0.94, 0);
    // Espresso machine & glass pastry dome
    box(counter, 0.56, 0.44, 0.4, mat(0xc7ccd6, 0.25, 0.78), -1.25, 1.2, 0);
    add(counter, new THREE.CylinderGeometry(0.28, 0.28, 0.04, 18), creamMat, 1.15, 1.0, 0.04);
    add(
      counter,
      new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      mat(0xffffff, 0.1, 0, { transparent: true, opacity: 0.36 }),
      1.15,
      1.02,
      0.04,
      false,
      false,
    );
    box(counter, 0.26, 0.12, 0.2, mat(0xff8fb0, 0.82), 1.15, 1.08, 0.04);

    // Menu chalkboard + crisscrossing café Edison string lights
    const menuTex = trackTex(createCafeMenuTexture(maxAnisotropy));
    box(group, 1.9, 1.32, 0.06, mat(0xffffff, 0.7, 0, { map: menuTex }), 0, 2.28, -2.46, false, false);
    addFairyLights(
      group,
      new THREE.Vector3(-4.0, 3.6, -2.2),
      new THREE.Vector3(0, 2.95, -0.8),
      new THREE.Vector3(4.0, 3.6, 0.4),
      12,
      0xffd896,
    );
    addFairyLights(
      group,
      new THREE.Vector3(4.0, 3.6, -2.2),
      new THREE.Vector3(0, 2.95, -0.8),
      new THREE.Vector3(-4.0, 3.6, 0.4),
      12,
      0xffd896,
    );

    // Side café window with golden hour light shaft
    const winTex = trackTex(createWindowTexture(false, maxAnisotropy));
    box(group, 0.1, 1.65, 1.9, creamMat, -4.08, 2.2, -0.45, false, false);
    box(group, 0.06, 1.48, 1.72, mat(0xffffff, 0.35, 0, { map: winTex }), -4.04, 2.2, -0.45, false, false);
    addLightShaft(group, 0xffdfb0, 0.09, -2.2, 1.35, -0.2, -0.78, 0.18, 1.5, 4.0);

    // Hanging Edison pendants over foreground table
    addPendantLamp(group, 0, 3.05, 0.65, 0x3b2a2d, 0xffcf88);

    // Cozy round foreground bistro table + chairs
    const table = new THREE.Group();
    table.position.set(0, 0, 0.72);
    group.add(table);
    add(table, new THREE.CylinderGeometry(0.66, 0.66, 0.075, 28), mat(0xfffaf6, 0.4), 0, 0.76, 0);
    add(table, new THREE.CylinderGeometry(0.065, 0.08, 0.74, 16), mat(0x4b2f3a, 0.38, 0.55), 0, 0.37, 0);
    add(table, new THREE.CylinderGeometry(0.34, 0.38, 0.05, 22), mat(0x4b2f3a, 0.38, 0.55), 0, 0.025, 0);

    addChair(group, -1.02, 0.72, Math.PI / 2, woodMat, mat(0xff8fb0, 0.88));
    addChair(group, 1.02, 0.72, -Math.PI / 2, woodMat, mat(0x67c9b4, 0.88));

    // Steaming latte cups + tiny vase flower
    const steamMat = mat(0xffffff, 0.9, 0, { transparent: true, opacity: 0.46 });
    const steamPuffs: THREE.Mesh[] = [];
    [-0.28, 0.28].forEach((x, idx) => {
      add(table, new THREE.CylinderGeometry(0.11, 0.085, 0.02, 16), mat(0xffffff, 0.28), x, 0.81, 0);
      add(
        table,
        new THREE.CylinderGeometry(0.08, 0.058, 0.13, 16),
        mat(idx === 0 ? 0xff7fab : 0x67c9b4, 0.35),
        x,
        0.875,
        0,
      );
      const puff = add(table, new THREE.SphereGeometry(0.045, 10, 8), steamMat, x, 1.02, 0, false, false);
      steamPuffs.push(puff);
    });
    add(table, new THREE.CylinderGeometry(0.05, 0.065, 0.15, 12), mat(0xf6d38b, 0.35), 0, 0.87, -0.16);
    add(table, new THREE.SphereGeometry(0.072, 10, 8), mat(0xff9bb5, 0.75), 0, 0.99, -0.16, false, false);

    animators.push((t) => {
      steamPuffs.forEach((p, idx) => {
        const phase = (t * 0.7 + idx * 0.5) % 1;
        p.position.y = 0.98 + phase * 0.42;
        p.scale.setScalar(0.62 + phase * 0.78);
      });
    });

    // Warm café glow
    const cafeGlow = new THREE.PointLight(0xffcb88, 3.6, 8.5, 1.5);
    cafeGlow.position.set(0, 2.75, 0.7);
    group.add(cafeGlow);
    addParticles(20, 0xffe4b8, 0.05, 6.8, 0.5, 3.4, 3.8, 0.38, false);
  } else if (placeId === 'park') {
    // Distant rolling grassy hills for rich multi-plane parallax depth!
    const hillMatA = mat(0x6fb862, 0.95);
    const hillMatB = mat(0x5ea856, 0.95);
    [
      { x: -6.5, z: -9.5, r: 5.2, sy: 0.45, m: hillMatA },
      { x: 1.5, z: -11.5, r: 6.4, sy: 0.42, m: hillMatB },
      { x: 7.5, z: -9.2, r: 5.0, sy: 0.48, m: hillMatA },
    ].forEach((h) => {
      const hill = add(group, new THREE.SphereGeometry(h.r, 22, 16), h.m, h.x, -0.5, h.z, false, true);
      hill.scale.set(1.25, h.sy, 0.75);
    });

    // Curved stepping stone path leading into the scene
    const stoneMat = mat(0xd8d3cc, 0.88);
    [-3.2, -2.3, -1.4, -0.5, 0.4, 1.3, 2.1].forEach((z, idx) => {
      const stone = add(
        group,
        new THREE.CylinderGeometry(0.42, 0.46, 0.045, 16),
        stoneMat,
        Math.sin(idx * 0.7) * 0.45,
        0.02,
        z,
        false,
        true,
      );
      stone.scale.set(1.28, 1, 0.82);
    });

    // White garden picket fence along mid-background left/right
    const fenceMat = mat(0xfffaf4, 0.85);
    [-3.4, 3.4].forEach((baseX) => {
      box(group, 2.6, 0.08, 0.08, fenceMat, baseX, 0.55, -3.2);
      box(group, 2.6, 0.08, 0.08, fenceMat, baseX, 0.25, -3.2);
      for (let p = -3; p <= 3; p++) {
        box(group, 0.14, 0.86, 0.06, fenceMat, baseX + p * 0.36, 0.43, -3.17);
      }
    });

    // White arched floral trellis framing center background
    const trellisMat = mat(0xfff8f2, 0.82);
    const arch = add(
      group,
      new THREE.TorusGeometry(1.7, 0.09, 10, 28, Math.PI),
      trellisMat,
      0,
      2.15,
      -3.2,
    );
    arch.castShadow = true;
    [-1.7, 1.7].forEach((px) => {
      box(group, 0.16, 2.15, 0.16, trellisMat, px, 1.075, -3.2);
    });
    // Pink blossom clusters climbing the arch
    const blossomMat = mat(0xffa4c8, 0.84);
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * Math.PI;
      add(
        group,
        new THREE.SphereGeometry(0.18 + (i % 2) * 0.05, 10, 8),
        i % 2 === 0 ? blossomMat : mat(0x66bd6a, 0.84),
        Math.cos(a) * 1.7,
        2.15 + Math.sin(a) * 1.7,
        -3.12,
        false,
        false,
      );
    }

    // Multi-part stylized park trees arranged in depth layers
    const trunkMat = mat(0x8a5b3e, 0.9);
    const leafDarkMat = mat(0x4ea356, 0.86);
    const leafLightMat = mat(0x74c76b, 0.86);
    const trees = [
      { x: -3.6, z: -2.2, s: 1.18 },
      { x: -2.2, z: -4.4, s: 1.05 },
      { x: 2.8, z: -3.6, s: 1.25 },
      { x: 4.4, z: -1.6, s: 0.95 },
      { x: -5.2, z: -4.8, s: 1.3 },
      { x: 5.4, z: -5.2, s: 1.32 },
    ];
    trees.forEach((tr) => {
      const tree = new THREE.Group();
      tree.position.set(tr.x, 0, tr.z);
      tree.scale.setScalar(tr.s);
      group.add(tree);
      add(tree, new THREE.CylinderGeometry(0.14, 0.22, 1.5, 12), trunkMat, 0, 0.75, 0);
      add(tree, new THREE.SphereGeometry(0.75, 16, 14), leafDarkMat, 0, 1.82, 0);
      add(tree, new THREE.SphereGeometry(0.56, 14, 12), leafLightMat, -0.38, 1.66, 0.22);
      add(tree, new THREE.SphereGeometry(0.52, 14, 12), leafLightMat, 0.4, 1.94, -0.15);
    });

    // Vintage glowing park lamp post
    const lampPost = new THREE.Group();
    lampPost.position.set(-1.65, 0, -1.6);
    group.add(lampPost);
    const ironMat = mat(0x3a434e, 0.42, 0.65);
    add(lampPost, new THREE.CylinderGeometry(0.05, 0.09, 2.35, 12), ironMat, 0, 1.175, 0);
    add(
      lampPost,
      new THREE.SphereGeometry(0.2, 14, 12),
      mat(0xfff4cf, 0.2, 0, { emissive: 0xffd778, emissiveIntensity: 0.85 }),
      0,
      2.46,
      0,
      false,
      false,
    );

    // Park bench
    const bench = new THREE.Group();
    bench.position.set(1.55, 0, -1.35);
    bench.rotation.y = -0.28;
    group.add(bench);
    const slatMat = mat(0xc78f60, 0.76);
    box(bench, 1.65, 0.08, 0.46, slatMat, 0, 0.46, 0);
    box(bench, 1.65, 0.36, 0.07, slatMat, 0, 0.78, -0.2);
    [-0.7, 0.7].forEach((lx) => {
      box(bench, 0.08, 0.46, 0.44, ironMat, lx, 0.23, 0);
      box(bench, 0.07, 0.52, 0.07, ironMat, lx, 0.72, -0.2);
    });

    // Scatter flowers
    const flowerColors = [0xff8fb8, 0xffe47c, 0xc9a8f5, 0xffffff];
    for (let i = 0; i < 18; i++) {
      const angle = i * 0.75;
      const dist = 1.9 + (i % 4) * 0.8;
      add(
        group,
        new THREE.SphereGeometry(0.07, 8, 8),
        mat(flowerColors[i % flowerColors.length], 0.8),
        Math.cos(angle) * dist,
        0.07,
        Math.sin(angle) * dist * 0.65 - 0.8,
        false,
        false,
      );
    }

    addClouds(0xffffff, 4);
    addParticles(32, 0xffbdd8, 0.075, 9.5, 0.3, 4.2, 5.2, 0.55, true);
  } else if (placeId === 'beach') {
    // Shimmering turquoise ocean fading into horizon fog
    const waterMat = mat(0x36b5df, 0.16, 0.16, { transparent: true, opacity: 0.94 });
    const sea = add(
      group,
      new THREE.PlaneGeometry(60, 28),
      waterMat,
      0,
      0.04,
      -16.2,
      false,
      true,
    );
    sea.rotation.x = -Math.PI / 2;

    // Warm golden sun disc above horizon
    add(
      group,
      new THREE.SphereGeometry(1.4, 22, 18),
      mat(0xfff0aa, 0.3, 0, { emissive: 0xffdc78, emissiveIntensity: 0.8 }),
      3.8,
      3.9,
      -14.5,
      false,
      false,
    );

    // Distant coastal island silhouettes
    add(group, new THREE.SphereGeometry(3.2, 18, 12), mat(0x6db8a8, 0.95), -5.8, -0.4, -12.5, false, false).scale.set(1.6, 0.42, 0.8);
    add(group, new THREE.SphereGeometry(2.4, 16, 12), mat(0x7cc4b5, 0.95), 6.2, -0.35, -13.5, false, false).scale.set(1.5, 0.38, 0.75);

    // Bobbing sailboat out on the water!
    const boat = new THREE.Group();
    boat.position.set(-1.6, 0.12, -5.8);
    group.add(boat);
    box(boat, 1.15, 0.24, 0.46, mat(0xd96666, 0.65), 0, 0.12, 0);
    box(boat, 0.06, 1.35, 0.06, mat(0x6d4a36, 0.7), 0, 0.82, 0);
    const sailGeo = new THREE.ConeGeometry(0.48, 1.1, 3);
    const sail = add(boat, sailGeo, mat(0xfffcf5, 0.85), 0.24, 0.85, 0);
    sail.scale.set(0.95, 1, 0.14);
    sail.rotation.z = 0.06;

    // Animated dual white foam shoreline bands
    const foamMat = mat(0xf6fcff, 0.65, 0, { transparent: true, opacity: 0.82 });
    const foam1 = add(group, new THREE.PlaneGeometry(44, 0.68), foamMat, 0, 0.055, -2.55, false, false);
    foam1.rotation.x = -Math.PI / 2;
    const foam2 = add(group, new THREE.PlaneGeometry(44, 0.35), foamMat, 0, 0.06, -3.55, false, false);
    foam2.rotation.x = -Math.PI / 2;

    animators.push((t) => {
      foam1.position.z = -2.55 + Math.sin(t * 1.35) * 0.24;
      foam2.position.z = -3.55 + Math.cos(t * 1.1) * 0.2;
      boat.position.y = 0.12 + Math.sin(t * 1.6) * 0.07;
      boat.rotation.z = Math.sin(t * 1.2) * 0.06;
      boat.position.x = -1.6 + Math.sin(t * 0.25) * 0.9;
    });

    // Stylized palm trees flanking beach
    const palmTrunkMat = mat(0x9a6b47, 0.9);
    const frondMat = mat(0x3ea66e, 0.78);
    [-3.1, 3.0].forEach((px, idx) => {
      const palm = new THREE.Group();
      palm.position.set(px, 0, -2.0);
      group.add(palm);
      const lean = idx === 0 ? 0.16 : -0.16;
      for (let s = 0; s < 5; s++) {
        const seg = add(
          palm,
          new THREE.CylinderGeometry(0.11 - s * 0.01, 0.14 - s * 0.01, 0.5, 10),
          palmTrunkMat,
          Math.sin(s * 0.35) * lean * 1.65,
          0.23 + s * 0.44,
          0,
        );
        seg.rotation.z = -lean * 0.6;
      }
      const topX = Math.sin(4 * 0.35) * lean * 1.65;
      for (let f = 0; f < 6; f++) {
        const frond = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.58, 10, 8)), frondMat);
        frond.scale.set(1.65, 0.16, 0.44);
        const angle = (f / 6) * Math.PI * 2;
        frond.position.set(topX + Math.cos(angle) * 0.6, 2.3, Math.sin(angle) * 0.6);
        frond.rotation.y = -angle;
        frond.rotation.z = -0.34;
        frond.castShadow = true;
        palm.add(frond);
      }
    });

    // Beach umbrella + pastel towel + beach ball + mini sandcastle!
    const umb = new THREE.Group();
    umb.position.set(1.75, 0, -0.75);
    umb.rotation.z = -0.12;
    group.add(umb);
    add(umb, new THREE.CylinderGeometry(0.042, 0.042, 2.15, 10), mat(0xffffff, 0.4), 0, 1.04, 0);
    for (let w = 0; w < 8; w++) {
      const wedge = add(
        umb,
        new THREE.ConeGeometry(1.22, 0.46, 3, 1, false, (w / 8) * Math.PI * 2, (Math.PI * 2) / 8),
        mat(w % 2 === 0 ? 0xff7fab : 0xfff8f2, 0.72),
        0,
        2.12,
        0,
      );
      wedge.rotation.y = (w / 8) * Math.PI * 2;
    }
    box(group, 1.2, 0.025, 1.75, mat(0x9ce2d2, 0.92), 1.85, 0.015, 0.05, false, true);
    add(group, new THREE.SphereGeometry(0.22, 14, 12), mat(0xffc95e, 0.35), 1.05, 0.22, 0.65);

    // Mini sandcastle!
    const sandMat = mat(0xe3c382, 0.95);
    box(group, 0.56, 0.26, 0.56, sandMat, -1.7, 0.13, 0.35);
    add(group, new THREE.CylinderGeometry(0.11, 0.13, 0.44, 10), sandMat, -1.92, 0.22, 0.15);
    add(group, new THREE.CylinderGeometry(0.11, 0.13, 0.44, 10), sandMat, -1.48, 0.22, 0.15);
    add(group, new THREE.ConeGeometry(0.14, 0.2, 10), mat(0xff7fab, 0.78), -1.7, 0.36, 0.35);

    addClouds(0xfffaf2, 4);
    addParticles(24, 0xfff6d4, 0.06, 9.0, 0.4, 3.6, 5.0, 0.45, false);
  }

  return {
    group,
    update: (t: number) => {
      for (let i = 0; i < animators.length; i++) {
        animators[i](t);
      }
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((tex) => tex.dispose());
    },
    hemisphereSky,
    hemisphereGround,
    hemisphereIntensity,
    sunColor,
    sunIntensity,
    spotColor,
    spotIntensity,
  };
}
