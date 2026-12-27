import * as THREE from 'three';

export interface TheaterStageRig {
  group: THREE.Group;
  curtainL: THREE.Group;
  curtainR: THREE.Group;
  setCurtainTarget: (closedAmount: number) => void;
  update: (dt: number, t: number) => void;
  setStageVisible: (visible: boolean) => void;
  dispose: () => void;
}

export function createTheaterStage(): TheaterStageRig {
  const group = new THREE.Group();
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

  // Materials with strong roughness & metalness contrast
  const velvetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8b284d,
      roughness: 0.94,
      metalness: 0.02,
      emissive: 0x260715,
      emissiveIntensity: 0.25,
    }),
  );
  const velvetDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b1c3b,
      roughness: 0.96,
      metalness: 0.02,
    }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2b85f,
      roughness: 0.3,
      metalness: 0.72,
    }),
  );
  const stageTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4c2d34,
      roughness: 0.58,
      metalness: 0.08,
    }),
  );
  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc99c4e,
      roughness: 0.34,
      metalness: 0.78,
    }),
  );
  const bulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff0c4,
      roughness: 0.2,
      emissive: 0xffd27a,
      emissiveIntensity: 1.1,
    }),
  );

  // Build pleated velvet curtain wing
  const makeCurtainWing = (side: -1 | 1): THREE.Group => {
    const wing = new THREE.Group();
    const pleatCount = 6;
    const pleatWidth = 0.55;
    for (let i = 0; i < pleatCount; i++) {
      const geo = trackGeo(new THREE.CylinderGeometry(0.24, 0.31, 5.8, 12));
      const mesh = new THREE.Mesh(geo, i % 2 === 0 ? velvetMat : velvetDarkMat);
      mesh.position.set(
        side * (i * (pleatWidth * 0.68)),
        2.9,
        Math.sin(i * 1.1) * 0.08,
      );
      mesh.scale.set(1, 1, 0.58);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      wing.add(mesh);
    }

    // Gold tie-back tassel band on outer wing edge
    const bandGeo = trackGeo(new THREE.TorusGeometry(0.68, 0.045, 10, 20, Math.PI));
    const band = new THREE.Mesh(bandGeo, goldMat);
    band.rotation.x = Math.PI / 2;
    band.position.set(side * 1.1, 1.5, 0.08);
    band.scale.set(1.3, 0.35, 1);
    wing.add(band);

    // Subtle backing panel so no gap peeks through when drawn closed
    const backing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, 5.8, 0.08)),
      velvetDarkMat,
    );
    backing.position.set(side * 1.05, 2.9, -0.14);
    wing.add(backing);

    return wing;
  };

  // Left & Right curtains placed at front stage proscenium edge
  const prosceniumZ = 2.65;
  const curtainL = makeCurtainWing(-1);
  curtainL.position.set(-4.35, 0, prosceniumZ);
  group.add(curtainL);

  const curtainR = makeCurtainWing(1);
  curtainR.position.set(4.35, 0, prosceniumZ);
  group.add(curtainR);

  // Overhead draped velvet valance + gold fringe bar
  const valanceGroup = new THREE.Group();
  valanceGroup.position.set(0, 4.75, prosceniumZ + 0.14);
  group.add(valanceGroup);

  const topBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(10.6, 0.38, 0.42)),
    stageTrimMat,
  );
  topBeam.position.set(0, 0.48, -0.05);
  valanceGroup.add(topBeam);

  for (let i = -4; i <= 4; i++) {
    const swag = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.76, 16, 12)),
      i % 2 === 0 ? velvetMat : velvetDarkMat,
    );
    swag.scale.set(1.02, 0.56, 0.4);
    swag.position.set(i * 1.05, 0.16 + Math.abs(i % 2) * 0.06, 0);
    swag.castShadow = false;
    valanceGroup.add(swag);

    // Tiny gold tassel bead along bottom curve
    const bead = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.055, 8, 8)),
      goldMat,
    );
    bead.position.set(i * 1.05, -0.25 + Math.abs(i % 2) * 0.04, 0.18);
    valanceGroup.add(bead);
  }

  // Front beveled theater stage lip & warm brass footlights
  const apronGroup = new THREE.Group();
  apronGroup.position.set(0, -0.04, 2.75);
  group.add(apronGroup);

  const apronBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.4, 0.24, 0.65)),
    stageTrimMat,
  );
  apronBeam.position.set(0, -0.1, 0);
  apronBeam.receiveShadow = true;
  apronGroup.add(apronBeam);

  const goldLip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(11.44, 0.04, 0.06)),
    goldMat,
  );
  goldLip.position.set(0, 0.02, 0.32);
  apronGroup.add(goldLip);

  // Brass hooded footlight shells spaced symmetrically along stage edge
  const bulbMeshes: THREE.Mesh[] = [];
  [-3.1, -1.55, 0, 1.55, 3.1].forEach((fx) => {
    const hood = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.12, 12, 1, false, 0, Math.PI)),
      brassMat,
    );
    hood.rotation.z = Math.PI / 2;
    hood.rotation.x = 0.2;
    hood.position.set(fx, 0.06, 0.12);
    apronGroup.add(hood);

    const bulb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.055, 10, 8)),
      bulbMat,
    );
    bulb.position.set(fx, 0.065, 0.06);
    apronGroup.add(bulb);
    bulbMeshes.push(bulb);
  });

  // Left & Right proscenium framing pillars (subtle dark mahogany side wings)
  [-5.1, 5.1].forEach((px) => {
    const pillar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.45, 5.8, 0.45)),
      stageTrimMat,
    );
    pillar.position.set(px, 2.7, prosceniumZ + 0.05);
    group.add(pillar);

    const goldRing = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.54, 0.12, 0.54)),
      goldMat,
    );
    goldRing.position.set(px, 0.22, prosceniumZ + 0.05);
    group.add(goldRing);
  });

  // Curtain animation state: 0 = open wide framing wings, 1 = closed center
  let targetClosed = 0;
  let currentClosed = 0.65; // Starts partially drawn and sweeps gracefully open!

  const openX = 4.65;
  const closedX = 1.08;

  const update = (dt: number, t: number) => {
    currentClosed = THREE.MathUtils.damp(currentClosed, targetClosed, 5.2, dt);
    const xPos = THREE.MathUtils.lerp(openX, closedX, currentClosed);
    // Subtle fabric sway when idle
    const sway = Math.sin(t * 1.1) * 0.025;
    curtainL.position.x = -xPos + sway;
    curtainR.position.x = xPos - sway;

    // Gentle warm twinkle on footlights
    bulbMat.emissiveIntensity = 0.95 + Math.sin(t * 2.4) * 0.14;
  };

  return {
    group,
    curtainL,
    curtainR,
    setCurtainTarget: (closedAmount: number) => {
      targetClosed = THREE.MathUtils.clamp(closedAmount, 0, 1);
    },
    update,
    setStageVisible: (visible: boolean) => {
      group.visible = visible;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
