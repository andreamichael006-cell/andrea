import * as THREE from 'three';
import type { AnimId } from '../types';

export interface DollRig {
  group: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  eyes: THREE.Group[];
  mouth: THREE.Mesh;
  legL: THREE.Group;
  legR: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  dressMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  shadowDisc: THREE.Mesh;
  anim: AnimId;
  target: THREE.Vector3 | null;
  talk: boolean;
  isMain: boolean;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  };
}

function makeMat(
  color: number,
  roughness: number,
  metalness = 0,
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export function createDoll(
  dressHex: number,
  hairHex: number,
  shadowTexture: THREE.Texture,
  scale = 1,
  isMain = true,
): DollRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const addMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
  ): THREE.Mesh => {
    trackGeo(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  // Materials with varied roughness between adjacent surfaces
  const skinMat = trackMat(makeMat(0xffd4bc, 0.68));
  const dressMat = trackMat(makeMat(dressHex, 0.86));
  const hairMat = trackMat(makeMat(hairHex, 0.56));
  const creamMat = trackMat(makeMat(0xfff7f2, 0.82));
  const shoeMat = trackMat(makeMat(0x4b2f44, 0.42, 0.08));
  const eyeDarkMat = trackMat(makeMat(0x361c46, 0.2, 0.05));
  const whiteGlossMat = trackMat(makeMat(0xffffff, 0.12));
  const blushMat = trackMat(makeMat(0xff9bb5, 0.85));
  const mouthMat = trackMat(makeMat(0xc43866, 0.55));
  const goldMat = trackMat(makeMat(0xf5cf72, 0.3, 0.65));

  // Soft contact shadow disc grounded just above floor to prevent z-fighting
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.4, 1.4));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.015;
  group.add(shadowDisc);

  // Primary silhouette: flared LatheGeometry bell dress with rolled hem
  const skirtPoints = [
    new THREE.Vector2(0.0, 0.56),
    new THREE.Vector2(0.45, 0.56),
    new THREE.Vector2(0.47, 0.62),
    new THREE.Vector2(0.39, 0.86),
    new THREE.Vector2(0.24, 1.12),
    new THREE.Vector2(0.19, 1.3),
    new THREE.Vector2(0.0, 1.32),
  ];
  addMesh(body, new THREE.LatheGeometry(skirtPoints, 28), dressMat);

  // Soft cream hem ruffle band & Peter Pan collar
  addMesh(body, new THREE.TorusGeometry(0.44, 0.032, 10, 28), creamMat, 0, 0.58, 0).rotation.x =
    Math.PI / 2;
  addMesh(body, new THREE.TorusGeometry(0.19, 0.035, 10, 24), creamMat, 0, 1.29, 0).rotation.x =
    Math.PI / 2;

  // Waist ribbon + tiny gold charm
  addMesh(body, new THREE.TorusGeometry(0.25, 0.028, 10, 24), creamMat, 0, 1.07, 0).rotation.x =
    Math.PI / 2;
  addMesh(body, new THREE.SphereGeometry(0.036, 12, 10), goldMat, 0, 1.06, 0.27);

  // Neck connector
  addMesh(body, new THREE.CylinderGeometry(0.09, 0.1, 0.14, 14), skinMat, 0, 1.36, 0);

  // Limbs factory with bottom-center pivots at shoulders / hips
  const makeLeg = (x: number): THREE.Group => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.64, 0);
    body.add(hip);
    // Leg cylinder
    addMesh(hip, new THREE.CylinderGeometry(0.072, 0.06, 0.48, 14), skinMat, 0, -0.24, 0);
    // Cute sock cuff
    addMesh(hip, new THREE.CylinderGeometry(0.068, 0.066, 0.12, 14), creamMat, 0, -0.49, 0);
    // Rounded Mary-Jane shoe resting flush at y = 0 when leg rotation is 0
    const shoe = addMesh(
      hip,
      new THREE.SphereGeometry(0.09, 16, 12),
      shoeMat,
      0,
      -0.57,
      0.035,
    );
    shoe.scale.set(0.95, 0.78, 1.32);
    // Shoe strap
    const strap = addMesh(hip, new THREE.BoxGeometry(0.14, 0.025, 0.06), shoeMat, 0, -0.52, 0.03);
    strap.castShadow = false;
    return hip;
  };

  const makeArm = (x: number, side: number): THREE.Group => {
    const shoulder = new THREE.Group();
    shoulder.position.set(x, 1.24, 0);
    body.add(shoulder);
    // Puffy dress sleeve cap
    addMesh(shoulder, new THREE.SphereGeometry(0.105, 16, 12), dressMat, side * 0.02, -0.02, 0);
    // Forearm
    addMesh(
      shoulder,
      new THREE.CylinderGeometry(0.062, 0.056, 0.42, 14),
      skinMat,
      0,
      -0.24,
      0,
    );
    // Little rounded hand
    addMesh(shoulder, new THREE.SphereGeometry(0.078, 14, 12), skinMat, 0, -0.46, 0);
    return shoulder;
  };

  const legL = makeLeg(-0.15);
  const legR = makeLeg(0.15);
  const armL = makeArm(-0.26, -1);
  const armR = makeArm(0.26, 1);

  // Head assembly
  const head = new THREE.Group();
  head.position.set(0, 1.76, 0);
  body.add(head);

  // Face sphere slightly wider for cute chibi ratio
  const face = addMesh(head, new THREE.SphereGeometry(0.46, 28, 22), skinMat, 0, 0, 0);
  face.scale.set(1.03, 0.98, 0.98);

  // Tiny ears
  [-0.45, 0.45].forEach((x) => {
    addMesh(head, new THREE.SphereGeometry(0.075, 12, 10), skinMat, x, -0.04, -0.02);
  });

  // Back hair dome
  const backHair = addMesh(
    head,
    new THREE.SphereGeometry(0.495, 28, 22),
    hairMat,
    0,
    0.07,
    -0.08,
  );
  backHair.scale.set(1.03, 1.0, 1.0);

  // Sculpted front bangs (layered soft swoops)
  const bangs = [
    { x: -0.27, y: 0.31, z: 0.27, sx: 1.05, sy: 0.65, rz: 0.24 },
    { x: -0.08, y: 0.36, z: 0.31, sx: 0.95, sy: 0.6, rz: 0.08 },
    { x: 0.11, y: 0.35, z: 0.31, sx: 0.95, sy: 0.6, rz: -0.08 },
    { x: 0.28, y: 0.3, z: 0.26, sx: 1.05, sy: 0.65, rz: -0.25 },
  ];
  bangs.forEach((b) => {
    const tuft = addMesh(head, new THREE.SphereGeometry(0.165, 16, 12), hairMat, b.x, b.y, b.z);
    tuft.scale.set(b.sx, b.sy, 0.72);
    tuft.rotation.z = b.rz;
  });

  // Flowing side hair locks framing the face
  [-0.44, 0.44].forEach((x) => {
    const lock = addMesh(head, new THREE.SphereGeometry(0.18, 16, 14), hairMat, x, -0.18, -0.04);
    lock.scale.set(0.88, 1.95, 1.05);
  });
  // Soft rounded back hair tail volume
  const tail = addMesh(head, new THREE.SphereGeometry(0.32, 18, 14), hairMat, 0, -0.22, -0.34);
  tail.scale.set(1.18, 1.25, 0.72);

  // Matching cute bow on top right of head
  const bow = new THREE.Group();
  bow.position.set(0.3, 0.44, 0.16);
  bow.rotation.set(-0.15, 0.35, -0.38);
  head.add(bow);
  const bowL = addMesh(bow, new THREE.SphereGeometry(0.085, 12, 10), dressMat, -0.075, 0, 0);
  bowL.scale.set(1.15, 0.72, 0.55);
  const bowR = addMesh(bow, new THREE.SphereGeometry(0.085, 12, 10), dressMat, 0.075, 0, 0);
  bowR.scale.set(1.15, 0.72, 0.55);
  addMesh(bow, new THREE.SphereGeometry(0.042, 10, 8), goldMat, 0, 0, 0.025);

  // Expressive glossy eyes with dual catchlights
  const eyes: THREE.Group[] = [-0.165, 0.165].map((x) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(x, -0.02, 0.42);
    head.add(eyeGroup);

    const sclera = addMesh(eyeGroup, new THREE.SphereGeometry(0.095, 18, 14), whiteGlossMat);
    sclera.scale.set(0.95, 1.05, 0.42);
    sclera.castShadow = false;

    const iris = addMesh(eyeGroup, new THREE.SphereGeometry(0.068, 16, 12), eyeDarkMat, 0, -0.005, 0.032);
    iris.scale.set(0.95, 1.05, 0.38);
    iris.castShadow = false;

    // Large upper catchlight + tiny lower sparkle
    const spark1 = addMesh(eyeGroup, new THREE.SphereGeometry(0.022, 10, 8), whiteGlossMat, 0.024, 0.028, 0.056);
    spark1.castShadow = false;
    const spark2 = addMesh(eyeGroup, new THREE.SphereGeometry(0.011, 8, 8), whiteGlossMat, -0.022, -0.025, 0.056);
    spark2.castShadow = false;

    return eyeGroup;
  });

  // Soft rosy cheeks
  [-0.28, 0.28].forEach((x) => {
    const cheek = addMesh(head, new THREE.SphereGeometry(0.062, 14, 10), blushMat, x, -0.15, 0.355);
    cheek.scale.set(1.2, 0.68, 0.25);
    cheek.castShadow = false;
  });

  // Animated mouth
  const mouth = addMesh(head, new THREE.SphereGeometry(0.056, 14, 10), mouthMat, 0, -0.21, 0.415);
  mouth.scale.set(1, 0.42, 0.35);
  mouth.castShadow = false;

  group.scale.setScalar(scale);

  return {
    group,
    body,
    head,
    eyes,
    mouth,
    legL,
    legR,
    armL,
    armR,
    dressMat,
    hairMat,
    shadowDisc,
    anim: 'idle',
    target: null,
    talk: false,
    isMain,
    disposables: { geometries, materials },
  };
}

