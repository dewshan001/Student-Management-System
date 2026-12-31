"use client";

import React, { useEffect, useRef } from "react";
import { useTheme } from "@/context/ThemeContext";

interface ConstellationNode {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseSpeed: number;
  radius: number;
  paletteIndex: number;
  alpha: number;
  phase: number;
}

const NODE_COUNT = 52;
const LINK_RADIUS = 138;
const POINTER_RADIUS = 172;

const DARK_NODE_PALETTE = [
  "129, 140, 248", // indigo-400
  "56, 189, 248", // sky-400
  "52, 211, 153", // emerald-400
  "165, 180, 252", // indigo-300
];

const LIGHT_NODE_PALETTE = [
  "37, 99, 235", // sapphire blue-600
  "79, 70, 229", // indigo-600
  "13, 148, 136", // teal-600
  "99, 102, 241", // indigo-500
];

function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function spawnNodes(width: number, height: number): ConstellationNode[] {
  const rng = createMulberry32(20260419);
  const nodes: ConstellationNode[] = [];
  const cols = 8;
  const rows = Math.ceil(NODE_COUNT / cols);

  for (let i = 0; i < NODE_COUNT; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    // Jittered stratified placement keeps the constellation balanced on frame 0
    const cellW = width / cols;
    const cellH = height / rows;
    const x = Math.min(
      width - 8,
      Math.max(8, (col + 0.15 + rng() * 0.7) * cellW)
    );
    const y = Math.min(
      height - 8,
      Math.max(8, (row + 0.15 + rng() * 0.7) * cellH)
    );
    const angle = rng() * Math.PI * 2;
    const baseSpeed = 10 + rng() * 16;

    nodes.push({
      id: i,
      x,
      y,
      vx: Math.cos(angle) * baseSpeed,
      vy: Math.sin(angle) * baseSpeed,
      baseSpeed,
      radius: 1.5 + rng() * 1.9,
      paletteIndex: i % DARK_NODE_PALETTE.length,
      alpha: 0.58 + rng() * 0.36,
      phase: rng() * Math.PI * 2,
    });
  }

  return nodes;
}

