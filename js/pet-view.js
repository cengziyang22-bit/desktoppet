class PetView {
  constructor(canvas, pet) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.pet = pet;
    this.animTime = 0;
    this.particles = [];
    this.trails = [];

    // Spring physics
    this.scale = 1;
    this.scaleVel = 0;
    this.offsetX = 0;
    this.offsetVelX = 0;
    this.offsetY = 0;
    this.offsetVelY = 0;

    // Image-based rendering
    this.images = {};
    ['idle','eat','play','sleep','hug','tickle','comfort','petHead','petBelly'].forEach(s => this._loadImage(s));

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  _loadImage(state) {
    const img = new Image();
    img.onload = () => { this.images[state] = img; };
    img.onerror = () => { console.warn('img fail:', state); };
    img.src = 'assets/' + state + '.png?v=' + Date.now();
    if (img.complete && img.naturalWidth > 0) this.images[state] = img;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = Math.min(window.innerWidth * 0.78, 340);
    this.canvas.width = size * dpr;
    this.canvas.height = size * dpr;
    this.canvas.style.width = size + 'px';
    this.canvas.style.height = size + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.W = size;
    this.H = size;
  }

  // Called by app.js
  triggerBounce() {
    this.scaleVel = -0.15;
    this.offsetVelX = (Math.random() - 0.5) * 6;
    this.offsetVelY = -8;
  }

  update(timestamp) {
    this.pet.updateState();
    const dt = Math.min((timestamp - (this._lastTs || timestamp)) / 16.67, 3); // normalize to ~60fps frames
    this._lastTs = timestamp;
    this.animTime = timestamp / 1000;

    // Spring physics
    this.scaleVel += (1 - this.scale) * 0.12 * dt;
    this.scaleVel *= 0.82;
    this.scale += this.scaleVel * dt;

    this.offsetVelX += (0 - this.offsetX) * 0.08 * dt;
    this.offsetVelX *= 0.85;
    this.offsetX += this.offsetVelX * dt;

    this.offsetVelY += (0 - this.offsetY) * 0.08 * dt;
    this.offsetVelY *= 0.85;
    this.offsetY += this.offsetVelY * dt;

    // Particles
    this.particles = this.particles.filter(p => p.life > 0);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= 0.015 * dt;
      p.r *= 1.01;
    }

    // Trails
    this.trails = this.trails.filter(t => t.life > 0);
    for (const t of this.trails) { t.life -= 0.03 * dt; }
  }

  spawnParticle(x, y, color) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 2 + 1;
    this.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      r: Math.random() * 2 + 1,
      life: 1,
      color
    });
  }

  spawnTrail(x, y) {
    this.trails.push({ x, y, r: Math.random() * 3 + 1.5, life: 0.6, color: this.petColor() });
  }

  // ==================== DRAW ====================
  draw(timestamp) {
    this.update(timestamp);
    const ctx = this.ctx;
    const W = this.W, H = this.H;
    ctx.clearRect(0, 0, W, H);

    const cx = W / 2 + this.offsetX;
    const cy = H * 0.48 + this.offsetY;
    const state = this.pet.currentState;
    const mood = this.pet.overallMood;
    const t = this.animTime;

    // Trails (behind pet)
    for (const tr of this.trails) {
      ctx.fillStyle = tr.color.replace('1)', `${tr.life * 0.3})`).replace('rgb', 'rgba');
      ctx.beginPath();
      ctx.arc(tr.x + cx - W/2, tr.y + cy - H*0.48, tr.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(this.scale, this.scale);

    // Glow
    const glow = ctx.createRadialGradient(0, 0, 20, 0, 0, 95);
    const glowColor = this.glowColor(mood);
    glow.addColorStop(0, glowColor.replace('1)', '0.25)').replace('rgb', 'rgba'));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 95, 0, Math.PI * 2); ctx.fill();

    // Main pet
    // Image-based rendering with procedural fallback
    const stateImg = this.images[state];
    if (stateImg) {
      ctx.save();
      const maxW = this.W * (state === 'sleep' ? 0.82 : 0.85);
      const iw = stateImg.naturalWidth || stateImg.width;
      const ih = stateImg.naturalHeight || stateImg.height;
      const scale = Math.min(maxW / iw, maxW / ih);
      const dw = iw * scale, dh = ih * scale;
      ctx.drawImage(stateImg, -dw / 2, -dh / 2, dw, dh);
      ctx.restore();
    } else {
      ctx.save();
      switch (state) {
        case 'eat': this.drawEat(ctx, mood, t); break;
        case 'play': this.drawPlay(ctx, mood, t); break;
        case 'sleep': this.drawSleep(ctx, mood, t); break;
        case 'hug': this.drawHug(ctx, mood, t); break;
        case 'tickle': this.drawTickle(ctx, mood, t); break;
        case 'comfort': this.drawComfort(ctx, mood, t); break;
        case 'petHead': this.drawPetHead(ctx, mood, t); break;
        case 'petBelly': this.drawPetBelly(ctx, mood, t); break;
        default: this.drawIdle(ctx, mood, t); break;
      }
      ctx.restore();
    }
    ctx.restore();

    // Tears when sad/angry, hidden during comfort
    if ((mood === 'sad' || mood === 'angry') && state !== 'comfort') {
      this.drawTears(ctx, mood, t);
    }

    ctx.restore();

    // Foreground particles
    for (const p of this.particles) {
      const alpha = p.life * 0.8;
      ctx.fillStyle = p.color.replace('1)', `${alpha})`).replace('rgb', 'rgba');
      ctx.beginPath();
      ctx.arc(cx + p.x, cy + p.y - 30, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ==================== BLOB BODY ====================
  blobPath(ctx, t, phaseOffset = 0) {
    // Organic morphing blob using bezier curves
    const baseR = 42;
    const points = 8;
    ctx.beginPath();
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const wave = Math.sin(angle * 3 + t * 1.5 + phaseOffset) * 4
                 + Math.cos(angle * 2 + t * 2.1) * 3
                 + Math.sin(t * 0.7 + i) * 2;
      const r = baseR + wave;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r * 1.15;
      if (i === 0) ctx.moveTo(x, y);
      else {
        const prevAngle = ((i - 1) / points) * Math.PI * 2;
        const prevWave = Math.sin(prevAngle * 3 + t * 1.5 + phaseOffset) * 4
                       + Math.cos(prevAngle * 2 + t * 2.1) * 3
                       + Math.sin(t * 0.7 + (i - 1)) * 2;
        const prevR = baseR + prevWave;
        const px = Math.cos(prevAngle) * prevR;
        const py = Math.sin(prevAngle) * prevR * 1.15;
        const cpAngle = (angle + prevAngle) / 2;
        const cpR = (r + prevR) / 2 * 1.25;
        const cpx = Math.cos(cpAngle) * cpR;
        const cpy = Math.sin(cpAngle) * cpR * 1.15;
        ctx.quadraticCurveTo(cpx, cpy, x, y);
      }
    }
    ctx.closePath();
  }

  fillBody(ctx, mood, t) {
    const color = this.petColor(mood);
    this.blobPath(ctx, t);

    // Gradient fill
    const grad = ctx.createRadialGradient(-8, -12, 5, 0, 0, 50);
    const light = this.lightenColor(color, 0.35);
    grad.addColorStop(0, light);
    grad.addColorStop(0.6, color);
    grad.addColorStop(1, this.darkenColor(color, 0.2));
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle inner highlight
    this.blobPath(ctx, t, 0.5);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fill();
  }

  // ==================== IDLE ====================
  drawIdle(ctx, mood, t) {
    this.fillBody(ctx, mood, t);

    // Ears
    const color = this.petColor(mood);
    this.drawEar(ctx, -20, -32, -20, color, t);
    this.drawEar(ctx, 20, -32, 20, color, t);

    // Eyes
    const blink = Math.sin(t * 3.7) > 0.92;
    this.drawEye(ctx, -14, -2, blink, mood);
    this.drawEye(ctx, 14, -2, blink, mood);

    // Mouth
    this.drawMouth(ctx, 0, 16, mood, t);

    // Blush
    ctx.fillStyle = 'rgba(255,140,140,0.25)';
    ctx.beginPath(); ctx.ellipse(-19, 8, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(19, 8, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
  }

  drawEar(ctx, x, y, rotation, color, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation * Math.PI / 180);
    const earWobble = Math.sin(t * 2 + rotation) * 2;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.quadraticCurveTo(-10, -16 + earWobble, -2, -22 + earWobble);
    ctx.quadraticCurveTo(4, -16 + earWobble, 8, 0);
    ctx.closePath();
    ctx.fill();
    // Inner ear
    ctx.fillStyle = this.lightenColor(color, 0.3);
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.quadraticCurveTo(-6, -12 + earWobble, 0, -16 + earWobble);
    ctx.quadraticCurveTo(4, -12 + earWobble, 4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawEye(ctx, x, y, blink, mood) {
    if (blink) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y); ctx.stroke();
      ctx.lineWidth = 1;
    } else {
      // White
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
      // Iris
      ctx.fillStyle = '#1a1a2e';
      ctx.beginPath(); ctx.arc(x + 1, y + 1, 4.5, 0, Math.PI * 2); ctx.fill();
      // Highlight
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x - 1.5, y - 2, 2.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 2.5, y + 0.5, 1, 0, Math.PI * 2); ctx.fill();
    }
  }

  drawMouth(ctx, x, y, mood, t) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'happy') {
      const smileT = Math.sin(t * 2.5) * 1;
      ctx.arc(x, y - 2 + smileT, 5, 0.15, Math.PI - 0.15);
    } else if (mood === 'angry') {
      ctx.arc(x, y + 3, 4, Math.PI + 0.4, -0.4);
    } else if (mood === 'sad') {
      ctx.arc(x, y + 5, 4, 0.6, Math.PI - 0.6);
    } else {
      ctx.moveTo(x - 3, y + 1); ctx.lineTo(x + 3, y + 1);
    }
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  // ==================== EAT ====================
  drawEat(ctx, mood, t) {
    this.fillBody(ctx, 'happy', t);
    const color = this.petColor('happy');
    this.drawEar(ctx, -20, -32, -20, color, t);
    this.drawEar(ctx, 20, -32, 20, color, t);

    // Floating food
    const foodWave = Math.sin(t * 3) * 4;
    const fx = 18, fy = -38 + foodWave;
    ctx.fillStyle = '#FFD54F';
    ctx.beginPath(); ctx.arc(fx, fy, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FF8F00';
    ctx.beginPath(); ctx.arc(fx - 2, fy - 2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(fx + 3, fy + 1, 1.2, 0, Math.PI * 2); ctx.fill();

    // Squint eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-13, -3, 3.5, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(13, -3, 3.5, Math.PI, 0); ctx.fill();

    // Chew
    ctx.fillStyle = '#FF5252';
    const chew = Math.sin(t * 8) > 0 ? 5 : 3;
    ctx.beginPath(); ctx.arc(0, 14, chew, 0, Math.PI * 2); ctx.fill();

    // Particles
    if (Math.random() < 0.3) this.spawnParticle(fx, fy, 'rgba(255,215,0,1)');
  }

  // ==================== PLAY ====================
  drawPlay(ctx, mood, t) {
    const jumpCycle = Math.sin(t * 5);
    const jumpY = Math.abs(jumpCycle) < 0.3 ? -22 * (1 - Math.abs(jumpCycle) / 0.3) : 0;
    const squish = jumpY < -5 ? 0.88 : 1.08;

    ctx.save();
    ctx.translate(0, jumpY);
    ctx.scale(1 / squish, squish);

    this.fillBody(ctx, 'happy', t);
    const color = this.petColor('happy');

    // Floppy ears
    ctx.save();
    ctx.translate(-20, -34); ctx.rotate((-15 + Math.sin(t * 6) * 15) * Math.PI / 180);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-10, -20, 0, -24); ctx.quadraticCurveTo(6, -20, 6, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(20, -34); ctx.rotate((15 + Math.sin(t * 6 + 1) * 15) * Math.PI / 180);
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-10, -20, 0, -24); ctx.quadraticCurveTo(6, -20, 6, 0); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Big excited eyes
    this.drawEye(ctx, -16, -4, false, 'happy');
    this.drawEye(ctx, 16, -4, false, 'happy');

    // Big smile
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 1, 8, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.lineWidth = 1;

    ctx.restore();

    // Confetti
    if (jumpY < -10 && Math.random() < 0.5) {
      for (let i = 0; i < 4; i++) {
        this.spawnParticle(0, 0, `rgba(${[255,180,100][i%3]},${[180,255,200][i%3]},${[100,200,255][i%3]},1)`);
      }
    }
    // Trails
    if (Math.abs(jumpY) > 8) this.spawnTrail(0, 30);
  }

  // ==================== SLEEP ====================
  drawSleep(ctx, mood, t) {
    const breath = 1 + Math.sin(t * 1.8) * 0.03;

    ctx.save();
    ctx.translate(0, 22);
    ctx.scale(breath, breath);

    const color = '#7C6FF7';
    // Flatter body
    const baseR = 38;
    const points = 8;
    ctx.beginPath();
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const wave = Math.sin(angle * 2 + t * 1.2) * 2 + Math.cos(angle * 3 + t) * 1.5;
      const r = baseR + wave;
      const x = Math.cos(angle) * r * 1.3;
      const y = Math.sin(angle) * r * 0.7;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    const grad = ctx.createRadialGradient(-5, -5, 3, 0, 0, 45);
    grad.addColorStop(0, this.lightenColor(color, 0.3));
    grad.addColorStop(1, this.darkenColor(color, 0.15));
    ctx.fillStyle = grad;
    ctx.fill();

    // Droopy ears
    ctx.fillStyle = color;
    this.rrect(ctx, -34, -8, 14, 16, 6);
    this.rrect(ctx, 20, -8, 14, 16, 6);

    // Closed eyes
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(-12, 5, 5, Math.PI + 0.3, -0.3); ctx.stroke();
    ctx.beginPath(); ctx.arc(12, 5, 5, Math.PI + 0.3, -0.3); ctx.stroke();
    ctx.lineWidth = 1;

    ctx.restore();

    // Z's
    ctx.fillStyle = 'rgba(200,180,255,0.9)';
    ctx.font = '500 14px "Google Sans", Roboto, sans-serif';
    const zPhase = t * 3;
    if (zPhase % 1.5 > 0) ctx.fillText('z', 35, -20);
    if (zPhase % 1.5 > 0.5) ctx.fillText('Z', 46, -32);
    if (zPhase % 1.5 > 1.0) ctx.fillText('Z', 56, -44);
  }

  // ==================== HUG ====================
  drawHug(ctx, mood, t) {
    const stretchY = 1.3 + Math.sin(t * 3) * 0.05;
    const stretchX = 0.85;

    ctx.save();
    ctx.scale(stretchX, stretchY);

    const color = this.petColor('happy');
    this.fillBody(ctx, 'happy', t);

    // Arms up
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(-28, -30, 7, 14, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(28, -30, 7, 14, 0.5, 0, Math.PI * 2); ctx.fill();

    // Happy arcs eyes
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(-14, -6, 6, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(14, -6, 6, Math.PI, 0); ctx.stroke();
    ctx.lineWidth = 1;

    // Wide smile
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 4, 9, 0.1, Math.PI - 0.1); ctx.stroke();
    ctx.lineWidth = 1;

    ctx.restore();
  }

  // ==================== TICKLE ====================
  drawTickle(ctx, mood, t) {
    const shakeX = Math.sin(t * 12) * 8;
    const squish = Math.sin(t * 8) > 0 ? 0.9 : 1.1;

    ctx.save();
    ctx.translate(shakeX, 0);
    ctx.scale(squish, 2 - squish);

    const color = this.petColor('happy');
    this.fillBody(ctx, 'happy', t);

    // Flailing ears
    ctx.fillStyle = color;
    ctx.save();
    ctx.translate(-20, -34); ctx.rotate((-30 + Math.sin(t * 10) * 20) * Math.PI / 180);
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-10, -20, 0, -24); ctx.quadraticCurveTo(6, -20, 6, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(20, -34); ctx.rotate((30 + Math.sin(t * 10 + 1) * 20) * Math.PI / 180);
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-10, -20, 0, -24); ctx.quadraticCurveTo(6, -20, 6, 0); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Squeezed eyes
    ctx.fillStyle = '#fff';
    ctx.fillRect(-17, -8, 7, 3);
    ctx.fillRect(10, -8, 7, 3);
    // Laugh tears
    ctx.fillStyle = 'rgba(150,220,255,0.8)';
    ctx.beginPath(); ctx.arc(-18, 2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, 2, 1.5, 0, Math.PI * 2); ctx.fill();

    // Wide laughing mouth
    ctx.fillStyle = '#1a1a2e';
    ctx.beginPath(); ctx.ellipse(0, 8, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FF5252';
    ctx.beginPath(); ctx.ellipse(0, 5, 5, 3, 0, 0, Math.PI); ctx.fill();

    ctx.restore();

    // Confetti burst
    if (Math.random() < 0.6) {
      for (let i = 0; i < 3; i++) {
        this.spawnParticle(shakeX, 0, `rgba(${[255,200,100][i%3]},${[150,255,200][i%3]},${[100,150,255][i%3]},1)`);
      }
    }
  }

  // ==================== COMFORT ====================
  drawComfort(ctx, mood, t) {
    const scale = 1.05 + Math.sin(t * 1.5) * 0.02;
    ctx.save();
    ctx.scale(scale, scale);

    // Color transition: from sad/angry toward happy
    const sadColor = mood === 'angry' ? 'rgb(255,82,82)' : 'rgb(158,158,255)';
    const happyColor = 'rgb(255,193,7)';
    const progress = Math.min(1, (Date.now() - this.pet.stateUntil + 2500) / 2000); // 0→1 over 2s
    const color = this.lerpColor(sadColor, happyColor, progress);

    // Simpler blob body with custom color
    const baseR = 44;
    const points = 8;
    ctx.beginPath();
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const wave = Math.sin(angle * 2 + t * 1.2) * 2 + Math.cos(t * 0.8 + i) * 1.5;
      const r = baseR + wave;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r * 1.15;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    const grad = ctx.createRadialGradient(-5, -8, 3, 0, 0, 50);
    grad.addColorStop(0, this.lightenColor(color, 0.3));
    grad.addColorStop(1, this.darkenColor(color, 0.1));
    ctx.fillStyle = grad;
    ctx.fill();

    // Ears slowly perking up
    const earAngle = -20 + progress * 20;
    ctx.fillStyle = color;
    this.drawEar(ctx, -20, -32, earAngle, color, t);
    this.drawEar(ctx, 20, -32, -earAngle, color, t);

    // Relaxed half-closed eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(-14, -2, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(14, -2, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1a2e';
    ctx.beginPath(); ctx.arc(-13, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(13, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(-15, -3, 1.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, -3, 1.2, 0, Math.PI * 2); ctx.fill();

    // Gentle smile
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 12, 5, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.lineWidth = 1;

    ctx.restore();
  }

  // ==================== PET HEAD ====================
  drawPetHead(ctx, mood, t) {
    ctx.save();
    ctx.rotate(Math.sin(t * 2) * 0.03);

    this.fillBody(ctx, mood, t);
    const color = this.petColor(mood);

    // Perked ears
    this.drawEar(ctx, -20, -32, -25, color, t);
    this.drawEar(ctx, 20, -32, 25, color, t);

    // Content eyes (n n squint)
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(-14, -4, 6, Math.PI + 0.3, 0); ctx.stroke();
    ctx.beginPath(); ctx.arc(14, -4, 6, Math.PI + 0.3, 0); ctx.stroke();
    ctx.lineWidth = 1;

    // Small happy mouth
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 14, 4, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.lineWidth = 1;

    // Deeper blush
    ctx.fillStyle = 'rgba(255,140,140,0.35)';
    ctx.beginPath(); ctx.ellipse(-19, 8, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(19, 8, 8, 5, 0, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  // ==================== PET BELLY ====================
  drawPetBelly(ctx, mood, t) {
    const flinch = Math.min(1, Math.max(0, (Date.now() - this.pet.stateUntil + 2000) / 200));
    const squishX = 1 + (1 - flinch) * 0.12;
    const squishY = 1 - (1 - flinch) * 0.1;
    const squirm = Math.sin(t * 4) * (1 - flinch) * 4;

    ctx.save();
    ctx.translate(squirm, 0);
    ctx.scale(squishX, squishY);

    this.fillBody(ctx, mood, t);
    const color = this.petColor(mood);

    this.drawEar(ctx, -20, -32, -18, color, t);
    this.drawEar(ctx, 20, -32, 18, color, t);

    // Eyes looking away (pupils shifted right)
    const blink = Math.sin(t * 4.5) > 0.92;
    this.drawEye(ctx, -14, -2, blink, mood);
    // Right eye pupil shifted further
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(14, -2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1a2e';
    ctx.beginPath(); ctx.arc(18, 0, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(16, -3, 2, 0, Math.PI * 2); ctx.fill();

    // Wavy uncertain mouth
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, 13);
    ctx.quadraticCurveTo(-2, 15 + Math.sin(t * 6) * 1.5, 0, 13);
    ctx.quadraticCurveTo(2, 11 - Math.sin(t * 6) * 1.5, 4, 13);
    ctx.stroke();
    ctx.lineWidth = 1;

    // Deeper blush
    ctx.fillStyle = 'rgba(255,140,140,0.35)';
    ctx.beginPath(); ctx.ellipse(-19, 8, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(19, 8, 8, 5, 0, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
  }

  // ==================== TEARS ====================
  drawTears(ctx, mood, t) {
    const intensity = mood === 'angry' ? 0.5 : 1;
    for (let side = -1; side <= 1; side += 2) {
      const tx = side * 12;
      // Tear drop shape
      const dropY = 6 + Math.sin(t * 1.5 + side) * 2;
      const dropR = 2.5 * intensity;
      ctx.fillStyle = 'rgba(120,180,255,0.7)';
      ctx.beginPath();
      ctx.moveTo(tx, dropY + 8 * intensity);
      ctx.bezierCurveTo(tx - dropR, dropY + 4 * intensity, tx - dropR, dropY, tx, dropY - dropR);
      ctx.bezierCurveTo(tx + dropR, dropY, tx + dropR, dropY + 4 * intensity, tx, dropY + 8 * intensity);
      ctx.fill();
    }
  }

  // ==================== SCREEN POSITION ====================
  getPetScreenPosition() {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2 + this.offsetX,
      y: rect.top + rect.height * 0.48 + this.offsetY
    };
  }
  rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
    ctx.fill();
  }

  petColor(mood) {
    switch (mood) {
      case 'happy':   return 'rgb(255,193,7)';
      case 'neutral': return 'rgb(100,200,255)';
      case 'sad':     return 'rgb(158,158,255)';
      case 'angry':   return 'rgb(255,82,82)';
      default:        return 'rgb(255,193,7)';
    }
  }

  glowColor(mood) {
    switch (mood) {
      case 'happy':   return 'rgb(255,193,7)';
      case 'neutral': return 'rgb(100,200,255)';
      case 'sad':     return 'rgb(158,158,255)';
      case 'angry':   return 'rgb(255,82,82)';
      default:        return 'rgb(255,193,7)';
    }
  }

  lerpColor(a, b, t) {
    const m1 = a.match(/[\d.]+/g);
    const m2 = b.match(/[\d.]+/g);
    if (!m1 || !m2) return b;
    const r = Math.round(+m1[0] + (+m2[0] - +m1[0]) * Math.max(0, Math.min(1, t)));
    const g = Math.round(+m1[1] + (+m2[1] - +m1[1]) * Math.max(0, Math.min(1, t)));
    const bv = Math.round(+m1[2] + (+m2[2] - +m1[2]) * Math.max(0, Math.min(1, t)));
    return `rgb(${r},${g},${bv})`;
  }

  lightenColor(rgb, amount) {
    const m = rgb.match(/[\d.]+/g);
    if (!m) return rgb;
    const r = Math.min(255, +m[0] + 255 * amount);
    const g = Math.min(255, +m[1] + 255 * amount);
    const b = Math.min(255, +m[2] + 255 * amount);
    return `rgb(${r},${g},${b})`;
  }

  darkenColor(rgb, amount) {
    const m = rgb.match(/[\d.]+/g);
    if (!m) return rgb;
    const r = Math.max(0, +m[0] * (1 - amount));
    const g = Math.max(0, +m[1] * (1 - amount));
    const b = Math.max(0, +m[2] * (1 - amount));
    return `rgb(${r},${g},${b})`;
  }
}
