import { useEffect, useRef } from "react";

const COLORS = ["#ffd34e", "#ff557a", "#49d8ff", "#8d79ff", "#51e0a5", "#ffffff"];
const randomBetween = (min, max) => min + Math.random() * (max - min);

// Short cannon bursts with drag, gravity and fluttering paper, behind the text.
export default function WinnerConfetti({ onBurst, onStop }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    if (!context) return undefined;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let particles = [];
    let width = 0;
    let height = 0;
    let frameId;
    let previousTime = null;
    let burstElapsed = 0;

    const resize = () => {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      particles = [];
    };

    const burst = () => {
      const count = width < 600 ? 55 : 90;
      const scale = Math.min(width / 1000, height / 750, 1.4);
      for (const side of [0, 1]) {
        for (let index = 0; index < count; index += 1) {
          const angle = randomBetween(-1.45, -0.65);
          const speed = randomBetween(750, 1300) * scale;
          particles.push({
            x: width * (side ? 0.97 : 0.03),
            y: height * 0.84,
            vx: Math.cos(angle) * speed * (side ? -1 : 1),
            vy: Math.sin(angle) * speed,
            gravity: 620 * scale,
            size: randomBetween(5, 10) * Math.max(0.7, scale),
            rotation: randomBetween(0, Math.PI * 2),
            spin: randomBetween(-8, 8),
            phase: randomBetween(0, Math.PI * 2),
            flutter: randomBetween(7, 13),
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            round: Math.random() < 0.15,
            age: 0,
            life: randomBetween(3.2, 4.2),
          });
        }
      }

      // A smaller fountain rises from the center of the bottom edge.
      for (let index = 0; index < Math.ceil(count * 0.65); index += 1) {
        const angle = randomBetween(-2.45, -0.69);
        const speed = randomBetween(680, 1180) * scale;
        particles.push({
          x: width * 0.5,
          y: height * 0.98,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: 620 * scale,
          size: randomBetween(5, 10) * Math.max(0.7, scale),
          rotation: randomBetween(0, Math.PI * 2),
          spin: randomBetween(-8, 8),
          phase: randomBetween(0, Math.PI * 2),
          flutter: randomBetween(7, 13),
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          round: Math.random() < 0.15,
          age: 0,
          life: randomBetween(3.2, 4.2),
        });
      }
      onBurst?.();
    };

    const animate = (time) => {
      // Cap elapsed time so returning to a background tab never causes a flood.
      const firstFrame = previousTime === null;
      const dt = firstFrame ? 0 : Math.min((time - previousTime) / 1000, 0.04);
      previousTime = time;
      burstElapsed += dt;
      if (firstFrame || burstElapsed >= 2.8) {
        burst();
        burstElapsed = 0;
      }
      context.clearRect(0, 0, width, height);
      particles = particles.filter((piece) => piece.age < piece.life && piece.y < height + 30);
      for (const piece of particles) {
        piece.age += dt;
        piece.vx *= Math.exp(-1.1 * dt);
        piece.vy = piece.vy * Math.exp(-0.55 * dt) + piece.gravity * dt;
        piece.x += (piece.vx + Math.sin(piece.age * 8 + piece.phase) * 22) * dt;
        piece.y += piece.vy * dt;
        piece.rotation += piece.spin * dt;
        context.save();
        context.translate(piece.x, piece.y);
        context.rotate(piece.rotation);
        context.scale(1, Math.cos(piece.age * piece.flutter + piece.phase));
        context.globalAlpha = Math.max(0, Math.min(1, (piece.life - piece.age) / 0.8));
        context.fillStyle = piece.color;
        if (piece.round) {
          context.beginPath();
          context.arc(0, 0, piece.size / 2, 0, Math.PI * 2);
          context.fill();
        } else {
          context.fillRect(-piece.size / 2, -piece.size / 3, piece.size, piece.size * 0.65);
        }
        context.restore();
      }
      frameId = window.requestAnimationFrame(animate);
    };

    const restart = () => {
      window.cancelAnimationFrame(frameId);
      onStop?.();
      resize();
      previousTime = null;
      burstElapsed = 0;
      if (!motionPreference.matches) {
        frameId = window.requestAnimationFrame(animate);
      }
    };

    restart();
    window.addEventListener("resize", restart);
    motionPreference.addEventListener("change", restart);
    return () => {
      window.cancelAnimationFrame(frameId);
      onStop?.();
      window.removeEventListener("resize", restart);
      motionPreference.removeEventListener("change", restart);
      particles = [];
      context.clearRect(0, 0, width, height);
    };
  }, [onBurst, onStop]);

  return <canvas ref={canvasRef} className="winner-announcement__confetti" aria-hidden="true" />;
}