export function ConstellationCanvas({
  className = "",
}: {
  className?: string;
}) {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<"light" | "dark">(theme);
  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    themeRef.current = theme;
    redrawRef.current?.();
  }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = mq.matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let nodes: ConstellationNode[] = [];
    let rafId: number | null = null;
    let lastTime = 0;
    let elapsed = 0;

    const pointer = {
      x: -9999,
      y: -9999,
      active: false,
    };

    const grid = new Map<number, ConstellationNode[]>();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.round(rect.width));
      const nextHeight = Math.max(1, Math.round(rect.height));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

      if (
        nextWidth === width &&
        nextHeight === height &&
        nextDpr === dpr &&
        nodes.length > 0
      ) {
        return;
      }

      const prevWidth = width;
      const prevHeight = height;
      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (nodes.length === 0 || prevWidth < 20 || prevHeight < 20) {
        nodes = spawnNodes(width, height);
      } else {
        const scaleX = width / prevWidth;
        const scaleY = height / prevHeight;
        for (const node of nodes) {
          node.x = Math.min(width - 4, Math.max(4, node.x * scaleX));
          node.y = Math.min(height - 4, Math.max(4, node.y * scaleY));
        }
      }
    };

    const step = (dt: number) => {
      elapsed += dt;
      const ptrRadiusSq = POINTER_RADIUS * POINTER_RADIUS;

      for (const p of nodes) {
        if (pointer.active) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < ptrRadiusSq && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const pull = (1 - dist / POINTER_RADIUS) * 42;
            p.vx += (dx / dist) * pull * dt;
            p.vy += (dy / dist) * pull * dt;
          }
        }

        // Gentle velocity regulation back toward base orbital speed
        const speed = Math.hypot(p.vx, p.vy) || 0.001;
        const target = p.baseSpeed;
        const blend = 1 - Math.exp(-1.4 * dt);
        const nextSpeed = speed + (target - speed) * blend;
        const ratio = nextSpeed / speed;
        p.vx *= ratio;
        p.vy *= ratio;

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Soft bounce inside viewport edges
        if (p.x < 4) {
          p.x = 4;
          p.vx = Math.abs(p.vx);
        } else if (p.x > width - 4) {
          p.x = width - 4;
          p.vx = -Math.abs(p.vx);
        }

        if (p.y < 4) {
          p.y = 4;
          p.vy = Math.abs(p.vy);
        } else if (p.y > height - 4) {
          p.y = height - 4;
          p.vy = -Math.abs(p.vy);
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      const isDark = themeRef.current === "dark";
      const palette = isDark ? DARK_NODE_PALETTE : LIGHT_NODE_PALETTE;
      const linkRgb = isDark ? "129, 140, 248" : "79, 70, 229";
      const linkAlphaScale = isDark ? 0.28 : 0.16;
      const pointerRgb = isDark ? "56, 189, 248" : "13, 148, 136";
      const pointerAlphaScale = isDark ? 0.56 : 0.34;
      const haloScale = isDark ? 0.18 : 0.11;
      const coreScale = isDark ? 1 : 0.68;

      // Uniform spatial grid for O(n) neighbor lookup
      grid.clear();
      const cellSize = LINK_RADIUS;
      const cols = Math.max(1, Math.ceil(width / cellSize));
      const keyOf = (cx: number, cy: number) => cx + cy * cols;

      for (const p of nodes) {
        const cx = Math.floor(p.x / cellSize);
        const cy = Math.floor(p.y / cellSize);
        const key = keyOf(cx, cy);
        const bucket = grid.get(key);
        if (bucket) {
          bucket.push(p);
        } else {
          grid.set(key, [p]);
        }
      }

      // Draw neighbor links
      ctx.lineWidth = isDark ? 1 : 0.95;
      const linkRadiusSq = LINK_RADIUS * LINK_RADIUS;

      for (const p of nodes) {
        const cx = Math.floor(p.x / cellSize);
        const cy = Math.floor(p.y / cellSize);

        for (let oy = -1; oy <= 1; oy++) {
          const ny = cy + oy;
          if (ny < 0) continue;
          for (let ox = -1; ox <= 1; ox++) {
            const nx = cx + ox;
            if (nx < 0 || nx >= cols) continue;
            const bucket = grid.get(keyOf(nx, ny));
            if (!bucket) continue;

            for (const q of bucket) {
              if (q.id <= p.id) continue;
              const dx = p.x - q.x;
              const dy = p.y - q.y;
              const dSq = dx * dx + dy * dy;
              if (dSq >= linkRadiusSq) continue;

              const t = 1 - Math.sqrt(dSq) / LINK_RADIUS;
              const alpha = t * t * linkAlphaScale;
              ctx.strokeStyle = `rgba(${linkRgb}, ${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.stroke();
            }
          }
        }
      }

      // Interactive pointer links when cursor is active and motion is enabled
      if (pointer.active && !reducedMotion) {
        const ptrSq = POINTER_RADIUS * POINTER_RADIUS;
        ctx.lineWidth = 1.15;
        for (const p of nodes) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const dSq = dx * dx + dy * dy;
          if (dSq >= ptrSq) continue;

          const t = 1 - Math.sqrt(dSq) / POINTER_RADIUS;
          const alpha = t * pointerAlphaScale;
          ctx.strokeStyle = `rgba(${pointerRgb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }

      // Draw luminous constellation nodes (soft halo + crisp core, zero shadowBlur cost)
      for (const p of nodes) {
        const rgb = palette[p.paletteIndex];
        const pulse = reducedMotion
          ? 1
          : 0.85 + 0.15 * Math.sin(elapsed * 1.6 + p.phase);
        const haloRadius = p.radius * 3.1;

        ctx.fillStyle = `rgba(${rgb}, ${(p.alpha * haloScale * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, haloRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${rgb}, ${(p.alpha * coreScale * pulse).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    redrawRef.current = draw;

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const loop = (now: number) => {
      if (document.hidden || reducedMotion) {
        rafId = null;
        return;
      }
      const dt = Math.min((now - lastTime) / 1000, 1 / 30);
      lastTime = now;
      if (dt > 0) {
        step(dt);
      }
      draw();
      rafId = window.requestAnimationFrame(loop);
    };

    const startOrRenderStatic = () => {
      stopLoop();
      if (reducedMotion) {
        draw();
        return;
      }
      if (!document.hidden) {
        lastTime = performance.now();
        draw();
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startOrRenderStatic();
      }
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      startOrRenderStatic();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" || reducedMotion) return;
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const pad = POINTER_RADIUS * 0.5;

      if (
        x >= -pad &&
        x <= rect.width + pad &&
        y >= -pad &&
        y <= rect.height + pad
      ) {
        pointer.x = x;
        pointer.y = y;
        pointer.active = true;
      } else {
        pointer.active = false;
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    resize();
    startOrRenderStatic();

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (reducedMotion) {
        draw();
      }
    });
    resizeObserver.observe(canvas);

    document.addEventListener("visibilitychange", handleVisibilityChange);
    mq.addEventListener("change", handleMotionChange);
    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerleave", handlePointerLeave);

    return () => {
      redrawRef.current = null;
      stopLoop();
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      mq.removeEventListener("change", handleMotionChange);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none block h-full w-full ${className}`.trim()}
    />
  );
}
