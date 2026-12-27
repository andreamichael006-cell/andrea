import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { AnimId, CameraPreset, PlaceId } from '../types';
import { PLACES } from '../story/storyData';
import { createDoll, disposeDoll, poseDoll, type DollRig } from '../three/dollBuilder';
import { buildPlace, type BuiltPlace } from '../three/placeBuilder';
import { createContactShadowTexture } from '../three/textures';
import { createTheaterStage, type TheaterStageRig } from '../three/theaterStage';

export interface DiaryStageHandle {
  showScene: (place: PlaceId, anim: AnimId, withFriends: boolean) => void;
  setPlace: (place: PlaceId) => void;
  setMove: (anim: AnimId) => void;
  setColors: (dressHex: number, hairHex: number) => void;
  setPaused: (paused: boolean) => void;
  setTalking: (talking: boolean) => void;
  setCameraPreset: (preset: CameraPreset) => void;
  setCurtainsClosed: (closed: boolean) => void;
  resetOrbit: () => void;
}

interface DiaryStageProps {
  initialPlace: PlaceId;
  initialDressHex: number;
  initialHairHex: number;
  dockExpanded: boolean;
  onTapDoll: () => void;
  onSceneTick?: (elapsedRemaining: number) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const CAMERA_PRESETS: Record<
  CameraPreset,
  { orbit: number; elev: number; distMult: number; lookYOffset: number }
> = {
  stage: { orbit: 0.0, elev: 2.38, distMult: 1.0, lookYOffset: 0 },
  closeup: { orbit: 0.14, elev: 1.98, distMult: 0.68, lookYOffset: 0.35 },
  left: { orbit: -0.58, elev: 2.48, distMult: 1.02, lookYOffset: 0.05 },
  right: { orbit: 0.58, elev: 2.48, distMult: 1.02, lookYOffset: 0.05 },
};

export const DiaryStage = forwardRef<DiaryStageHandle, DiaryStageProps>(
  function DiaryStage(
    {
      initialPlace,
      initialDressHex,
      initialHairHex,
      dockExpanded,
      onTapDoll,
      onSceneTick,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement>(null);
    const [contextLost, setContextLost] = useState(false);

    const onTapDollRef = useRef(onTapDoll);
    onTapDollRef.current = onTapDoll;
    const onSceneTickRef = useRef(onSceneTick);
    onSceneTickRef.current = onSceneTick;
    const dockExpandedRef = useRef(dockExpanded);
    dockExpandedRef.current = dockExpanded;

    const apiRef = useRef<{
      applyPlace: (place: PlaceId, withCurtainBeat: boolean) => void;
      setFriends: (show: boolean) => void;
      setCurtains: (closed: boolean) => void;
      me: DollRig;
      theater: TheaterStageRig;
      paused: boolean;
      talking: boolean;
      targetOrbit: number;
      targetElev: number;
      targetDistMult: number;
      targetLookYOffset: number;
      talkLeft: number;
      userDragged: boolean;
      curtainRevealTimer: number;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      showScene(place, anim, withFriends) {
        const api = apiRef.current;
        if (!api) return;
        api.applyPlace(place, true);
        api.setFriends(withFriends);
        api.me.group.position.set(-2.35, 0, 0.1);
        api.me.target = new THREE.Vector3(0, 0, 0.1);
        api.me.anim = anim;
        api.talkLeft = 2.9;
        // Subtle establishing angle sweep on each new scene
        if (!api.userDragged) {
          api.targetOrbit = place === 'college' || place === 'office' ? 0.22 : place === 'cafe' ? -0.18 : 0.08;
        }
      },
      setPlace(place) {
        const api = apiRef.current;
        if (!api) return;
        api.applyPlace(place, true);
        api.setFriends(false);
      },
      setMove(anim) {
        const api = apiRef.current;
        if (!api) return;
        api.me.anim = anim;
        api.me.target =
          anim === 'walk'
            ? new THREE.Vector3(api.me.group.position.x > 0 ? -1.45 : 1.45, 0, 0.1)
            : null;
        api.talkLeft = anim === 'sleep' ? 0 : 1.6;
      },
      setColors(dressHex, hairHex) {
        const api = apiRef.current;
        if (!api) return;
        api.me.dressMat.color.setHex(dressHex);
        api.me.hairMat.color.setHex(hairHex);
      },
      setPaused(paused) {
        if (apiRef.current) {
          apiRef.current.paused = paused;
        }
      },
      setTalking(talking) {
        if (apiRef.current) {
          apiRef.current.talking = talking;
        }
      },
      setCameraPreset(preset) {
        const api = apiRef.current;
        if (!api) return;
        const cfg = CAMERA_PRESETS[preset];
        api.targetOrbit = cfg.orbit;
        api.targetElev = cfg.elev;
        api.targetDistMult = cfg.distMult;
        api.targetLookYOffset = cfg.lookYOffset;
        api.userDragged = preset !== 'stage';
      },
      setCurtainsClosed(closed) {
        apiRef.current?.setCurtains(closed);
      },
      resetOrbit() {
        const api = apiRef.current;
        if (!api) return;
        api.targetOrbit = 0;
        api.targetElev = CAMERA_PRESETS.stage.elev;
        api.targetDistMult = 1.0;
        api.targetLookYOffset = 0;
        api.userDragged = false;
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareGl();
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 90);

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        });
      } catch {
        setContextLost(true);
        return;
      }

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
      );
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.setAttribute('role', 'img');
      renderer.domElement.setAttribute(
        'aria-label',
        'Interactive 3D theater stage showing your animated diary doll',
      );
      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener(
        'webglcontextrestored',
        handleContextRestored,
      );

