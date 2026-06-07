const SEC = 1000;
const MIN = 60 * SEC;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const PetState = {
  IDLE: 'idle',
  WALK: 'walk',
  EAT: 'eat',
  PLAY: 'play',
  SLEEP: 'sleep',
  HUG: 'hug',
  TICKLE: 'tickle',
  COMFORT: 'comfort',
  PET_HEAD: 'petHead',
  PET_BELLY: 'petBelly'
};

const StatusLevel = {
  GOOD: 'good',         // 0–30 min since last care
  WARNING: 'warning',   // 30–60 min
  DANGER: 'danger'      // > 60 min (or energy < 0 for sleep)
};

class PetModel {
  constructor(savedData) {
    const now = Date.now();
    this.name = savedData?.name || '小团子';
    this.birthday = savedData?.birthday || now;
    this.lastMeal = savedData?.lastMeal || now;
    this.lastPlay = savedData?.lastPlay || now;
    this.lastSleep = savedData?.lastSleep || now;
    this.totalMeals = savedData?.totalMeals || 0;
    this.totalPlays = savedData?.totalPlays || 0;
    this.currentState = PetState.IDLE;
    this.stateUntil = 0;
  }

  // --- Status calculations ---
  timeSince(timestamp) {
    return Date.now() - timestamp;
  }

  get hungerLevel() {
    const t = this.timeSince(this.lastMeal);
    if (t < 30 * MIN) return StatusLevel.GOOD;
    if (t < 60 * MIN) return StatusLevel.WARNING;
    return StatusLevel.DANGER;
  }

  get hungerPercent() {
    const t = this.timeSince(this.lastMeal);
    return Math.max(0, Math.min(100, Math.round(100 - (t / (90 * MIN)) * 100)));
  }

  get moodLevel() {
    const t = this.timeSince(this.lastPlay);
    if (t < 30 * MIN) return StatusLevel.GOOD;
    if (t < 60 * MIN) return StatusLevel.WARNING;
    return StatusLevel.DANGER;
  }

  get moodPercent() {
    const t = this.timeSince(this.lastPlay);
    return Math.max(0, Math.min(100, Math.round(100 - (t / (90 * MIN)) * 100)));
  }

  get energyLevel() {
    const t = this.timeSince(this.lastSleep);
    if (t < 4 * HOUR) return StatusLevel.GOOD;
    if (t < 8 * HOUR) return StatusLevel.WARNING;
    return StatusLevel.DANGER;
  }

  get energyPercent() {
    const t = this.timeSince(this.lastSleep);
    return Math.max(0, Math.min(100, Math.round(100 - (t / (12 * HOUR)) * 100)));
  }

  get overallMood() {
    const levels = [this.hungerLevel, this.moodLevel, this.energyLevel];
    const dangerCount = levels.filter(l => l === StatusLevel.DANGER).length;
    const warningCount = levels.filter(l => l === StatusLevel.WARNING).length;
    if (dangerCount >= 2) return 'angry';
    if (dangerCount >= 1 || warningCount >= 2) return 'sad';
    if (warningCount >= 1) return 'neutral';
    return 'happy';
  }

  get ageString() {
    const days = Math.floor(this.timeSince(this.birthday) / DAY);
    if (days === 0) {
      const hours = Math.floor(this.timeSince(this.birthday) / HOUR);
      return `${hours} 小时`;
    }
    return `${days} 天`;
  }

  // --- Actions ---
  feed() {
    this.lastMeal = Date.now();
    this.totalMeals++;
    this.queueState(PetState.EAT, 2000);
  }

  play() {
    this.lastPlay = Date.now();
    this.totalPlays++;
    this.queueState(PetState.PLAY, 2500);
  }

  sleep() {
    this.lastSleep = Date.now();
    this.queueState(PetState.SLEEP, 3000);
  }

  hug() {
    this.lastPlay = Date.now();
    this.totalPlays++;
    this.queueState(PetState.HUG, 2500);
  }

  tickle() {
    this.lastPlay = Date.now();
    this.totalPlays++;
    this.queueState(PetState.TICKLE, 3000);
  }

  comfort() {
    this.lastPlay = Date.now();
    this.queueState(PetState.COMFORT, 2500);
  }

  petBodyPart(part) {
    this.lastPlay = Date.now();
    this.totalPlays++;
    if (part === 'head' || part === 'leftCheek' || part === 'rightCheek') {
      this.queueState(PetState.PET_HEAD, 2000);
    } else if (part === 'belly') {
      this.queueState(PetState.PET_BELLY, 2000);
    } else {
      this.queueState(PetState.PET_HEAD, 1500);
    }
  }

  queueState(state, duration) {
    this.currentState = state;
    this.stateUntil = Date.now() + duration;
  }

  updateState() {
    if (this.stateUntil > Date.now()) return; // still in temporary state
    this.currentState = PetState.IDLE;
  }
}
