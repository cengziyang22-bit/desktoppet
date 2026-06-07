const PetStorage = {
  KEY: 'desktop_pet_data',

  save(pet, spirituality) {
    const data = {
      name: pet.name,
      birthday: pet.birthday,
      lastMeal: pet.lastMeal,
      lastPlay: pet.lastPlay,
      lastSleep: pet.lastSleep,
      totalMeals: pet.totalMeals,
      totalPlays: pet.totalPlays,
      lastSaveTime: Date.now(),
      lastComfort: spirituality?.lastComfort || 0,
      totalComforts: spirituality?.totalComforts || 0,
      connectionLevel: spirituality?.connectionPercent ?? 10,
      lastDecay: spirituality?._lastDecay || Date.now()
    };
    localStorage.setItem(this.KEY, JSON.stringify(data));
    console.log('[Storage] Saved:', data);
  },

  load() {
    const raw = localStorage.getItem(this.KEY);
    if (!raw) {
      console.log('[Storage] No saved data, fresh start');
      return null;
    }
    try {
      const data = JSON.parse(raw);
      console.log('[Storage] Loaded:', data);
      // Recalculate time-since-last-save offset
      const elapsed = Date.now() - (data.lastSaveTime || data.birthday);
      if (data.lastMeal) data.lastMeal += elapsed;
      if (data.lastPlay) data.lastPlay += elapsed;
      if (data.lastSleep) data.lastSleep += elapsed;
      return data;
    } catch (e) {
      console.error('[Storage] Parse error:', e);
      return null;
    }
  },

  reset() {
    localStorage.removeItem(this.KEY);
    console.log('[Storage] Reset');
  }
};
