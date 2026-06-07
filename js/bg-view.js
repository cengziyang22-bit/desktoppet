class BgView {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    this.orbs = [];
    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.init();
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.W = this.canvas.width;
    this.H = this.canvas.height;
  }

  init() {
    // Stars
    for (let i = 0; i < 80; i++) {
      this.stars.push({
        x: Math.random() * this.W,
        y: Math.random() * this.H,
        r: Math.random() * 1.8 + 0.3,
        twinkle: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.02 + 0.005
      });
    }
    // Floating gradient orbs
    for (let i = 0; i < 4; i++) {
      this.orbs.push({
        x: Math.random() * this.W,
        y: Math.random() * this.H,
        r: Math.random() * 180 + 80,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        hue: [280, 340, 200, 50][i],
        alpha: Math.random() * 0.06 + 0.03
      });
    }
  }

  draw(timestamp) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.W, this.H);

    // Deep gradient base
    const grad = ctx.createRadialGradient(this.W * 0.3, this.H * 0.3, 0,
                                           this.W * 0.5, this.H * 0.5, this.W * 0.9);
    grad.addColorStop(0, '#1a0533');
    grad.addColorStop(0.5, '#0f0b2e');
    grad.addColorStop(1, '#050510');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.W, this.H);

    // Floating orbs
    for (const orb of this.orbs) {
      orb.x += orb.vx;
      orb.y += orb.vy;
      if (orb.x < -200) orb.x = this.W + 200;
      if (orb.x > this.W + 200) orb.x = -200;
      if (orb.y < -200) orb.y = this.H + 200;
      if (orb.y > this.H + 200) orb.y = -200;

      const g = ctx.createRadialGradient(orb.x, orb.y, 0, orb.x, orb.y, orb.r);
      g.addColorStop(0, `hsla(${orb.hue}, 70%, 50%, ${orb.alpha * 2})`);
      g.addColorStop(1, `hsla(${orb.hue}, 70%, 30%, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(orb.x - orb.r, orb.y - orb.r, orb.r * 2, orb.r * 2);
    }

    // Stars
    for (const star of this.stars) {
      star.twinkle += star.speed;
      const alpha = 0.3 + Math.sin(star.twinkle) * 0.3 + 0.3;
      ctx.fillStyle = `rgba(255,255,255,${alpha})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
