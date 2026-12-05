import { useEffect, useRef } from "react";
import * as THREE from "three";

interface ShaderAnimationProps {
  className?: string;
}

export function ShaderAnimation({ className }: ShaderAnimationProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.PlaneGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;
    let animationId = 0;
    let isInView = true;
    let isTabVisible = !document.hidden;
    let isDisposed = false;

    try {
      // Lightweight vertex shader
      const vertexShader = `
        void main() {
          gl_Position = vec4(position, 1.0);
        }
      `;

      // Optimized, glitch-free fragment shader:
      // - Uses mediump float and 3 iterations instead of 15 nested loops (~5x lighter ALU)
      // - Smooth sin modulation replaces discontinuous mod() sawtooth (zero moire/shimmer)
      // - Safe denominator floor (+ 0.006) prevents divide-by-zero pixel glitches
      const fragmentShader = `
        precision mediump float;
        uniform vec2 resolution;
        uniform float time;

        void main(void) {
          vec2 uv = (gl_FragCoord.xy * 2.0 - resolution.xy) / max(1.0, min(resolution.x, resolution.y));
          float r = length(uv);
          float diag = sin((uv.x + uv.y) * 14.0) * 0.04;
          float t = time * 0.045;
          float lineWidth = 0.0045;

          vec3 color = vec3(0.0);
          for (int i = 1; i <= 3; i++) {
            float fi = float(i);
            float wave = fract(t + fi * 0.33) * 3.4;
            float dist = abs(wave - r + diag);
            float intensity = (lineWidth * fi) / (dist + 0.008);
            // Subtle chromatic offset across RGB channels without inner loop
            color.r += intensity * 0.85;
            color.g += intensity * 0.92;
            color.b += intensity * 1.15;
          }

          // Smooth radial edge fade so rings never snap abruptly
          float vignette = smoothstep(2.2, 0.15, r);
          gl_FragColor = vec4(clamp(color * vignette, 0.0, 0.85), 1.0);
        }
      `;

      const camera = new THREE.Camera();
      camera.position.z = 1;

      const scene = new THREE.Scene();
      geometry = new THREE.PlaneGeometry(2, 2);

      const uniforms = {
        time: { value: 1.0 },
        resolution: { value: new THREE.Vector2() },
      };

      material = new THREE.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        depthWrite: false,
        depthTest: false,
      });

      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);

      // Disable unnecessary MSAA, depth, and stencil buffers; prefer low-power GPU mode
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        depth: false,
        stencil: false,
        powerPreference: "low-power",
      });

      // Render at half logical resolution and let the compositor bilinear-upscale smoothly
      // Reduces per-frame pixel count by 75%–94% on Retina/4K displays
      const renderScale = 0.5;
      renderer.setPixelRatio(renderScale);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";

      container.appendChild(renderer.domElement);

      const onWindowResize = () => {
        if (!container || !renderer || isDisposed) return;
        const width = container.clientWidth || window.innerWidth;
        const height = container.clientHeight || window.innerHeight;
        renderer.setSize(width, height, false);
        uniforms.resolution.value.set(width * renderScale, height * renderScale);
      };

      onWindowResize();
      window.addEventListener("resize", onWindowResize, { passive: true });

      const renderFrame = () => {
        if (!renderer || isDisposed) return;
        renderer.render(scene, camera);
      };

      // Render one initial frame immediately
      renderFrame();

      let lastTime = performance.now();
      let lastRender = lastTime;
      const targetFrameMs = 1000 / 32; // Smooth 32fps ambient cadence to keep CPU/GPU cool

      const animate = (now: number) => {
        if (isDisposed || !isInView || !isTabVisible || prefersReducedMotion) {
          animationId = 0;
          return;
        }

        animationId = requestAnimationFrame(animate);

        const elapsedSinceRender = now - lastRender;
        if (elapsedSinceRender < targetFrameMs) return;

        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        lastRender = now;

        uniforms.time.value += dt * 3.0;
        renderFrame();
      };

      const startLoop = () => {
        if (!animationId && !isDisposed && isInView && isTabVisible && !prefersReducedMotion) {
          lastTime = performance.now();
          lastRender = lastTime;
          animationId = requestAnimationFrame(animate);
        }
      };

      const stopLoop = () => {
        if (animationId) {
          cancelAnimationFrame(animationId);
          animationId = 0;
        }
      };

      // Pause rendering completely when scrolled past Hero section
      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isInView = Boolean(entry?.isIntersecting);
          if (isInView) {
            startLoop();
          } else {
            stopLoop();
          }
        },
        { threshold: 0.01 }
      );
      observer.observe(container);

      // Pause when browser tab is backgrounded
      const onVisibilityChange = () => {
        isTabVisible = !document.hidden;
        if (isTabVisible) {
          startLoop();
        } else {
          stopLoop();
        }
      };
      document.addEventListener("visibilitychange", onVisibilityChange);

      startLoop();

      return () => {
        isDisposed = true;
        stopLoop();
        observer.disconnect();
        window.removeEventListener("resize", onWindowResize);
        document.removeEventListener("visibilitychange", onVisibilityChange);

        if (renderer?.domElement && container.contains(renderer.domElement)) {
          container.removeChild(renderer.domElement);
        }
        renderer?.dispose();
        geometry?.dispose();
        material?.dispose();
      };
    } catch {
      // Graceful fallback to static dark ambient background if WebGL fails
      return undefined;
    }
  }, []);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full ${className || ""}`}
      style={{
        background:
          "radial-gradient(circle at 50% 45%, rgba(20, 32, 56, 0.35) 0%, #000000 70%)",
        overflow: "hidden",
      }}
    />
  );
}
