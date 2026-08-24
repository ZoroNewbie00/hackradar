"use client";

// The route-transition loader shown by Next.js's app/(site)/loading.tsx while a
// server component is resolving. Reuses the same radar visual language as
// HeroRadarField so "loading" reads as part of the brand, not a generic spinner.
// Next.js mounts/unmounts this automatically via Suspense — there's no fixed
// duration to hit, so it just loops for however long it's on screen.

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useMediaQuery } from "@/lib/hooks/utils";

export function PageTransitionLoader() {
  const mountRef = useRef<HTMLDivElement>(null);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");

  useEffect(() => {
    if (reduced) return undefined; // static markup below is enough under reduced motion

    const mount = mountRef.current;
    if (!mount) return undefined;

    const disposables: Array<{ dispose?: () => void }> = [];
    const W = mount.clientWidth;
    const H = mount.clientHeight;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, W / Math.max(H, 1), 0.1, 20);
    camera.position.set(0, 0, 6);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H);
    mount.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    [1, 1.55, 2.1].forEach((r, i) => {
      const curve = new THREE.EllipseCurve(0, 0, r, r, 0, Math.PI * 2, false, 0);
      const pts = curve.getPoints(72).map((p) => new THREE.Vector3(p.x, p.y, 0));
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.55 - i * 0.14 });
      group.add(new THREE.LineLoop(geo, mat));
      disposables.push(geo, mat);
    });

    const sweepGeo = new THREE.CircleGeometry(2.1, 40, 0, Math.PI / 3.2);
    const sweepMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.28, side: THREE.DoubleSide });
    const sweep = new THREE.Mesh(sweepGeo, sweepMat);
    group.add(sweep);
    disposables.push(sweepGeo, sweepMat);

    const coreGeo = new THREE.IcosahedronGeometry(0.2, 0);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);
    disposables.push(coreGeo, coreMat);

    const clock = new THREE.Clock();
    let raf: number | null = null;

    const tick = () => {
      const t = clock.getElapsedTime();
      sweep.rotation.z = -t * 4.4;
      core.scale.setScalar(1 + Math.sin(t * 11) * 0.14);
      group.rotation.z = t * 0.35;
      renderer.render(scene, camera);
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

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 500,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        background: "rgba(5,5,8,0.74)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
      }}
      role="status"
      aria-label="Loading"
    >
      {!reduced && <div ref={mountRef} style={{ width: 176, height: 176 }} />}
      <span
        style={{
          fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
          fontSize: 11,
          letterSpacing: "0.25em",
          textTransform: "uppercase",
          color: "#00D4FF",
          opacity: 0.75,
        }}
      >
        Scanning
      </span>
    </div>
  );
}
