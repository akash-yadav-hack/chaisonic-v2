"use client";

import { useEffect, useRef } from "react";

class Pixel {
  x: number;
  y: number;
  speed: number;
  size: number;
  sizeStep: number;
  minSize: number;
  maxSizeAvailable: number;
  maxSize: number;
  sizeDirection: number;
  delay: number;
  counter: number;
  counterStep: number;

  // Polar coordinates relative to center
  dist: number;
  angle: number;

  constructor(
    x: number,
    y: number,
    speed: number,
    delay: number,
    step: number,
    boundSize: number,
    centerX: number,
    centerY: number,
  ) {
    this.x = x;
    this.y = y;
    this.speed = (Math.random() * (0.9 - 0.1) + 0.1) * speed;

    this.size = 0;
    this.sizeStep = Math.random() * 0.5;
    this.maxSizeAvailable = boundSize || 2;

    // Initial size thresholds
    this.minSize = this.maxSizeAvailable * 0.1;
    this.maxSize = this.maxSizeAvailable;
    this.sizeDirection = 1;

    this.delay = delay;
    this.counter = 0;
    this.counterStep = step;

    // Precalculate polar coordinates for rotating density
    const dx = x - centerX;
    const dy = y - centerY;
    this.dist = Math.sqrt(dx * dx + dy * dy);
    this.angle = Math.atan2(dy, dx);
  }

  updateSizeThresholds(rotationAngle: number, maxDist: number) {
    const angularFactor = Math.abs(Math.cos(this.angle - rotationAngle));
    const weight = angularFactor ** 1.8 * (this.dist / maxDist);
    const factor = Math.max(0.18, weight);
    this.minSize = this.maxSizeAvailable * 0.3 * factor;
    this.maxSize = this.maxSizeAvailable * factor;
  }

  draw(ctx: CanvasRenderingContext2D) {
    const centerOffset = this.maxSizeAvailable * 0.5 - this.size * 0.5;
    ctx.fillRect(
      this.x + centerOffset,
      this.y + centerOffset,
      this.size,
      this.size,
    );
  }

  show(rotationAngle: number, maxDist: number) {
    this.updateSizeThresholds(rotationAngle, maxDist);

    if (this.counter < this.delay) {
      this.counter += this.counterStep;
      this.size = this.minSize;
      return;
    }

    if (this.size >= this.maxSize) {
      this.flicking();
    } else {
      this.size += this.sizeStep;
    }
  }

  hide(rotationAngle: number, maxDist: number) {
    this.updateSizeThresholds(rotationAngle, maxDist);

    if (this.counter > 0) {
      this.counter -= this.counterStep;
    }

    if (this.size <= this.minSize) {
      this.size = this.minSize;
      return;
    } else {
      this.size -= 0.05;
    }
  }

  flicking() {
    if (this.size >= this.maxSize) {
      this.sizeDirection = -1;
    } else if (this.size <= this.minSize) {
      this.sizeDirection = 1;
    }
    this.size += this.sizeDirection * this.speed;
  }
}

interface PixelLoaderProps {
  className?: string;
}

export function PixelLoader({ className }: PixelLoaderProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Use the requested static primary color
    const primaryColor = "#7645F8";

    let width = 0;
    let height = 0;
    let pixels: Pixel[] = [];
    let animationFrameId: number;
    let lastTime = 0;
    const interval = 1000 / 60;
    let ticker = 0;
    const maxTicker = 360;
    let animationDirection = 1;
    let rotationAngle = 0;

    const rand = (min: number, max: number) =>
      Math.random() * (max - min) + min;

    const getDelay = (x: number, y: number) => {
      const dx = x - width * 0.5;
      const dy = y - height;
      return Math.sqrt(dx ** 2 + dy ** 2);
    };

    const initPixels = () => {
      const gap = 10;
      const step = (width + height) * 0.005;
      const speed = rand(0.015, 0.3);
      const maxSize = Math.floor(gap * 0.6);

      pixels = [];
      const centerX = width * 0.5;
      const centerY = height * 0.5;

      for (let x = 0; x < width; x += gap) {
        for (let y = 0; y < height; y += gap) {
          if (x + maxSize > width || y + maxSize > height) continue;

          const delay = getDelay(x, y);

          pixels.push(
            new Pixel(x, y, speed, delay, step, maxSize, centerX, centerY),
          );
        }
      }
    };

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const now = performance.now();
      const diff = now - lastTime;

      if (diff < interval) return;

      lastTime = now - (diff % interval);
      ctx.clearRect(0, 0, width, height);

      // Apply fill style once for all pixels drawn in this frame
      ctx.fillStyle = primaryColor;

      rotationAngle = (rotationAngle + 0.013) % (Math.PI * 2);
      const maxDist = Math.sqrt(width ** 2 + height ** 2) * 0.5;

      if (ticker >= maxTicker) {
        animationDirection = -1;
      } else if (ticker <= 0) {
        animationDirection = 1;
      }

      let allMinimized = true;

      for (const pixel of pixels) {
        if (animationDirection > 0) {
          pixel.show(rotationAngle, maxDist);
        } else {
          pixel.hide(rotationAngle, maxDist);
          allMinimized = allMinimized && pixel.size <= pixel.minSize;
        }
        pixel.draw(ctx);
      }

      ticker += animationDirection;

      if (animationDirection < 0 && allMinimized) {
        ticker = 0; // Reverse direction early
      }
    };

    const resize = () => {
      cancelAnimationFrame(animationFrameId);
      const rect = container.getBoundingClientRect();
      width = Math.floor(rect.width);
      height = Math.floor(rect.height);

      canvas.width = width;
      canvas.height = height;

      initPixels();
      ticker = 0;
      rotationAngle = 0;
      animate();
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <div ref={containerRef} className={className}>
      <canvas ref={canvasRef} className="w-full h-full" />
    </div>
  );
}

export default PixelLoader;
