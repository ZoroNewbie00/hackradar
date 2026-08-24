"use client";

// Ambient 3D radar sweep + floating blips, sitting behind the hero copy.
// Ties directly into the "Radar" brand — rings/sweep/blips echo the logo mark.
// Pure vanilla three.js (no @react-three/fiber dependency) driven from a ref + useEffect.

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useMediaQuery } from "@/lib/hooks/utils";

export function HeroRadarField() {
  const mountRef = useRef<HTMLDivElement>(null);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return undefined;

    const disposables: Array<{ dispose?: () => void }> = [];
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, mount.clientWidth / Math.max(mount.clientHeight, 1), 0.1, 100);
    camera.position.set(0, 2.4, 9.5);
    camera.lookAt(0, 0.2, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    mount.appendChild(renderer.domElement);

    const group = new THREE.Group();
    group.rotation.x = -0.6;
    scene.add(group);

    const CYAN = 0x00d4ff;
    const PURPLE = 0x7b2fbe;

    [1.5, 2.6, 3.7, 4.8].forEach((r, i) => {
      const curve = new THREE.EllipseCurve(0, 0, r, r, 0, Math.PI * 2, false, 0);
      const pts = curve.getPoints(96).map((p) => new THREE.Vector3(p.x, p.y, 0));
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: i % 2 === 0 ? CYAN : PURPLE,
        transparent: true,
        opacity: 0.32 - i * 0.045,
      });
      group.add(new THREE.LineLoop(geo, mat));
      disposables.push(geo, mat);
    });

    const spokeMat = new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.09 });
    disposables.push(spokeMat);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(Math.cos(a) * 4.8, Math.sin(a) * 4.8, 0),
      ]);
      group.add(new THREE.Line(geo, spokeMat));
      disposables.push(geo);
    }

    const sweepGeo = new THREE.CircleGeometry(4.8, 56, 0, Math.PI / 5);
    const sweepMat = new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.08, side: THREE.DoubleSide });
    const sweep = new THREE.Mesh(sweepGeo, sweepMat);
    group.add(sweep);
    disposables.push(sweepGeo, sweepMat);

    const blipGeo = new THREE.IcosahedronGeometry(0.075, 0);
    disposables.push(blipGeo);
    const blips: Array<{ mesh: THREE.Mesh; phase: number; speed: number }> = [];
    for (let i = 0; i < 22; i++) {
      const r = 0.9 + Math.random() * 3.7;
      const a = Math.random() * Math.PI * 2;
      const mat = new THREE.MeshBasicMaterial({ color: Math.random() > 0.45 ? CYAN : PURPLE, transparent: true, opacity: 0.85 });
      const m = new THREE.Mesh(blipGeo, mat);
      m.position.set(Math.cos(a) * r, Math.sin(a) * r, Math.random() * 0.5);
      const phase = Math.random() * Math.PI * 2;
      const speed = 0.5 + Math.random() * 0.9;
      group.add(m);
      blips.push({ mesh: m, phase, speed });
      disposables.push(mat);
    }

    const clock = new THREE.Clock();
    let raf: number | null = null;
    const renderFrame = () => renderer.render(scene, camera);

    const tick = () => {
      const t = clock.getElapsedTime();
      sweep.rotation.z = t * 0.5;
      group.rotation.z = Math.sin(t * 0.07) * 0.06;
      blips.forEach((b) => {
        b.mesh.position.z = 0.15 + Math.sin(t * b.speed + b.phase) * 0.28;
        b.mesh.rotation.x += 0.006;
        b.mesh.rotation.y += 0.009;
      });
      renderFrame();
      raf = requestAnimationFrame(tick);
    };

    // Ambient background only — always gentle, so it's fine to keep it fully
    // static (no RAF loop at all) when reduced motion is requested.
    if (reduced) {
      renderFrame();
    } else {
      tick();
    }

    const onResize = () => {
      const w = mount.clientWidth;
      const h = Math.max(mount.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderFrame();
    };
    window.addEventListener("resize", onResize);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      disposables.forEach((d) => d.dispose && d.dispose());
      renderer.dispose();
      if (mount.contains(renderer.domElement)) mount.removeChild(renderer.domElement);
    };
  }, [reduced]);

  return <div ref={mountRef} aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />;
}
