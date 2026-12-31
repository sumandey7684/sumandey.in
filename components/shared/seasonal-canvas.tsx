"use client";

import { useEffect, useRef } from "react";

type Season = "snow" | "fireworks" | null;

type Rocket = {
  x: number;
  y: number;
  targetY: number;
  velocity: number;
  hue: number;
};

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  hue: number;
  size: number;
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
    if (!season || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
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
        x: randomBetween(width * 0.2, width * 0.8),
        y: height + 8,
        targetY: randomBetween(height * 0.16, height * 0.46),
        velocity: randomBetween(380, 540),
        hue: randomBetween(195, 225),
      });
    };

    const burst = (rocket: Rocket) => {
      const count = Math.floor(randomBetween(30, 44));
      for (let index = 0; index < count; index += 1) {
        const angle = (Math.PI * 2 * index) / count + randomBetween(-0.08, 0.08);
        const speed = randomBetween(70, 150);
        particles.push({
          x: rocket.x,
          y: rocket.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: randomBetween(0.95, 1.5),
          maxLife: 1.5,
          hue: rocket.hue + randomBetween(-12, 12),
          size: randomBetween(1.2, 2.1),
        });
      }
    };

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
        context.strokeStyle = `rgb(145 205 255 / 0.62)`;
        context.beginPath();
        context.moveTo(rocket.x, previousY + 6);
        context.lineTo(rocket.x, rocket.y);
        context.stroke();
        if (rocket.y <= rocket.targetY) {
          burst(rocket);
          rockets.splice(index, 1);
        }
      }

      context.globalCompositeOperation = "lighter";
      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index];
        particle.life -= delta;
        if (particle.life <= 0) {
          particles.splice(index, 1);
          continue;
        }
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        particle.vy += 78 * delta;
        const alpha = Math.max(0, particle.life / particle.maxLife) * 0.9;
        context.fillStyle = `hsla(${particle.hue} 92% 76% / ${alpha})`;
        context.fillRect(particle.x, particle.y, particle.size, particle.size);
      }
      context.globalCompositeOperation = "source-over";
    };

    const draw = (now: number) => {
      if (!visible) return;
      const delta = Math.min((now - lastTime) / 1000, 0.04);
      lastTime = now;
      context.clearRect(0, 0, width, height);
      if (season === "snow") drawSnow(delta);
      else drawFireworks(delta, now);
      animationFrame = window.requestAnimationFrame(draw);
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
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    animationFrame = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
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