      // Studio environment reflections (PMREM + RoomEnvironment)
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.42;
      pmrem.dispose();
      roomEnv.dispose();

      // Balanced warm/cool theater lighting rig
      const hemi = new THREE.HemisphereLight(0xfff6ff, 0x8a72a6, 0.85);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff0dd, 1.05);
      keyLight.position.set(4.2, 6.8, 5.6);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 0.5;
        keyLight.shadow.camera.far = 24;
        keyLight.shadow.camera.left = -6.5;
        keyLight.shadow.camera.right = 6.5;
        keyLight.shadow.camera.top = 6.5;
        keyLight.shadow.camera.bottom = -6.5;
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = 0.02;
      }
      scene.add(keyLight);

      // Overhead theatrical SpotLight bathing the hero doll center-stage
      const spotLight = new THREE.SpotLight(0xffeacc, 12, 16, Math.PI / 4.2, 0.65, 1.2);
      spotLight.position.set(0, 5.6, 2.2);
      spotLight.target.position.set(0, 0.9, 0);
      scene.add(spotLight);
      scene.add(spotLight.target);

      // Cool rim backlight separating doll & furniture from walls
      const rimLight = new THREE.DirectionalLight(0xd9d2ff, 0.55);
      rimLight.position.set(-4.5, 4.0, -4.5);
      scene.add(rimLight);

      // Theatrical proscenium frame + velvet curtains + footlights
      const theater = createTheaterStage();
      scene.add(theater.group);

      const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
      const shadowTex = createContactShadowTexture();

      // Main hero doll standing on stage
      const me = createDoll(initialDressHex, initialHairHex, shadowTex, 1, true);
      me.group.position.set(0, 0, 0.1);
      me.anim = 'wave';
      scene.add(me.group);

      let friends: DollRig[] = [];
      let currentPlace: BuiltPlace | null = null;
      let currentPlaceId: PlaceId | null = null;

      const api = {
        applyPlace: (placeId: PlaceId, withCurtainBeat = false) => {
          if (currentPlaceId === placeId && currentPlace) return;
          if (currentPlace) {
            scene.remove(currentPlace.group);
            currentPlace.dispose();
          }
          currentPlaceId = placeId;
          const meta = PLACES[placeId];
          scene.background = new THREE.Color(meta.sky);
          scene.fog = new THREE.Fog(meta.fogColor, meta.fogNear, meta.fogFar);

          currentPlace = buildPlace(placeId, maxAnisotropy);
          scene.add(currentPlace.group);

          hemi.color.setHex(currentPlace.hemisphereSky);
          hemi.groundColor.setHex(currentPlace.hemisphereGround);
          hemi.intensity = currentPlace.hemisphereIntensity;
          keyLight.color.setHex(currentPlace.sunColor);
          keyLight.intensity = currentPlace.sunIntensity;
          spotLight.color.setHex(currentPlace.spotColor);
          spotLight.intensity = currentPlace.spotIntensity;

          // Keep theater stage apron & curtains for every set as a live play frame
          theater.setStageVisible(true);
          if (withCurtainBeat) {
            // Briefly draw curtains partially closed then sweep wide open!
            theater.setCurtainTarget(0.58);
            api.curtainRevealTimer = 0.28;
          }
        },
        setFriends: (show: boolean) => {
          friends.forEach((f) => {
            scene.remove(f.group);
            disposeDoll(f);
          });
          friends = [];
          if (show) {
            const f1 = createDoll(0x67c9b4, 0x262238, shadowTex, 0.9, false);
            const f2 = createDoll(0xffbd59, 0x7a4a20, shadowTex, 0.9, false);
            // Friends walk onto stage from opposite curtain wings!
            f1.group.position.set(-3.4, 0, -0.35);
            f1.target = new THREE.Vector3(-1.3, 0, -0.35);
            f1.group.rotation.y = 0.45;
            f1.anim = 'wave';

            f2.group.position.set(3.4, 0, -0.35);
            f2.target = new THREE.Vector3(1.3, 0, -0.35);
            f2.group.rotation.y = -0.45;
            f2.anim = 'happy';

            scene.add(f1.group);
            scene.add(f2.group);
            friends = [f1, f2];
          }
        },
        setCurtains: (closed: boolean) => {
          api.curtainRevealTimer = 0;
          theater.setCurtainTarget(closed ? 1 : 0);
        },
        me,
        theater,
        paused: false,
        talking: false,
        targetOrbit: 0,
        targetElev: CAMERA_PRESETS.stage.elev,
        targetDistMult: 1.0,
        targetLookYOffset: 0,
        talkLeft: 2.2,
        userDragged: false,
        curtainRevealTimer: 0,
      };
      apiRef.current = api;

      api.applyPlace(initialPlace, false);
      // Opening curtain sweep reveal on load!
      theater.setCurtainTarget(0);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Pointer drag orbit + tap doll reaction
      let dragging = false;
      let downX = 0;
      let lastX = 0;

      const onPointerDown = (e: PointerEvent) => {
        dragging = true;
        downX = e.clientX;
        lastX = e.clientX;
      };
      const onPointerMove = (e: PointerEvent) => {
        if (!dragging) return;
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        api.userDragged = true;
        api.targetOrbit = THREE.MathUtils.clamp(
          api.targetOrbit - dx * 0.0055,
          -0.95,
          0.95,
        );
      };
      const onPointerUp = (e: PointerEvent) => {
        if (!dragging) return;
        dragging = false;
        if (Math.abs(e.clientX - downX) < 8) {
          onTapDollRef.current();
        }
      };

      container.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      // Resize observer for crisp responsiveness
      let width = Math.max(1, container.clientWidth);
      let height = Math.max(1, container.clientHeight);
      const syncSize = () => {
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        if (w !== width || h !== height) {
          width = w;
          height = h;
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        }
      };
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      const resizeObserver = new ResizeObserver(syncSize);
      resizeObserver.observe(container);

      // Animation loop with software-WebGL afterDraw pacing
      let disposed = false;
      let frameId = 0;
      let lastTime = performance.now();
      let animTime = 0;
      let currentOrbit = 0.08;
      let currentElev = CAMERA_PRESETS.stage.elev;
      let currentDistMult = 1.0;
      let currentLookY = 0.9;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        if (!sync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const poll = () => {
          if (disposed) {
            gl.deleteSync(sync);
            return;
          }
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const tick = (now: number) => {
        if (disposed) return;
        const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
        lastTime = now;

        syncSize();

        // Living cinema parallax drift when user isn't manually overriding camera
        const gentleDrift = api.userDragged ? 0 : Math.sin(animTime * 0.36) * 0.095;
        currentOrbit = THREE.MathUtils.damp(
          currentOrbit,
          api.targetOrbit + gentleDrift,
          5.5,
          dt,
        );
        currentElev = THREE.MathUtils.damp(
          currentElev,
          api.targetElev + (dockExpandedRef.current ? 0.14 : 0),
          6.0,
          dt,
        );
        currentDistMult = THREE.MathUtils.damp(
          currentDistMult,
          api.targetDistMult * (dockExpandedRef.current ? 1.15 : 1.0),
          6.0,
          dt,
        );
        const baseLookY = dockExpandedRef.current ? 0.65 : 1.25;
        currentLookY = THREE.MathUtils.damp(
          currentLookY,
          baseLookY + api.targetLookYOffset,
          6.5,
          dt,
        );

        const baseDist = Math.max(6.8, 5.2 / Math.max(camera.aspect, 0.56));
        const camDist = baseDist * currentDistMult;
        camera.position.set(
          Math.sin(currentOrbit) * camDist,
          currentElev,
          Math.cos(currentOrbit) * camDist,
        );
        camera.lookAt(0, currentLookY, 0);

        if (!api.paused) {
          animTime += dt;
          if (api.curtainRevealTimer > 0) {
            api.curtainRevealTimer -= dt;
            if (api.curtainRevealTimer <= 0) {
              theater.setCurtainTarget(0);
            }
          }
          if (api.talkLeft > 0) api.talkLeft = Math.max(0, api.talkLeft - dt);
          poseDoll(me, animTime, dt, api.talking || api.talkLeft > 0);
          for (let i = 0; i < friends.length; i++) {
            poseDoll(friends[i], animTime + i * 0.7, dt, false);
          }
          currentPlace?.update(animTime);
          theater.update(dt, animTime);
          onSceneTickRef.current?.(dt);
        } else {
          // Keep curtain transitions responsive even when paused
          theater.update(dt, animTime);
        }

        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(() => tick(performance.now()));
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      if (isSoftwareGl) {
        frameId = window.setTimeout(() => tick(performance.now()), 20);
      } else {
        frameId = requestAnimationFrame(tick);
      }

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        resizeObserver.disconnect();
        container.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener(
          'webglcontextlost',
          handleContextLost,
        );
        renderer.domElement.removeEventListener(
          'webglcontextrestored',
          handleContextRestored,
        );
        if (currentPlace) {
          scene.remove(currentPlace.group);
          currentPlace.dispose();
        }
        theater.dispose();
        friends.forEach((f) => {
          scene.remove(f.group);
          disposeDoll(f);
        });
        disposeDoll(me);
        shadowTex.dispose();
        envRT.texture.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
        apiRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
      <div
        ref={mountRef}
        className="absolute inset-0 cursor-grab active:cursor-grabbing touch-none select-none"
      >
        {contextLost && (
          <div className="flex h-full w-full items-center justify-center bg-[#f6f2fb] p-6 text-center text-[#2f2144] dark:bg-[#171126] dark:text-[#f3ecff]">
            <div className="max-w-sm rounded-2xl border border-[#e2d6f0] bg-white p-6 shadow-sm dark:border-[#392d55] dark:bg-[#231b38]">
              <p className="font-display text-lg font-semibold">
                3D stage paused
              </p>
              <p className="mt-2 text-sm text-[#6d5b86] dark:text-[#b2a2cc]">
                Graphics context wasn’t available. Reload the page to bring your
                doll back on stage.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  },
);
