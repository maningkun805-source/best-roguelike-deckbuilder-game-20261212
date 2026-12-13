// The card pool: 30 original cards. Effects are plain data; combat.js interprets them.
// Fields: dmg, hits, block, draw, energy, heal, vuln (Exposed), weak (Sapped),
// poison (Brine), might, plated, thorns, aura, energyPerTurn, exhaust, bonusVuln,
// drawIfPoisoned. `up` overrides fields when the card is upgraded at a rest site.

window.EW = window.EW || {};
(() => {
const EW = window.EW;
const CARD_DEFS = {
  cinder_jab: { name: "Cinder Jab", cost: 1, type: "attack", rarity: "starter", icon: "flame",
    dmg: 6, text: "Deal 6 damage.", up: { dmg: 9, text: "Deal 9 damage." } },
  lantern_guard: { name: "Lantern Guard", cost: 1, type: "skill", rarity: "starter", icon: "lantern",
    block: 5, text: "Gain 5 Block.", up: { block: 8, text: "Gain 8 Block." } },
  oil_flask: { name: "Oil Flask", cost: 1, type: "attack", rarity: "starter", icon: "flask",
    dmg: 4, vuln: 2, text: "Deal 4 damage. Apply 2 Exposed.",
    up: { dmg: 6, vuln: 3, text: "Deal 6 damage. Apply 3 Exposed." } },
  wick_spark: { name: "Wick Spark", cost: 0, type: "attack", rarity: "common", icon: "spark",
    dmg: 3, text: "Deal 3 damage.", up: { dmg: 5, text: "Deal 5 damage." } },
  ember_arc: { name: "Ember Arc", cost: 2, type: "attack", rarity: "common", icon: "arc",
    dmg: 11, text: "Deal 11 damage.", up: { dmg: 15, text: "Deal 15 damage." } },
  sweeping_flame: { name: "Sweeping Flame", cost: 1, type: "attack", rarity: "common", icon: "wave",
    dmg: 5, target: "all", text: "Deal 5 damage to ALL enemies.",
    up: { dmg: 7, text: "Deal 7 damage to ALL enemies." } },
  glass_dagger: { name: "Glass Dagger", cost: 1, type: "attack", rarity: "common", icon: "dagger",
    dmg: 4, draw: 1, text: "Deal 4 damage. Draw 1 card.",
    up: { dmg: 7, text: "Deal 7 damage. Draw 1 card." } },
  harpoon_line: { name: "Harpoon Line", cost: 1, type: "attack", rarity: "common", icon: "harpoon",
    dmg: 7, weak: 1, text: "Deal 7 damage. Apply 1 Sapped.",
    up: { dmg: 10, weak: 2, text: "Deal 10 damage. Apply 2 Sapped." } },
  salt_rime: { name: "Salt Rime", cost: 1, type: "skill", rarity: "common", icon: "salt",
    block: 7, text: "Gain 7 Block.", up: { block: 10, text: "Gain 10 Block." } },
  tidewall: { name: "Tidewall", cost: 2, type: "skill", rarity: "common", icon: "wall",
    block: 12, text: "Gain 12 Block.", up: { block: 16, text: "Gain 16 Block." } },
  second_wind: { name: "Second Wind", cost: 1, type: "skill", rarity: "common", icon: "wind",
    draw: 2, text: "Draw 2 cards.", up: { draw: 3, text: "Draw 3 cards." } },
  flare_up: { name: "Flare Up", cost: 1, type: "skill", rarity: "uncommon", icon: "flare",
    energy: 1, draw: 1, text: "Gain 1 Energy. Draw 1 card.",
    up: { draw: 2, text: "Gain 1 Energy. Draw 2 cards." } },
  kindling: { name: "Kindling", cost: 1, type: "power", rarity: "uncommon", icon: "kindling",
    might: 2, text: "Gain 2 Might. Attacks deal +2 damage.",
    up: { might: 3, text: "Gain 3 Might. Attacks deal +3 damage." } },
  iron_wick: { name: "Iron Wick", cost: 2, type: "power", rarity: "uncommon", icon: "wick",
    plated: 4, text: "At the start of your turn, gain 4 Block.",
    up: { plated: 6, text: "At the start of your turn, gain 6 Block." } },
  brine_needle: { name: "Brine Needle", cost: 1, type: "attack", rarity: "common", icon: "needle",
    dmg: 3, poison: 4, text: "Deal 3 damage. Apply 4 Brine.",
    up: { dmg: 4, poison: 6, text: "Deal 4 damage. Apply 6 Brine." } },
  corrosive_mist: { name: "Corrosive Mist", cost: 1, type: "skill", rarity: "uncommon", icon: "mist",
    poison: 5, target: "all", text: "Apply 5 Brine to ALL enemies.",
    up: { poison: 8, text: "Apply 8 Brine to ALL enemies." } },
  anchor_drop: { name: "Anchor Drop", cost: 2, type: "attack", rarity: "uncommon", icon: "anchor",
    dmg: 14, weak: 2, text: "Deal 14 damage. Apply 2 Sapped.",
    up: { dmg: 18, text: "Deal 18 damage. Apply 2 Sapped." } },
  lantern_swing: { name: "Lantern Swing", cost: 1, type: "attack", rarity: "common", icon: "swing",
    dmg: 8, bonusVuln: 6, text: "Deal 8 damage. +6 against Exposed enemies.",
    up: { dmg: 11, text: "Deal 11 damage. +6 against Exposed enemies." } },
  mirrored_glass: { name: "Mirrored Glass", cost: 1, type: "skill", rarity: "uncommon", icon: "mirror",
    block: 6, thorns: 3, text: "Gain 6 Block and 3 Thorns this combat.",
    up: { block: 9, thorns: 4, text: "Gain 9 Block and 4 Thorns this combat." } },
  storm_lantern: { name: "Storm Lantern", cost: 2, type: "power", rarity: "rare", icon: "storm",
    aura: 3, text: "At the start of your turn, deal 3 damage to ALL enemies.",
    up: { aura: 5, text: "At the start of your turn, deal 5 damage to ALL enemies." } },
  deep_breath: { name: "Deep Breath", cost: 0, type: "skill", rarity: "uncommon", icon: "breath",
    energy: 1, exhaust: true, text: "Gain 1 Energy. Exhaust.",
    up: { draw: 1, text: "Gain 1 Energy. Draw 1 card. Exhaust." } },
  ration: { name: "Salted Ration", cost: 1, type: "skill", rarity: "common", icon: "ration",
    heal: 4, exhaust: true, text: "Heal 4 HP. Exhaust.",
    up: { heal: 7, text: "Heal 7 HP. Exhaust." } },
  fuse_chain: { name: "Fuse Chain", cost: 1, type: "attack", rarity: "uncommon", icon: "fuse",
    dmg: 3, hits: 3, text: "Deal 3 damage 3 times.",
    up: { dmg: 4, text: "Deal 4 damage 3 times." } },
  grave_salt: { name: "Grave Salt", cost: 1, type: "skill", rarity: "uncommon", icon: "grave",
    weak: 2, vuln: 1, text: "Apply 2 Sapped and 1 Exposed.",
    up: { weak: 3, vuln: 2, text: "Apply 3 Sapped and 2 Exposed." } },
  dawn_wick: { name: "Dawn Wick", cost: 2, type: "power", rarity: "rare", icon: "dawn",
    energyPerTurn: 1, text: "Gain 1 extra Energy every turn.",
    up: { cost: 1, text: "Gain 1 extra Energy every turn." } },
  undertow: { name: "Undertow", cost: 1, type: "attack", rarity: "uncommon", icon: "undertow",
    dmg: 9, drawIfPoisoned: 2, text: "Deal 9 damage. If the enemy has Brine, draw 2 cards.",
    up: { dmg: 12, text: "Deal 12 damage. If the enemy has Brine, draw 2 cards." } },
  wax_armor: { name: "Wax Armor", cost: 1, type: "skill", rarity: "common", icon: "wax",
    block: 4, thorns: 2, text: "Gain 4 Block and 2 Thorns this combat.",
    up: { block: 7, thorns: 3, text: "Gain 7 Block and 3 Thorns this combat." } },
  prism_shard: { name: "Prism Shard", cost: 1, type: "attack", rarity: "common", icon: "prism",
    dmg: 5, block: 5, text: "Deal 5 damage. Gain 5 Block.",
    up: { dmg: 8, block: 8, text: "Deal 8 damage. Gain 8 Block." } },
  scavenge: { name: "Scavenge", cost: 1, type: "skill", rarity: "uncommon", icon: "scavenge",
    draw: 2, energy: 1, exhaust: true, text: "Draw 2 cards. Gain 1 Energy. Exhaust.",
    up: { draw: 3, text: "Draw 3 cards. Gain 1 Energy. Exhaust." } },
  final_bell: { name: "The Final Bell", cost: 3, type: "attack", rarity: "rare", icon: "bell",
    dmg: 22, exhaust: true, text: "Deal 22 damage. Exhaust.",
    up: { dmg: 30, text: "Deal 30 damage. Exhaust." } },
};

let nextUid = 1;

function makeCard(id, upgraded = false) {
  return { uid: nextUid++, id, up: upgraded };
}

function cardView(card) {
  const def = CARD_DEFS[card.id];
  const view = { ...def, id: card.id, up: card.up, uid: card.uid };
  if (card.up && def.up) Object.assign(view, def.up);
  if (card.up) view.name = def.name + "+";
  view.target = def.target || (def.type === "attack" || def.vuln || def.weak ? "enemy" : "self");
  if (def.target === "all") view.target = "all";
  return view;
}

function starterDeck() {
  const ids = [
    "cinder_jab", "cinder_jab", "cinder_jab", "cinder_jab",
    "lantern_guard", "lantern_guard", "lantern_guard", "lantern_guard",
    "oil_flask", "wick_spark",
  ];
  return ids.map((id) => makeCard(id));
}

function rewardPool() {
  return Object.keys(CARD_DEFS).filter((id) => CARD_DEFS[id].rarity !== "starter");
}

function rarityWeight(id) {
  const r = CARD_DEFS[id].rarity;
  return r === "rare" ? 1 : r === "uncommon" ? 3 : 6;
}
EW.CARD_DEFS = CARD_DEFS;
EW.makeCard = makeCard;
EW.cardView = cardView;
EW.starterDeck = starterDeck;
EW.rewardPool = rewardPool;
EW.rarityWeight = rarityWeight;
})();
