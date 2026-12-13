// Relics: passive treasures from elites, shops and events. combat.js and
// main.js check `hasRelic(state, id)` at the moment each effect fires.

window.EW = window.EW || {};
(() => {
const EW = window.EW;
const RELIC_DEFS = {
  brass_wick: { name: "Brass Wick", icon: "🕯", text: "Gain 1 extra Energy on the first turn of each combat." },
  salt_charm: { name: "Salt Charm", icon: "🧂", text: "Heal 6 HP after every combat." },
  iron_bell: { name: "Iron Bell", icon: "🔔", text: "Start each combat with 10 Block." },
  gull_feather: { name: "Gull Feather", icon: "🪶", text: "Draw 2 extra cards on the first turn of each combat." },
  ember_heart: { name: "Ember Heart", icon: "❤", text: "Start each combat with 1 Might." },
  wax_seal: { name: "Wax Seal", icon: "🟠", text: "Keep half your Block between turns." },
  tide_coin: { name: "Tide Coin", icon: "🪙", text: "Gain 30% more gold from combat." },
  thorn_coral: { name: "Thorn Coral", icon: "🪸", text: "Start each combat with 2 Thorns." },
  spare_oil: { name: "Spare Oil", icon: "🛢", text: "Rest sites heal 50% more. Shop prices are 20% lower." },
  storm_glass: { name: "Storm Glass", icon: "🔮", text: "Your first Attack each combat deals 8 extra damage." },
  drowned_key: { name: "Drowned Key", icon: "🗝", text: "Card rewards offer 4 choices instead of 3." },
  lantern_oil: { name: "Lantern Oil", icon: "🏮", text: "On pickup: +10 Max HP and heal 10." },
};

function hasRelic(state, id) {
  return state.relics.includes(id);
}

function unownedRelics(state) {
  return Object.keys(RELIC_DEFS).filter((id) => !state.relics.includes(id));
}
EW.RELIC_DEFS = RELIC_DEFS;
EW.hasRelic = hasRelic;
EW.unownedRelics = unownedRelics;
})();
