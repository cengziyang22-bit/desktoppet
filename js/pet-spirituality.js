const SPIRIT_GAINS = {
  feed: 2,
  play: 3,
  pet: 1,
  hug: 5,
  tickle: 2,
  comfort: 10
};

const SPIRIT_TIERS = [
  { max: 24, label: 'distant',  name: '陌生' },
  { max: 49, label: 'friendly', name: '友好' },
  { max: 74, label: 'close',    name: '亲密' },
  { max: 100, label: 'devoted', name: '依赖' }
];

class PetSpirituality {
  constructor(savedData) {
    const now = Date.now();
    this.lastComfort = savedData?.lastComfort || 0;
    this.totalComforts = savedData?.totalComforts || 0;
    this._connection = savedData?.connectionLevel || 10;
    this._lastDecay = savedData?.lastDecay || now;

    // Apply decay for offline time
    const elapsed = now - this._lastDecay;
    const decayTicks = Math.floor(elapsed / (30 * 60 * 1000));
    this._connection = Math.max(0, this._connection - decayTicks);
    this._lastDecay = now;
  }

  get connectionPercent() {
    return Math.max(0, Math.min(100, this._connection));
  }

  get connectionTier() {
    for (const tier of SPIRIT_TIERS) {
      if (this._connection <= tier.max) return tier.label;
    }
    return 'devoted';
  }

  get connectionTierName() {
    for (const tier of SPIRIT_TIERS) {
      if (this._connection <= tier.max) return tier.name;
    }
    return '依赖';
  }

  applyDecay() {
    const now = Date.now();
    if (now - this._lastDecay > 30 * 60 * 1000) {
      const ticks = Math.floor((now - this._lastDecay) / (30 * 60 * 1000));
      this._connection = Math.max(0, this._connection - ticks);
      this._lastDecay = now;
    }
  }

  recordInteraction(type) {
    const gain = SPIRIT_GAINS[type] || 1;
    this._connection = Math.min(100, this._connection + gain);
    this.applyDecay();
  }

  applyComfort(pet) {
    if (pet.moodLevel === 'danger') {
      pet.lastPlay = Date.now();
      this._connection = Math.min(100, this._connection + SPIRIT_GAINS.comfort);
      this.lastComfort = Date.now();
      this.totalComforts++;
      pet.comfort();
      return { effective: true, message: 'comfort_danger' };
    }
    if (pet.moodLevel === 'warning') {
      pet.lastPlay = Date.now();
      this._connection = Math.min(100, this._connection + 5);
      this.lastComfort = Date.now();
      this.totalComforts++;
      pet.comfort();
      return { effective: true, message: 'comfort_warning' };
    }
    // mood is GOOD — modest boost (small leftover effect)
    pet.lastPlay = Date.now() - 15 * 60 * 1000;
    this._connection = Math.min(100, this._connection + 2);
    return { effective: true, message: 'comfort_good' };
  }
}
