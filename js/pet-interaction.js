class PetInteraction {
  constructor(canvas, petView) {
    this.canvas = canvas;
    this.petView = petView;

    // Gesture tracking
    this._startX = 0;
    this._startY = 0;
    this._startTime = 0;
    this._longPressTimer = null;
    this._tapCount = 0;
    this._lastTapTime = 0;
    this._lastTapPart = null;
    this._rapidResetTimer = null;

    // Callbacks
    this.onTapBodyPart = null;
    this.onSwipe = null;
    this.onLongPress = null;
    this.onRapidTap = null;

    this._bindMouse();
    this._bindTouch();
  }

  setCallbacks(callbacks) {
    if (callbacks.onTapBodyPart) this.onTapBodyPart = callbacks.onTapBodyPart;
    if (callbacks.onSwipe) this.onSwipe = callbacks.onSwipe;
    if (callbacks.onLongPress) this.onLongPress = callbacks.onLongPress;
    if (callbacks.onRapidTap) this.onRapidTap = callbacks.onRapidTap;
  }

  // --- Body part hit testing ---
  getBodyPartAt(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const clickX = clientX - rect.left;
    const clickY = clientY - rect.top;

    // Transform to pet-local coordinates
    const cx = this.petView.W / 2 + this.petView.offsetX;
    const cy = this.petView.H * 0.48 + this.petView.offsetY;
    const localX = (clickX - cx) / this.petView.scale;
    const localY = (clickY - cy) / this.petView.scale;
    const dist = Math.sqrt(localX * localX + localY * localY);

    if (dist > 150) return null; // outside pet (scaled for image)

    if (localY < -40 && Math.abs(localX) < 60) return 'head';
    if (Math.abs(localX) < 75 && Math.abs(localY) < 30) return 'belly';
    if (localX < -30 && Math.abs(localY + 8) < 38) return 'leftCheek';
    if (localX > 30 && Math.abs(localY + 8) < 38) return 'rightCheek';
    if (dist < 120) return 'body';
    return null;
  }

  // --- Mouse handling ---
  _bindMouse() {
    this.canvas.addEventListener('mousedown', (e) => this._onStart(e.clientX, e.clientY));
    this.canvas.addEventListener('mousemove', (e) => this._onMove(e.clientX, e.clientY));
    this.canvas.addEventListener('mouseup', (e) => this._onEnd(e.clientX, e.clientY));
    this.canvas.addEventListener('mouseleave', () => this._cancelGesture());
  }

  // --- Touch handling ---
  _bindTouch() {
    this.canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.touches[0];
      this._onStart(t.clientX, t.clientY);
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const t = e.touches[0];
      this._onMove(t.clientX, t.clientY);
    }, { passive: false });

    this.canvas.addEventListener('touchend', (e) => {
      const t = e.changedTouches[0];
      this._onEnd(t.clientX, t.clientY);
    });

    this.canvas.addEventListener('touchcancel', () => this._cancelGesture());
  }

  _onStart(x, y) {
    this._startX = x;
    this._startY = y;
    this._startTime = Date.now();
    this._longPressTriggered = false;

    this._longPressTimer = setTimeout(() => {
      this._longPressTriggered = true;
      if (this.onLongPress) this.onLongPress();
    }, 500);
  }

  _onMove(x, y) {
    const dx = Math.abs(x - this._startX);
    const dy = Math.abs(y - this._startY);
    if (dx > 10 || dy > 10) {
      clearTimeout(this._longPressTimer);
    }
  }

  _onEnd(x, y) {
    clearTimeout(this._longPressTimer);
    if (this._longPressTriggered) return;

    const dx = x - this._startX;
    const dy = y - this._startY;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);
    const elapsed = Date.now() - this._startTime;

    // Swipe if movement > 30px
    if (Math.max(absDx, absDy) > 30) {
      if (absDy > absDx) {
        if (this.onSwipe) this.onSwipe(dy < 0 ? 'up' : 'down');
      } else {
        if (this.onSwipe) this.onSwipe(dx < 0 ? 'left' : 'right');
      }
      return;
    }

    // Tap
    const part = this.getBodyPartAt(x, y);
    if (!part) return;

    // Rapid tap detection (belly only, within 600ms, >= 3 taps)
    const now = Date.now();
    if (now - this._lastTapTime < 600 && this._lastTapPart === 'belly' && part === 'belly') {
      this._tapCount++;
    } else {
      this._tapCount = 1;
    }
    this._lastTapTime = now;
    this._lastTapPart = part;

    clearTimeout(this._rapidResetTimer);
    this._rapidResetTimer = setTimeout(() => { this._tapCount = 0; }, 600);

    if (this._tapCount >= 3 && part === 'belly') {
      this._tapCount = 0;
      if (this.onRapidTap) this.onRapidTap(part);
      return;
    }

    if (this.onTapBodyPart) this.onTapBodyPart(part);
  }

  _cancelGesture() {
    clearTimeout(this._longPressTimer);
    clearTimeout(this._rapidResetTimer);
  }
}
