"use client";

// Small low-poly cat, batting a yarn ball on a string, meant to sit in the hero's
// top-right corner (see LandingPageClient). Every hue is pulled from the site's
// own palette (void-navy body, laser-cyan glow, pulse-purple yarn) so it reads as
// part of the brand rather than a random asset.

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useMediaQuery } from "@/lib/hooks/utils";

interface YarnCatProps {
  size?: number;
}

export function YarnCat({ size = 142 }: YarnCatProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const boostRef = useRef(0);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const disposables: Array<{ dispose?: () => void }> = [];
    const W = mount.clientWidth;
    const H = mount.clientHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, W / Math.max(H, 1), 0.1, 30);
    camera.position.set(0.35, 1.3, 5.3);
    camera.lookAt(0.05, 0.55, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H);
    mount.appendChild(renderer.domElement);

    const key = new THREE.DirectionalLight(0xf0f4ff, 1.15);
    key.position.set(2, 3.5, 4);
    const rim = new THREE.DirectionalLight(0x00d4ff, 0.55);
    rim.position.set(-3, 1.2, -2);
    const amb = new THREE.AmbientLight(0x2a2e44, 1.1);
    scene.add(key, rim, amb);

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x151726, flatShading: true, roughness: 0.75, metalness: 0.08 });
    const liteMat = new THREE.MeshStandardMaterial({ color: 0xe9edfb, flatShading: true, roughness: 0.65 });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x00d4ff, emissive: 0x00a8cc, emissiveIntensity: 0.55, flatShading: true, roughness: 0.4 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x9ff3ff, emissive: 0x00d4ff, emissiveIntensity: 1, roughness: 0.3 });
    const yarnMat = new THREE.MeshStandardMaterial({ color: 0x8b3fe0, emissive: 0x4c1c82, emissiveIntensity: 0.45, flatShading: true, roughness: 0.55 });
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0xb07cf0, flatShading: true, roughness: 0.6 });
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4 });
    disposables.push(bodyMat, liteMat, collarMat, eyeMat, yarnMat, wrapMat, shadowMat);

    const cat = new THREE.Group();

    const bodyGeo = new THREE.IcosahedronGeometry(0.6, 0);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.scale.set(0.92, 1.05, 0.78);
    body.position.set(0, 0.5, 0);
    cat.add(body);
    disposables.push(bodyGeo);

    const headGeo = new THREE.IcosahedronGeometry(0.38, 0);
    const head = new THREE.Mesh(headGeo, bodyMat);
    head.position.set(0, 1.2, 0.14);
    cat.add(head);
    disposables.push(headGeo);

    const muzzleGeo = new THREE.IcosahedronGeometry(0.165, 0);
    const muzzle = new THREE.Mesh(muzzleGeo, liteMat);
    muzzle.position.set(0, 1.1, 0.42);
    cat.add(muzzle);
    disposables.push(muzzleGeo);

    const earGeo = new THREE.ConeGeometry(0.15, 0.26, 4);
    disposables.push(earGeo);
    const earL = new THREE.Mesh(earGeo, bodyMat);
    earL.position.set(-0.21, 1.52, 0.08);
    earL.rotation.z = 0.28;
    earL.rotation.y = -0.2;
    cat.add(earL);
    const earR = new THREE.Mesh(earGeo, bodyMat);
    earR.position.set(0.21, 1.52, 0.08);
    earR.rotation.z = -0.28;
    earR.rotation.y = 0.2;
    cat.add(earR);

    const eyeGeo = new THREE.IcosahedronGeometry(0.042, 0);
    disposables.push(eyeGeo);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.13, 1.22, 0.4);
    cat.add(eyeL);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.13, 1.22, 0.4);
    cat.add(eyeR);

    const collarGeo = new THREE.TorusGeometry(0.21, 0.032, 6, 12);
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.set(0, 0.92, 0.16);
    collar.rotation.x = Math.PI / 2.25;
    cat.add(collar);
    disposables.push(collarGeo);

    const pawGeo = new THREE.IcosahedronGeometry(0.125, 0);
    disposables.push(pawGeo);
    ([[-0.3, 0.02, 0.26], [0.3, 0.02, 0.3]] as const).forEach((p) => {
      const paw = new THREE.Mesh(pawGeo, liteMat);
      paw.position.set(p[0], p[1], p[2]);
      cat.add(paw);
    });

    const tailGeo = new THREE.CylinderGeometry(0.045, 0.085, 0.8, 5);
    const tail = new THREE.Mesh(tailGeo, bodyMat);
    tail.position.set(-0.04, 0.55, -0.52);
    tail.rotation.x = 1.05;
    tail.rotation.z = 0.18;
    cat.add(tail);
    disposables.push(tailGeo);

    // Animated swiping paw — the limb that bats the yarn ball
    const arm = new THREE.Group();
    arm.position.set(0.32, 0.78, 0.2);
    const upperGeo = new THREE.CylinderGeometry(0.07, 0.085, 0.38, 5);
    const upper = new THREE.Mesh(upperGeo, bodyMat);
    upper.position.set(0, -0.17, 0);
    arm.add(upper);
    disposables.push(upperGeo);
    const frontPawGeo = new THREE.IcosahedronGeometry(0.11, 0);
    const frontPaw = new THREE.Mesh(frontPawGeo, liteMat);
    frontPaw.position.set(0, -0.37, 0.02);
    arm.add(frontPaw);
    disposables.push(frontPawGeo);
    cat.add(arm);

    // Soft contact shadow under the cat
    const shadowGeo = new THREE.CircleGeometry(0.52, 24);
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(0, -0.615, 0.08);
    cat.add(shadow);
    disposables.push(shadowGeo);

    cat.scale.setScalar(0.86);
    cat.position.set(-0.15, -0.58, 0);
    scene.add(cat);

    // Yarn ball + string, hanging from a fixed anchor above and to the cat's right —
    // the cat's base rotation below turns it to face this point.
    const anchor = new THREE.Vector3(0.42, 1.72, 0.32);
    const stringMat = new THREE.LineBasicMaterial({ color: 0x4a5578, transparent: true, opacity: 0.85 });
    const stringGeo = new THREE.BufferGeometry().setFromPoints([anchor.clone(), anchor.clone()]);
    const string = new THREE.Line(stringGeo, stringMat);
    const stringPts = stringGeo.attributes.position as THREE.BufferAttribute;
    scene.add(string);
    disposables.push(stringMat, stringGeo);

    const ballGeo = new THREE.IcosahedronGeometry(0.155, 0);
    const ball = new THREE.Mesh(ballGeo, yarnMat);
    ball.position.copy(anchor);
    scene.add(ball);
    disposables.push(ballGeo);

    const wrapGeo = new THREE.TorusGeometry(0.165, 0.013, 5, 10);
    disposables.push(wrapGeo);
    const wrap1 = new THREE.Mesh(wrapGeo, wrapMat);
    wrap1.rotation.set(0.6, 0.3, 0);
    const wrap2 = new THREE.Mesh(wrapGeo, wrapMat);
    wrap2.rotation.set(-0.4, 1.1, 0.35);
    ball.add(wrap1, wrap2);

    const clock = new THREE.Clock();
    const CYCLE = 6.4; // seconds per swing→fall→reset loop
    const FALL_AT = CYCLE - 1.7;
    const GRAVITY = 3.1; // world-units/s² — tuned for a satisfying drop, not real-world accurate
    let lastLocalT = 0;
    let raf: number | null = null;
    const renderFrame = () => renderer.render(scene, camera);

    const tick = () => {
      const t = clock.getElapsedTime();

      // Idle bob + sway — always present (kept small/slow under reduced motion,
      // never fully off, so the mascot never reads as frozen/broken).
      cat.position.y = -0.58 + Math.sin(t * (reduced ? 0.6 : 1.5)) * (reduced ? 0.01 : 0.018);
      cat.rotation.y = 0.78 + Math.sin(t * (reduced ? 0.15 : 0.4)) * (reduced ? 0.02 : 0.05);

      const swipeFreq = reduced ? 0.9 : 2.4 + boostRef.current;
      const swipe = Math.max(0, Math.sin(t * swipeFreq)) ** (reduced ? 2 : 3);
      arm.rotation.z = -0.32 + swipe * (reduced ? 0.4 : 1.15);
      arm.rotation.x = swipe * (reduced ? 0.1 : 0.35);

      if (reduced) {
        // Gentle, continuous sway on the string — no dramatic fall/tumble.
        const sw = Math.sin(t * 0.5) * 0.22;
        const target = anchor.clone().add(new THREE.Vector3(sw, -1 + Math.sin(t * 0.5) * 0.04, 0.15));
        ball.position.lerp(target, 0.05);
        ball.material.opacity = 1;
      } else {
        const localT = t % CYCLE;
        if (localT < FALL_AT) {
          const sw = Math.sin(localT * 2.15) * 0.26 + Math.sin(localT * 0.6) * 0.05;
          const target = anchor.clone().add(new THREE.Vector3(sw, -0.98 + Math.sin(localT * 2.15) * 0.05, 0.14));
          ball.position.lerp(target, 0.22);
          ball.rotation.y += 0.02;
          ball.material.opacity = 1;
        } else {
          // Time-based kinematics (not per-frame accumulation) so the drop looks
          // identical at 60Hz, 120Hz, or any other display refresh rate.
          const ft = localT - FALL_AT;
          ball.position.y = anchor.y - 0.98 - 0.5 * GRAVITY * ft * ft;
          ball.position.x = anchor.x + Math.sin(ft * 9) * 0.004;
          ball.rotation.x += 0.22;
          ball.rotation.z += 0.16;
          const fade = Math.max(0, 1 - ft / 1.4);
          ball.material.transparent = true;
          ball.material.opacity = fade;
          wrap1.material.transparent = true;
          wrap1.material.opacity = fade;
          wrap2.material.transparent = true;
          wrap2.material.opacity = fade;
        }
        if (localT < lastLocalT) {
          ball.position.copy(anchor);
          ball.material.opacity = 1;
        } // cycle wrapped — reset
        lastLocalT = localT;
      }

      const showString = reduced || t % CYCLE < FALL_AT;
      stringPts.setXYZ(0, anchor.x, anchor.y, anchor.z);
      stringPts.setXYZ(1, showString ? ball.position.x : anchor.x, showString ? ball.position.y : anchor.y, showString ? ball.position.z : anchor.z);
      stringPts.needsUpdate = true;
      string.visible = showString;

      renderFrame();
      raf = requestAnimationFrame(tick);
    };

    tick();

    const onResize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderFrame();
    };
    window.addEventListener("resize", onResize);

    const onPointerDown = () => {
      boostRef.current = 3;
      setTimeout(() => {
        boostRef.current = 0;
      }, 350);
    };
    mount.addEventListener("pointerdown", onPointerDown);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      mount.removeEventListener("pointerdown", onPointerDown);
      disposables.forEach((d) => d.dispose && d.dispose());
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, [reduced]);

  return <div ref={mountRef} aria-hidden="true" style={{ width: size, height: size, cursor: "pointer", pointerEvents: "auto" }} />;
}
