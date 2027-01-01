"use client";

import { useEffect, useRef } from "react";

type Season = "snow" | "fireworks" | null;

type FireworkColor = "gold" | "indigo";

type Rocket = {
  x: number;
  y: number;
  targetY: number;
  velocity: number;
  color: FireworkColor;
};

type Particle = {
  x: number;
  y: number;
  previousX: number;
  previousY: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: FireworkColor;
  size: number;
};

type Flash = {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  color: FireworkColor;
};

function currentSeason(): Season {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    month: "numeric",
    day: "numeric",
  }).formatToParts(new Date());
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);

  if (month === 12 && day <= 29) return "snow";
  if ((month === 12 && day >= 30) || (month === 1 && day <= 1)) {
    return "fireworks";
  }
  return null;
}

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

export function SeasonalCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const season = currentSeason();
    canvas.dataset.season = season ?? "off";
    if (
      !season ||
      (process.env.NODE_ENV === "production" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    ) {
      return;
    }

    const context = canvas.getContext("2d");
    if (!context) return;

    let animationFrame = 0;
    let width = 0;
    let height = 0;
    let lastTime = performance.now();
    let lastLaunch = performance.now() - 700;
    let nextLaunch = randomBetween(650, 1050);
    let visible = !document.hidden;
    const rockets: Rocket[] = [];
    const particles: Particle[] = [];
    const flashes: Flash[] = [];
    const maxParticles = window.innerWidth < 640 ? 520 : 900;
    const snow = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      speed: randomBetween(0.012, 0.032),
      drift: randomBetween(-0.008, 0.008),
      size: randomBetween(0.7, 1.8),
    }));

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const launch = () => {
      rockets.push({
        x: randomBetween(width * 0.14, width * 0.86),
        y: height + 8,
        targetY: randomBetween(height * 0.14, height * 0.5),
        velocity: randomBetween(390, 560),
        color: Math.random() > 0.5 ? "gold" : "indigo",
      });
    };

    const burstAt = (x: number, y: number, color: FireworkColor = Math.random() > 0.5 ? "gold" : "indigo") => {
      const count = Math.floor(randomBetween(44, 62));
      const available = Math.max(0, maxParticles - particles.length);
      const particleCount = Math.min(count, available);
      flashes.push({ x, y, life: 0.28, maxLife: 0.28, color });
      for (let index = 0; index < particleCount; index += 1) {
        const angle = (Math.PI * 2 * index) / particleCount + randomBetween(-0.06, 0.06);
        const speed = randomBetween(82, 190) * (0.88 + Math.random() * 0.24);
        particles.push({
          x,
          y,
          previousX: x,
          previousY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: randomBetween(1.1, 1.85),
          maxLife: 1.85,
          color,
          size: randomBetween(1.15, 2.35),
        });
      }
    };

    const burst = (rocket: Rocket) => burstAt(rocket.x, rocket.y, rocket.color);

    const drawSnow = (delta: number) => {
      context.fillStyle = "rgb(255 255 255 / 0.34)";
      for (const flake of snow) {
        flake.y += flake.speed * delta;
        flake.x += flake.drift * delta;
        if (flake.y > 1.02) flake.y = -0.02;
        if (flake.x > 1.02) flake.x = -0.02;
        if (flake.x < -0.02) flake.x = 1.02;
        context.beginPath();
        context.arc(flake.x * width, flake.y * height, flake.size, 0, Math.PI * 2);
        context.fill();
      }
    };

    const drawFireworks = (delta: number, now: number) => {
      if (now - lastLaunch > nextLaunch && rockets.length < 3) {
        launch();
        lastLaunch = now;
        nextLaunch = randomBetween(650, 1050);
      }

      context.lineWidth = 1.35;
      for (let index = rockets.length - 1; index >= 0; index -= 1) {
        const rocket = rockets[index];
        const previousY = rocket.y;
        rocket.y -= rocket.velocity * delta;
        context.strokeStyle = rocket.color === "gold"
          ? "rgba(255, 211, 92, 0.78)"
          : "rgba(129, 118, 255, 0.78)";
        context.beginPath();
        context.moveTo(rocket.x, previousY + 8);
        context.lineTo(rocket.x, rocket.y);
        context.stroke();
        if (rocket.y <= rocket.targetY) {
          burst(rocket);
          rockets.splice(index, 1);
        }
      }

      context.globalCompositeOperation = "lighter";
      for (let index = flashes.length - 1; index >= 0; index -= 1) {
        const flash = flashes[index];
        flash.life -= delta;
        if (flash.life <= 0) {
          flashes.splice(index, 1);
          continue;
        }
        const radius = 5 + (1 - flash.life / flash.maxLife) * 18;
        const alpha = Math.max(0, flash.life / flash.maxLife);
        const color = flash.color === "gold"
          ? [255, 216, 112]
          : [151, 139, 255];
        try {
          const gradient = context.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, radius);
          gradient.addColorStop(0, `rgba(255, 255, 245, ${alpha})`);
          gradient.addColorStop(0.18, `rgba(${color.join(", ")}, ${alpha * 0.95})`);
          gradient.addColorStop(1, `rgba(${color.join(", ")}, 0)`);
          context.fillStyle = gradient;
        } catch {
          context.fillStyle = `rgba(255, 255, 245, ${alpha})`;
        }
        context.beginPath();
        context.arc(flash.x, flash.y, radius, 0, Math.PI * 2);
        context.fill();
      }

      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index];
        particle.life -= delta;
        if (particle.life <= 0) {
          particles.splice(index, 1);
          continue;
        }
        particle.previousX = particle.x;
        particle.previousY = particle.y;
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        particle.vx *= 1 - delta * 0.18;
        particle.vy += 92 * delta;
        const alpha = Math.max(0, particle.life / particle.maxLife);
        const color = particle.color === "gold"
          ? [255, 211, 92]
          : [129, 118, 255];
        context.strokeStyle = `rgba(${color.join(", ")}, ${alpha * 0.58})`;
        context.lineWidth = particle.size * 0.72;
        context.beginPath();
        context.moveTo(particle.previousX, particle.previousY);
        context.lineTo(particle.x, particle.y);
        context.stroke();
        context.fillStyle = `rgba(${color.join(", ")}, ${alpha})`;
        context.fillRect(particle.x - particle.size / 2, particle.y - particle.size / 2, particle.size, particle.size);
      }
      context.globalCompositeOperation = "source-over";
    };

    const draw = (now: number) => {
      if (!visible) return;
      const delta = Math.min((now - lastTime) / 1000, 0.04);
      lastTime = now;
      try {
        context.clearRect(0, 0, width, height);
        if (season === "snow") drawSnow(delta);
        else drawFireworks(delta, now);
      } catch {
        // Keep one malformed draw operation from stopping the animation loop.
        context.globalCompositeOperation = "source-over";
      } finally {
        animationFrame = window.requestAnimationFrame(draw);
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (
        season !== "fireworks" ||
        (event.pointerType === "mouse" && (!event.isPrimary || event.button !== 0))
      ) {
        return;
      }
      burstAt(event.clientX, event.clientY);
    };

    const onVisibilityChange = () => {
      visible = !document.hidden;
      if (visible) {
        lastTime = performance.now();
        animationFrame = window.requestAnimationFrame(draw);
      } else {
        window.cancelAnimationFrame(animationFrame);
        context.clearRect(0, 0, width, height);
      }
    };

    resize();
    if (season === "fireworks") {
      burstAt(
        randomBetween(width * 0.2, width * 0.8),
        randomBetween(height * 0.2, height * 0.5),
      );
      launch();
    }
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    animationFrame = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      context.clearRect(0, 0, width, height);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-seasonal-canvas="true"
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
    />
  );
}
