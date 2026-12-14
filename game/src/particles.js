// Juice: splashes, rings, bubbles, sparkles, rain, confetti and drifting
// plankton/fireflies. One small pooled system, all canvas-drawn.

export class Particles {
  constructor() {
    this.items = [];
    this.ambient = [];
    for (let i = 0; i < 70; i++) {
      this.ambient.push({
        x: Math.random() * 1280, y: 320 + Math.random() * 440,
        r: 0.8 + Math.random() * 2.2, phase: Math.random() * 6.28,
        speed: 4 + Math.random() * 12,
      });
    }
  }

  add(p) {
    if (this.items.length < 900) this.items.push({ life: 0, ...p });
  }

  splash(x, y, big = false) {
    const n = big ? 46 : 24;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
      const sp = (big ? 190 : 120) * (0.4 + Math.random());
      this.add({ kind: 'drop', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                 ttl: 0.55 + Math.random() * 0.5, r: 1.6 + Math.random() * 2.8, color: '#dff6ff' });
    }
    this.ring(x, y, big ? 90 : 56);
  }

  ring(x, y, maxR = 60) {
    this.add({ kind: 'ring', x, y, vx: 0, vy: 0, ttl: 1.15, r: 6, maxR, color: 'rgba(220,246,255,0.85)' });
  }

  bubbles(x, y, n = 10) {
    for (let i = 0; i < n; i++) {
      this.add({ kind: 'bubble', x: x + (Math.random() - 0.5) * 60, y: y + Math.random() * 30,
                 vx: (Math.random() - 0.5) * 14, vy: -26 - Math.random() * 40,
                 ttl: 1 + Math.random() * 1.2, r: 1.5 + Math.random() * 3.4, color: 'rgba(200,240,255,0.8)' });
    }
  }

  sparkle(x, y, color = '#ffd98a', n = 18) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 30 + Math.random() * 130;
      this.add({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
                 ttl: 0.6 + Math.random() * 0.7, r: 1.6 + Math.random() * 2.6, color });
    }
  }

  confetti(x, y, n = 60) {
    const colors = ['#ffb43a', '#ff5f8f', '#4ae8b8', '#57b6e8', '#b07fe8', '#fff3c4'];
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const sp = 160 + Math.random() * 320;
      this.add({ kind: 'confetti', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                 ttl: 1.1 + Math.random() * 1.1, r: 3 + Math.random() * 4,
                 rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 14,
                 color: colors[i % colors.length] });
    }
  }

  rainDrop() {
    this.add({ kind: 'rain', x: Math.random() * 1360 - 40, y: -12,
               vx: -70, vy: 640 + Math.random() * 220, ttl: 1.4, r: 1.2, color: 'rgba(190,220,255,0.55)' });
  }

  update(dt) {
    for (const p of this.items) {
      p.life += dt;
      if (p.kind === 'drop' || p.kind === 'confetti' || p.kind === 'spark') p.vy += 620 * dt;
      if (p.kind === 'bubble') p.vx += Math.sin(p.life * 7) * 22 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.rot !== undefined) p.rot += p.vr * dt;
    }
    this.items = this.items.filter((p) => p.life < p.ttl && p.y < 830);
    for (const a of this.ambient) {
      a.phase += dt;
      a.y -= a.speed * dt * 0.35;
      a.x += Math.sin(a.phase) * 7 * dt;
      if (a.y < 312) { a.y = 756; a.x = 320 + Math.random() * 940; }
    }
  }

  drawAmbient(ctx, glowColor, t) {
    ctx.save();
    for (const a of this.ambient) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(a.phase * 1.7));
      ctx.globalAlpha = tw * 0.55;
      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, 6.283);
      ctx.fill();
    }
    ctx.restore();
  }

  draw(ctx) {
    ctx.save();
    for (const p of this.items) {
      const fade = 1 - p.life / p.ttl;
      ctx.globalAlpha = Math.max(0, fade);
      if (p.kind === 'ring') {
        const r = p.r + (p.maxR - p.r) * (1 - fade);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.4 * fade + 0.6;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r, r * 0.24, 0, 0, 6.283);
        ctx.stroke();
      } else if (p.kind === 'bubble') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 6.283);
        ctx.stroke();
      } else if (p.kind === 'rain') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + 5, p.y + 17);
        ctx.stroke();
      } else if (p.kind === 'confetti') {
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
        ctx.restore();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (p.kind === 'spark' ? fade : 1), 0, 6.283);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
