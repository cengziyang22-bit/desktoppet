class App {
  constructor() {
    this.pet = null;
    this.view = null;
    this.bg = null;
    this.spirituality = null;
    this.interaction = null;
    this.dialogue = null;
    this.animFrameId = null;
    this.saveInterval = null;
    this.nextChatterAt = 0;
  }

  init() {
    const saved = PetStorage.load();
    this.pet = new PetModel(saved);
    this.spirituality = new PetSpirituality(saved);

    // Background canvas (stars, aurora)
    const bgCanvas = document.getElementById('bg-canvas');
    this.bg = new BgView(bgCanvas);

    // Pet canvas
    const petCanvas = document.getElementById('pet-canvas');
    this.view = new PetView(petCanvas, this.pet);

    // Dialogue system
    const bubble = document.getElementById('speech-bubble');
    this.dialogue = new PetDialogue(bubble);

    // Gesture interaction (replaces old tap)
    this.interaction = new PetInteraction(petCanvas, this.view);
    this.interaction.setCallbacks({
      onTapBodyPart: (part) => this.handlePetPartTap(part),
      onSwipe:       (dir)  => this.handleSwipe(dir),
      onLongPress:   ()     => this.handleHug(),
      onRapidTap:    (part) => this.handleTickle(part)
    });

    this.bindButtons();

    this.loop = this.loop.bind(this);
    this.animFrameId = requestAnimationFrame(this.loop);

    this.saveInterval = setInterval(() => this.save(), 10000);
    window.addEventListener('beforeunload', () => this.save());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.save();
    });

    this.updateUI();
    this.nextChatterAt = Date.now() + 20000; // delay first idle chatter
    const greetLine = this.dialogue.timeOfDayLine(this.pet);
    this.showBubble(greetLine);
    this.dialogue.speak(greetLine);
  }

  loop(timestamp) {
    this.bg.draw(timestamp);
    this.view.draw(timestamp);
    this.updateUI();
    this.checkNotify();

    // Idle chatter
    const now = Date.now();
    if (this.pet.currentState === 'idle' && now > this.nextChatterAt) {
      const line = this.dialogue.getLine('idle', this.pet);
      this.showBubble(line, 4000);
      this.dialogue.speak(line);
      this.nextChatterAt = now + 15000 + Math.random() * 15000;
    }

    this.animFrameId = requestAnimationFrame(this.loop);
  }

  feed() {
    this.pet.feed();
    this.view.triggerBounce();
    this.spirituality.recordInteraction('feed');
    this.save();
    const line = this.dialogue.getLine('feed', this.pet);
    this.showBubble(line);
    this.dialogue.speak(line);
  }

  play() {
    this.pet.play();
    this.view.triggerBounce();
    this.spirituality.recordInteraction('play');
    this.save();
    const line = this.dialogue.getLine('play', this.pet);
    this.showBubble(line);
    this.dialogue.speak(line);
  }

  sleepNow() {
    this.pet.sleep();
    this.save();
    this.showBubble('晚安... zzz');
    this.dialogue.speak('晚安...');
  }

  rename() {
    const name = prompt('给你的宠物起个新名字：', this.pet.name);
    if (name && name.trim()) {
      this.pet.name = name.trim();
      this.save();
      this.showBubble('我叫 ' + this.pet.name + ' ！请多关照~');
    }
  }

  resetData() {
    if (confirm('确定要重置所有数据吗？')) {
      PetStorage.reset();
      location.reload();
    }
  }

  // --- Pet interaction handlers ---
  handlePetPartTap(part) {
    this.view.triggerBounce();
    this.spirituality.recordInteraction('pet');

    // Auto-comfort when pet is distressed
    if (this.pet.moodLevel === 'danger' || this.pet.moodLevel === 'warning') {
      this.spirituality.applyComfort(this.pet);
      const line = this.dialogue.getLine('comfort', this.pet);
      this.showBubble(line);
      this.dialogue.speak(line);
    } else {
      this.pet.petBodyPart(part);
      const contextMap = {
        head: 'petHead', leftCheek: 'petHead', rightCheek: 'petHead',
        belly: 'petBelly', body: 'petHead'
      };
      const context = contextMap[part] || 'petHead';
      const line = this.dialogue.getLine(context, this.pet);
      this.showBubble(line);
      this.dialogue.speak(line);
    }
    this.save();
  }

  handleSwipe(direction) {
    if (direction === 'up') {
      this.handleHug();
    } else if (direction === 'left' || direction === 'right') {
      this.view.offsetVelX = direction === 'left' ? -10 : 10;
      this.view.triggerBounce();
    }
  }

  handleHug() {
    this.pet.hug();
    this.spirituality.recordInteraction('hug');
    const line = this.dialogue.getLine('hug', this.pet);
    this.showBubble(line);
    this.dialogue.speak(line);
    this.save();
  }

  handleTickle(part) {
    if (part !== 'belly') {
      this.handlePetPartTap(part);
      return;
    }
    this.pet.tickle();
    this.spirituality.recordInteraction('tickle');
    const line = this.dialogue.getLine('tickle', this.pet);
    this.showBubble(line);
    this.dialogue.speak(line);
    this.save();
  }

  // --- Buttons ---
  bindButtons() {
    document.getElementById('btn-feed').addEventListener('click', () => this.feed());
    document.getElementById('btn-play').addEventListener('click', () => this.play());
    document.getElementById('btn-sleep').addEventListener('click', () => this.sleepNow());
    document.getElementById('btn-rename').addEventListener('click', () => this.rename());
    document.getElementById('btn-reset').addEventListener('click', () => this.resetData());
    const btnTts = document.getElementById('btn-tts');
    if (btnTts) {
      btnTts.addEventListener('click', () => {
        const enabled = this.dialogue.toggleTTS();
        btnTts.textContent = enabled ? '🔊' : '🔇';
        btnTts.classList.toggle('active', enabled);
      });
    }
  }

  updateUI() {
    const setBar = (id, percent, level) => {
      const bar = document.getElementById(id);
      bar.style.width = Math.max(0, Math.min(100, percent)) + '%';
      bar.className = 'bar-fill ' + level;
    };
    setBar('hunger-bar', this.pet.hungerPercent, this.pet.hungerLevel);
    setBar('mood-bar', this.pet.moodPercent, this.pet.moodLevel);
    setBar('energy-bar', this.pet.energyPercent, this.pet.energyLevel);

    document.getElementById('pet-name').textContent = this.pet.name;
    document.getElementById('pet-age').textContent = this.pet.ageString;

    const moodEmoji = { happy: '😊', neutral: '😐', sad: '😢', angry: '😡' };
    document.getElementById('mood-emoji').textContent = moodEmoji[this.pet.overallMood] || '😊';

    // Distress indicator on pet stage
    const stage = document.querySelector('.pet-stage');
    if (this.pet.overallMood === 'angry' || this.pet.overallMood === 'sad') {
      stage.classList.add('distressed');
    } else {
      stage.classList.remove('distressed');
    }
  }

  checkNotify() {
    const now = Date.now();
    if (this.pet.overallMood === 'angry' && (!this._lastComplaintTime || now - this._lastComplaintTime > 30000)) {
      this._lastComplaintTime = now;
      const line = this.dialogue.getComplaintLine(this.pet);
      if (line) {
        this.showBubble(line, 4000);
        this.dialogue.speak(line);
      }
    }

    if (Notification.permission !== 'granted') return;
    if (this.lastNotify && now - this.lastNotify < 10 * 60000) return;

    const dangers = [];
    if (this.pet.hungerLevel === 'danger') dangers.push('好饿');
    if (this.pet.moodLevel === 'danger') dangers.push('想玩');
    if (this.pet.energyLevel === 'danger') dangers.push('好困');

    if (dangers.length >= 1) {
      this.lastNotify = now;
      new Notification(this.pet.name + ' 需要你！', {
        body: '快回来：' + dangers.join('，') + '！',
        icon: '/assets/icon-192.png',
        tag: 'pet-needs'
      });
    }
  }

  save() {
    PetStorage.save(this.pet, this.spirituality);
  }

  showBubble(msg, duration = 3000) {
    const pos = this.view ? this.view.getPetScreenPosition() : null;
    this.dialogue.show(msg, duration, pos);
  }

  requestNotification() {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

window.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.init();
  window.__app = app;
  document.addEventListener('click', function once() {
    app.requestNotification();
  }, { once: true });
});