// Pre-allocated math helpers so the animation loop never allocates
const _diff = new THREE.Vector3();

export function poseDoll(
  d: DollRig,
  t: number,
  dt: number,
  isTalkingWindow: boolean,
): void {
  let a: AnimId = d.anim;

  if (d.target) {
    _diff.subVectors(d.target, d.group.position);
    _diff.y = 0;
    const dist = _diff.length();
    if (dist < 0.05) {
      d.target = null;
    } else {
      a = 'walk';
      _diff.normalize();
      d.group.position.addScaledVector(_diff, Math.min(dist, 1.55 * dt));
      const targetYaw = Math.atan2(_diff.x, _diff.z);
      d.group.rotation.y = THREE.MathUtils.damp(
        d.group.rotation.y,
        targetYaw,
        10,
        dt,
      );
    }
  } else if (d.isMain) {
    d.group.rotation.y = THREE.MathUtils.damp(d.group.rotation.y, 0, 6, dt);
  }

  const s = Math.sin(t * 7);
  const b = d.body;

  // Target transforms (damped smoothly for silky motion)
  let bodyY = Math.sin(t * 2.2) * 0.015;
  let bodyX = 0;
  let bodyRotY = 0;
  let headRotX = 0;
  let headRotY = Math.sin(t * 0.85) * 0.14;
  let headRotZ = 0;
  let legLX = 0;
  let legRX = 0;
  let armLX = 0;
  let armLZ = -0.22;
  let armRX = 0;
  let armRZ = 0.22;

  if (a === 'walk') {
    bodyY = Math.abs(s) * 0.045;
    legLX = s * 0.58;
    legRX = -s * 0.58;
    armLX = -s * 0.48;
    armRX = s * 0.48;
  } else if (a === 'wave') {
    bodyY = Math.sin(t * 3.5) * 0.02;
    armRZ = 2.48 + s * 0.36;
    headRotZ = -0.06;
  } else if (a === 'dance') {
    bodyY = Math.abs(s) * 0.16;
    bodyRotY = Math.sin(t * 3.2) * 0.58;
    armLZ = -2.15 - s * 0.42;
    armRZ = 2.15 - s * 0.42;
    legLX = s * 0.18;
    legRX = -s * 0.18;
  } else if (a === 'happy') {
    bodyY = Math.abs(s) * 0.24;
    armLZ = -2.38;
    armRZ = 2.38;
    headRotX = -0.08;
  } else if (a === 'sit') {
    bodyY = -0.34;
    legLX = -1.45;
    legRX = -1.45;
    armLX = -0.45;
    armRX = -0.45;
    armLZ = -0.18;
    armRZ = 0.18;
  } else if (a === 'think') {
    armRX = -2.0;
    armRZ = -0.46;
    headRotZ = 0.18;
    headRotX = -0.05;
  } else if (a === 'cry') {
    headRotX = 0.34;
    armLX = -1.95;
    armLZ = 0.42;
    armRX = -1.95;
    armRZ = -0.42;
    bodyX = Math.sin(t * 22) * 0.016;
  } else if (a === 'sleep') {
    headRotX = 0.26;
    headRotZ = 0.38;
    bodyY = Math.sin(t * 1.8) * 0.025;
  }

  const k = 12;
  b.position.x = THREE.MathUtils.damp(b.position.x, bodyX, 20, dt);
  b.position.y = THREE.MathUtils.damp(b.position.y, bodyY, k, dt);
  b.rotation.y = THREE.MathUtils.damp(b.rotation.y, bodyRotY, k, dt);
  d.head.rotation.x = THREE.MathUtils.damp(d.head.rotation.x, headRotX, k, dt);
  d.head.rotation.y = THREE.MathUtils.damp(d.head.rotation.y, headRotY, k, dt);
  d.head.rotation.z = THREE.MathUtils.damp(d.head.rotation.z, headRotZ, k, dt);
  d.legL.rotation.x = THREE.MathUtils.damp(d.legL.rotation.x, legLX, 15, dt);
  d.legR.rotation.x = THREE.MathUtils.damp(d.legR.rotation.x, legRX, 15, dt);
  d.armL.rotation.x = THREE.MathUtils.damp(d.armL.rotation.x, armLX, 15, dt);
  d.armL.rotation.z = THREE.MathUtils.damp(d.armL.rotation.z, armLZ, 15, dt);
  d.armR.rotation.x = THREE.MathUtils.damp(d.armR.rotation.x, armRX, 15, dt);
  d.armR.rotation.z = THREE.MathUtils.damp(d.armR.rotation.z, armRZ, 15, dt);

  // Subtle shadow scaling when hopping
  const shadowScale = THREE.MathUtils.clamp(1 - Math.max(0, bodyY) * 0.7, 0.72, 1.05);
  d.shadowDisc.scale.setScalar(shadowScale);

  // Blinking + shut eyes for sleep/cry
  const shut = a === 'sleep' || a === 'cry' || t % 3.6 < 0.12;
  const targetEyeY = shut ? 0.12 : 1.0;
  for (let i = 0; i < d.eyes.length; i++) {
    d.eyes[i].scale.y = THREE.MathUtils.damp(d.eyes[i].scale.y, targetEyeY, 24, dt);
  }

  // Animated mouth for speech & expressions
  const talking = d.isMain && (d.talk || isTalkingWindow) && a !== 'sleep';
  const targetMouthX = a === 'happy' ? 1.55 : a === 'cry' ? 0.85 : 1.0;
  const targetMouthY = talking ? 0.42 + Math.abs(Math.sin(t * 13)) * 0.88 : a === 'happy' ? 0.65 : 0.36;
  d.mouth.scale.set(
    THREE.MathUtils.damp(d.mouth.scale.x, targetMouthX, 18, dt),
    THREE.MathUtils.damp(d.mouth.scale.y, targetMouthY, 24, dt),
    0.35,
  );
}

export function disposeDoll(d: DollRig): void {
  d.disposables.geometries.forEach((g) => g.dispose());
  d.disposables.materials.forEach((m) => m.dispose());
}
