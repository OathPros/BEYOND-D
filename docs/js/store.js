"use strict";

// localStorage persistence: profile + adventure library.

const Store = {
  PROFILE_KEY: "beyondd:profile",
  LIB_KEY: "beyondd:adventures",

  getProfile() {
    try {
      return JSON.parse(localStorage.getItem(this.PROFILE_KEY));
    } catch {
      return null;
    }
  },

  saveProfile(profile) {
    localStorage.setItem(this.PROFILE_KEY, JSON.stringify(profile));
  },

  getAdventures() {
    try {
      return JSON.parse(localStorage.getItem(this.LIB_KEY)) || [];
    } catch {
      return [];
    }
  },

  _saveAll(list) {
    localStorage.setItem(this.LIB_KEY, JSON.stringify(list));
  },

  getAdventure(id) {
    return this.getAdventures().find((a) => a.id === id) || null;
  },

  addAdventure(adv) {
    const list = this.getAdventures().filter((a) => a.id !== adv.id);
    list.unshift(adv);
    this._saveAll(list);
  },

  deleteAdventure(id) {
    this._saveAll(this.getAdventures().filter((a) => a.id !== id));
  },

  exportAdventure(id) {
    const adv = this.getAdventure(id);
    if (!adv) return;
    const blob = new Blob([JSON.stringify(adv, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${adv.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
