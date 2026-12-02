import React, { useEffect, useRef } from 'react';

interface CoolerSparksCanvasProps {
  active: boolean;
  targetRef: React.RefObject<HTMLDivElement | null>;
  temperature?: number;
}

interface SparkParticle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  coreColor: string;
}

const SPARK_PALETTE = [
  { color: '#fb923c', coreColor: '#fff7ed' }, // Laranja
  { color: '#f97316', coreColor: '#ffedd5' }, // Laranja intenso
  { color: '#ef4444', coreColor: '#fee2e2' }, // Vermelho
  { color: '#f43f5e', coreColor: '#ffe4e6' }, // Vermelho rubi
  { color: '#22d3ee', coreColor: '#ecfeff' }, // Azul ciano
  { color: '#06b6d4', coreColor: '#cffafe' }, // Azul ciano vibrante
];

export const CoolerSparksCanvas: React.FC<CoolerSparksCanvasProps> = ({
  active,
  targetRef,
  temperature = 29,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(active);
  const tempRef = useRef(temperature);
  const particlesRef = useRef<SparkParticle[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    tempRef.current = temperature;
  }, [temperature]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const spawnSparks = () => {
      const el = targetRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      // Só emite se o círculo estiver ao menos parcialmente visível na viewport
      if (rect.bottom < -60 || rect.top > height + 60) return;

      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const radius = Math.min(rect.width, rect.height) / 2;

      const heatBoost = tempRef.current >= 30 ? 2 : 0;
      const spawnCount = 3 + heatBoost;

      for (let i = 0; i < spawnCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spawnR = radius + (Math.random() - 0.5) * 6;
        const x = cx + Math.cos(angle) * spawnR;
        const y = cy + Math.sin(angle) * spawnR;

        // Velocidade radial + leve impulso tangencial acompanhando o giro das pás
        const radialSpeed = 1.6 + Math.random() * 2.8;
        const tangentSpeed = 0.65 + Math.random() * 1.1;
        const vx = Math.cos(angle) * radialSpeed - Math.sin(angle) * tangentSpeed;
        const vy = Math.sin(angle) * radialSpeed + Math.cos(angle) * tangentSpeed;

        const palette = SPARK_PALETTE[Math.floor(Math.random() * SPARK_PALETTE.length)];
        const maxLife = 26 + Math.random() * 28;

        particlesRef.current.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx,
          vy,
          life: 0,
          maxLife,
          size: 1.5 + Math.random() * 2.2,
          color: palette.color,
          coreColor: palette.coreColor,
        });
      }

      // Limite seguro de partículas simultâneas
      if (particlesRef.current.length > 260) {
        particlesRef.current.splice(0, particlesRef.current.length - 260);
      }
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);

      if (activeRef.current && !prefersReducedMotion) {
        spawnSparks();
      }

      const particles = particlesRef.current;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.prevX = p.x;
        p.prevY = p.y;

        p.vx *= 0.975;
        p.vy *= 0.975;
        // Leve flutuação ascendente nas faíscas
        p.vy -= 0.025;

        p.x += p.vx;
        p.y += p.vy;
        p.life += 1;

        const progress = p.life / p.maxLife;
        if (progress >= 1) {
          particles.splice(i, 1);
          continue;
        }

        const alpha = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;

        // Rastro luminoso da faísca
        ctx.beginPath();
        ctx.moveTo(p.prevX, p.prevY);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = Math.max(0, alpha * 0.85);
        ctx.lineWidth = p.size * (1 - progress * 0.45);
        ctx.lineCap = 'round';
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 10;
        ctx.stroke();

        // Núcleo brilhante
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.6, p.size * 0.55 * (1 - progress * 0.4)), 0, Math.PI * 2);
        ctx.fillStyle = p.coreColor;
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fill();
      }

      ctx.restore();

      if (activeRef.current || particles.length > 0) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    if (active && !prefersReducedMotion) {
      rafRef.current = requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener('resize', resize);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [active, targetRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-50 pointer-events-none"
    />
  );
};
