// Emberwick — run state, room flow (map → combat / shop / rest / event →
// reward), input handling, and deterministic ?shot= scenes for screenshots.


window.EW = window.EW || {};
(() => {
const EW = window.EW;
const { makeRng, randInt, pick, shuffle, weightedPick, makeCard, starterDeck, rewardPool, rarityWeight, cardView, CARD_DEFS, NORMAL_ENEMIES, ELITE_ENEMIES, RELIC_DEFS, hasRelic, unownedRelics, generateMap, reachableNodes, createCombat, playCard, endTurn, logLine, renderGame, sfx } = EW;
const stage = document.getElementById("stage");
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

let state = newRun(Number(params.get("seed")) || (SHOT ? 20261212 : Date.now() % 100000000));
let fxTimer = null;
let transitionPending = false;

function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    screen: "title",
    hp: 72, maxHp: 72, gold: 60,
    deck: starterDeck(),
    relics: [],
    map: generateMap(rng),
    pos: null, floor: 0,
    combat: null, reward: null, shop: null, event: null,
    restMode: null, restHeal: 0,
    selected: -1, overlay: null,
    log: "", fx: [],
    stats: { kills: 0, cardsPlayed: 0 },
  };
}

function render() {
  stage.innerHTML = `<div id="frame">${renderGame(state)}</div>`;
  fitFrame();
  statusEl.textContent = state.log || state.screen;
  if (state.fx.length && !SHOT) {
    clearTimeout(fxTimer);
    fxTimer = setTimeout(() => { state.fx = []; render(); }, 1050);
  }
}

function fitFrame() {
  const frame = document.getElementById("frame");
  if (!frame) return;
  const scale = Math.min(innerWidth / 1280, innerHeight / 800);
  frame.style.transform = `scale(${scale})`;
}
addEventListener("resize", fitFrame);

// ---------- rooms ----------

function enterRoom(node) {
  node.visited = true;
  state.pos = { row: node.row, col: node.col };
  state.floor = node.row;
  state.selected = -1;
  if (node.type === "combat" || node.type === "elite" || node.type === "boss") {
    startCombat(node.type);
  } else if (node.type === "shop") {
    state.shop = makeShop();
    state.screen = "shop";
  } else if (node.type === "rest") {
    const base = Math.round(state.maxHp * 0.3);
    state.restHeal = hasRelic(state, "spare_oil") ? Math.round(base * 1.5) : base;
    state.restMode = null;
    state.screen = "rest";
  } else {
    state.event = makeEvent();
    state.screen = "event";
  }
  render();
}

function encounterFor(kind) {
  const rng = state.rng;
  if (kind === "boss") return ["bellkeeper"];
  if (kind === "elite") return [pick(rng, ELITE_ENEMIES)];
  const weak = ["kelp_husk", "gloom_eel", "candle_thief"];
  if (state.floor <= 1) return [pick(rng, weak)];
  if (state.floor <= 3) {
    return rng() < 0.45 ? shuffle(rng, weak).slice(0, 2) : [pick(rng, NORMAL_ENEMIES)];
  }
  const roll = rng();
  if (roll < 0.4) return shuffle(rng, NORMAL_ENEMIES).slice(0, 2);
  if (roll < 0.55) return shuffle(rng, weak).slice(0, 3);
  return [pick(rng, NORMAL_ENEMIES)];
}

function startCombat(kind) {
  createCombat(state, encounterFor(kind), kind);
  state.screen = "combat";
  if (kind === "boss") sfx("bell");
}

function draftChoices(count) {
  const pool = rewardPool();
  const chosen = [];
  while (chosen.length < count && pool.length) {
    const id = weightedPick(state.rng, pool.map((p) => [p, rarityWeight(p)]));
    chosen.push(makeCard(id));
    pool.splice(pool.indexOf(id), 1);
  }
  return chosen;
}

function gainRelic(id) {
  if (!id || state.relics.includes(id)) return;
  state.relics.push(id);
  if (id === "lantern_oil") {
    state.maxHp += 10;
    state.hp = Math.min(state.maxHp, state.hp + 10);
  }
}

function combatWon() {
  const kind = state.combat.kind;
  if (hasRelic(state, "salt_charm")) {
    state.hp = Math.min(state.maxHp, state.hp + 6);
  }
  if (kind === "boss") {
    state.screen = "victory";
    sfx("win");
    return;
  }
  let gold = kind === "elite" ? randInt(state.rng, 35, 55) : randInt(state.rng, 12, 26);
  if (hasRelic(state, "tide_coin")) gold = Math.round(gold * 1.3);
  state.gold += gold;
  const relic = kind === "elite" ? pick(state.rng, unownedRelics(state)) : null;
  if (relic) gainRelic(relic);
  state.reward = {
    gold, relic,
    cards: draftChoices(hasRelic(state, "drowned_key") ? 4 : 3),
  };
  state.screen = "reward";
  sfx("coin");
}

function afterCombatAction() {
  const c = state.combat;
  if (!c || !c.over || transitionPending) return;
  transitionPending = true;
  setTimeout(() => {
    transitionPending = false;
    if (c.over === "win") combatWon();
    else state.screen = "defeat";
    state.fx = [];
    render();
  }, 950);
}

// ---------- shop / events ----------

function shopPrice(base) {
  return hasRelic(state, "spare_oil") ? Math.round(base * 0.8) : base;
}

function makeShop() {
  const cards = draftChoices(3).map((card) => {
    const rarity = CARD_DEFS[card.id].rarity;
    const base = rarity === "rare" ? 115 : rarity === "uncommon" ? 72 : 46;
    return { card, price: shopPrice(base + randInt(state.rng, -6, 8)), sold: false };
  });
  const relicId = pick(state.rng, unownedRelics(state));
  return {
    cards,
    relic: relicId ? { id: relicId, price: shopPrice(145), sold: false } : null,
    removePrice: shopPrice(75),
    removed: false,
  };
}

const EVENTS = [
  {
    icon: "🪙", title: "A Sunken Strongbox",
    text: "A brass strongbox wedges between the stairs, barnacled shut. Something inside still clinks when the tide moves.",
    choices: () => [
      { label: "Pry it open with your lantern hook", hint: "Gain 70 gold. Take 6 damage from the rusted latch.",
        apply: () => { state.gold += 70; state.hp = Math.max(1, state.hp - 6); } },
      { label: "Leave it to the sea", hint: "Heal 8 HP while you catch your breath.",
        apply: () => { state.hp = Math.min(state.maxHp, state.hp + 8); } },
    ],
  },
  {
    icon: "🕯", title: "The Candle Shrine",
    text: "A hundred candles burn in a dry alcove, though no hand has lit them in years. One flame leans toward you, curious.",
    choices: () => [
      { label: "Offer 40 gold to the shrine", hint: "Gain a random relic.", disabled: state.gold < 40,
        apply: () => { state.gold -= 40; gainRelic(pick(state.rng, unownedRelics(state))); } },
      { label: "Take a candle for your deck", hint: "Add a random uncommon or rare card.",
        apply: () => {
          const pool = rewardPool().filter((id) => CARD_DEFS[id].rarity !== "common");
          state.deck.push(makeCard(pick(state.rng, pool)));
        } },
      { label: "Bow and climb on", hint: "Nothing happens. The flames approve.",
        apply: () => {} },
    ],
  },
  {
    icon: "🌊", title: "A Whirlpool Stair",
    text: "The stair spirals into black water. A current could carry you up two floors — or dash you against the bells below.",
    choices: () => [
      { label: "Ride the current", hint: "50%: gain 90 gold. 50%: lose 12 HP.",
        apply: () => {
          if (state.rng() < 0.5) state.gold += 90;
          else state.hp = Math.max(1, state.hp - 12);
        } },
      { label: "Take the dry steps", hint: "Upgrade a random card in your deck.",
        apply: () => {
          const plain = state.deck.filter((c) => !c.up);
          if (plain.length) pick(state.rng, plain).up = true;
        } },
    ],
  },
  {
    icon: "🧜", title: "The Tide-Singer",
    text: "A singer with kelp for hair offers to trade: a memory of yours for a song that makes the water forget you.",
    choices: () => [
      { label: "Trade a card away", hint: "Remove a random starter card. Heal 10 HP.",
        apply: () => {
          const i = state.deck.findIndex((c) => CARD_DEFS[c.id].rarity === "starter");
          if (i >= 0) state.deck.splice(i, 1);
          state.hp = Math.min(state.maxHp, state.hp + 10);
        } },
      { label: "Pay 55 gold for the song", hint: "+8 Max HP.", disabled: state.gold < 55,
        apply: () => { state.gold -= 55; state.maxHp += 8; state.hp += 8; } },
      { label: "Cover your ears and climb", hint: "Nothing happens.",
        apply: () => {} },
    ],
  },
];

function makeEvent() {
  const def = pick(state.rng, EVENTS);
  return { icon: def.icon, title: def.title, text: def.text, choices: def.choices() };
}

// ---------- input ----------

function tryPlayCard(index) {
  const c = state.combat;
  if (!c || c.over || transitionPending) return;
  const card = c.hand[index];
  if (!card) return;
  const view = cardView(card);
  if (view.cost > c.energy) {
    logLine(state, `Not enough Energy for ${view.name} (needs ${view.cost}).`);
    render();
    return;
  }
  if (view.target === "enemy") {
    const living = c.enemies.map((e, i) => (e.hp > 0 ? i : -1)).filter((i) => i >= 0);
    if (living.length === 1) {
      playCard(state, index, living[0]);
      state.selected = -1;
    } else {
      state.selected = state.selected === index ? -1 : index;
      if (state.selected >= 0) logLine(state, `${view.name}: choose a target.`);
    }
  } else {
    playCard(state, index);
    state.selected = -1;
  }
  render();
  afterCombatAction();
}

const ACTIONS = {
  "start-run": () => { state.screen = "map"; sfx("power"); },
  "restart": () => { state = newRun(Date.now() % 100000000); state.screen = "map"; },
  "enter-room": (el) => {
    const node = state.map[Number(el.dataset.row)][Number(el.dataset.col)];
    if (reachableNodes(state).includes(node)) enterRoom(node);
    return; // enterRoom renders
  },
  "play-card": (el) => { tryPlayCard(Number(el.dataset.index)); return; },
  "target-enemy": (el) => {
    if (state.selected >= 0) {
      playCard(state, state.selected, Number(el.dataset.index));
      state.selected = -1;
      render();
      afterCombatAction();
    }
    return;
  },
  "end-turn": () => {
    if (transitionPending) return;
    endTurn(state);
    render();
    afterCombatAction();
    return;
  },
  "take-reward": (el) => {
    state.deck.push(state.reward.cards[Number(el.dataset.index)]);
    state.reward = null;
    state.screen = "map";
    sfx("play");
  },
  "skip-reward": () => { state.reward = null; state.screen = "map"; },
  "buy-card": (el) => {
    const item = state.shop.cards[Number(el.dataset.index)];
    if (item.sold || state.gold < item.price) return;
    state.gold -= item.price;
    item.sold = true;
    state.deck.push(item.card);
    sfx("coin");
  },
  "buy-relic": () => {
    const item = state.shop.relic;
    if (!item || item.sold || state.gold < item.price) return;
    state.gold -= item.price;
    item.sold = true;
    gainRelic(item.id);
    sfx("coin");
  },
  "buy-remove": () => {
    if (state.shop.removed || state.gold < state.shop.removePrice) return;
    state.restMode = "remove";
    state.screen = "rest";
  },
  "leave-room": () => { state.shop = null; state.screen = "map"; },
  "rest-heal": () => {
    state.hp = Math.min(state.maxHp, state.hp + state.restHeal);
    state.screen = "map";
    sfx("power");
  },
  "rest-upgrade": () => { state.restMode = "upgrade"; },
  "rest-back": () => {
    if (state.shop) { state.screen = "shop"; state.restMode = null; }
    else state.restMode = null;
  },
  "rest-pick": (el) => {
    const card = state.deck[Number(el.dataset.index)];
    if (state.restMode === "upgrade") {
      if (card.up) return;
      card.up = true;
      state.restMode = null;
      state.screen = "map";
      sfx("power");
    } else if (state.restMode === "remove") {
      state.deck.splice(Number(el.dataset.index), 1);
      state.gold -= state.shop.removePrice;
      state.shop.removed = true;
      state.restMode = null;
      state.screen = "shop";
      sfx("coin");
    }
  },
  "event-choice": (el) => {
    const choice = state.event.choices[Number(el.dataset.index)];
    if (choice.disabled) return;
    choice.apply();
    state.event = null;
    state.screen = "map";
    sfx("power");
  },
  "show-deck": () => { state.overlay = "deck"; },
  "show-help": () => { state.overlay = "help"; },
  "close-overlay": () => { state.overlay = null; },
};

stage.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (!el) return;
  const action = ACTIONS[el.dataset.action];
  if (!action) return;
  const before = state;
  action(el);
  if (state === before && el.dataset.action !== "enter-room" &&
      el.dataset.action !== "play-card" && el.dataset.action !== "target-enemy" &&
      el.dataset.action !== "end-turn") {
    render();
  } else if (state !== before) {
    render();
  }
});

addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (state.overlay) state.overlay = null;
    else state.selected = -1;
    render();
    return;
  }
  if (state.overlay) return;
  if (state.screen === "title" && (event.key === "Enter" || event.key === " ")) {
    state.screen = "map";
    render();
    return;
  }
  if (state.screen !== "combat") return;
  if (/^[1-9]$/.test(event.key)) tryPlayCard(Number(event.key) - 1);
  else if (event.key === "e" || event.key === "E" || event.key === " ") {
    event.preventDefault();
    ACTIONS["end-turn"]();
  } else if (event.key === "d" || event.key === "D") {
    state.overlay = "deck";
    render();
  }
});

// ---------- deterministic screenshot scenes (?shot=cover|map|reward|boss) ----------

function growDeck(ids) {
  for (const [id, up] of ids) state.deck.push(makeCard(id, up));
}

function setupShot(kind) {
  state.shotFx = true;
  state.screen = "map";
  if (kind === "map") {
    state.floor = 5; state.hp = 48; state.gold = 96;
    state.relics = ["brass_wick", "salt_charm", "tide_coin"];
    growDeck([["ember_arc", 0], ["brine_needle", 1], ["tidewall", 0],
      ["glass_dagger", 0], ["kindling", 0], ["sweeping_flame", 1]]);
    let node = state.map[0][1];
    node.visited = true;
    while (node.row < 5) {
      node = state.map[node.row + 1][node.next[0]];
      node.visited = true;
    }
    state.pos = { row: node.row, col: node.col };
    return;
  }
  if (kind === "reward") {
    state.floor = 7; state.hp = 41; state.gold = 163;
    state.relics = ["brass_wick", "ember_heart", "thorn_coral"];
    growDeck([["ember_arc", 1], ["brine_needle", 0], ["tidewall", 0], ["kindling", 0]]);
    state.reward = {
      gold: 48, relic: "thorn_coral",
      cards: [makeCard("storm_lantern"), makeCard("anchor_drop", true), makeCard("corrosive_mist")],
    };
    state.screen = "reward";
    return;
  }
  if (kind === "boss") {
    state.floor = 12; state.maxHp = 82; state.hp = 38; state.gold = 214;
    state.relics = ["brass_wick", "ember_heart", "wax_seal", "thorn_coral", "storm_glass"];
    growDeck([["ember_arc", 1], ["final_bell", 0], ["tidewall", 1], ["kindling", 1],
      ["fuse_chain", 0], ["dawn_wick", 0], ["corrosive_mist", 1], ["undertow", 0],
      ["prism_shard", 1], ["second_wind", 0], ["grave_salt", 0], ["mirrored_glass", 0],
      ["harpoon_line", 1], ["scavenge", 0]]);
    createCombat(state, ["bellkeeper", "kelp_husk"], "boss");
    const c = state.combat;
    const [boss, husk] = c.enemies;
    boss.hp = 96; boss.statuses.poison = 6; boss.statuses.vuln = 1;
    boss.intent = { kind: "attack", dmg: 7, hits: 3, label: "Triple Toll" };
    husk.hp = 19; husk.intent = { kind: "attack", dmg: 7, label: "Lash" };
    c.hand = [makeCard("final_bell"), makeCard("tidewall", true), makeCard("fuse_chain"),
      makeCard("undertow"), makeCard("deep_breath")];
    c.drawPile = state.deck.slice(0, 16);
    c.discardPile = state.deck.slice(16, 24);
    c.exhaustPile = state.deck.slice(0, 3);
    c.powers = { might: 3, plated: 4, thorns: 2, aura: 3, energyPerTurn: 1 };
    c.block = 14; c.energy = 4; c.maxEnergy = 4; c.turn = 6;
    state.fx = [{ id: "a", target: boss, text: "-22", cls: "" },
      { id: "b", target: "hero", text: "🛡+14", cls: "blockfx" }];
    state.log = "The Final Bell tolls back — Brine eats at the Bellkeeper. One more push!";
    state.screen = "combat";
    return;
  }
  // cover: mid-combat on floor 6, everything readable at a glance
  state.floor = 5; state.hp = 54; state.gold = 137;
  state.relics = ["brass_wick", "ember_heart", "wax_seal", "tide_coin"];
  growDeck([["ember_arc", 0], ["brine_needle", 1], ["tidewall", 0], ["kindling", 0],
    ["sweeping_flame", 0], ["glass_dagger", 1], ["prism_shard", 0], ["second_wind", 0]]);
  createCombat(state, ["drowned_cantor", "barnacle_brute"], "normal");
  const c = state.combat;
  const [cantor, brute] = c.enemies;
  cantor.hp = 21; cantor.statuses.vuln = 2; cantor.statuses.poison = 4;
  cantor.intent = { kind: "debuff", vuln: 2, label: "Drowning Hymn" };
  brute.hp = 38; brute.statuses.might = 1; brute.block = 0;
  brute.intent = { kind: "attack", dmg: 12, label: "Slam" };
  c.hand = [makeCard("ember_arc"), makeCard("lantern_guard", true), makeCard("brine_needle", true),
    makeCard("sweeping_flame"), makeCard("kindling")];
  c.drawPile = state.deck.slice(0, 14);
  c.discardPile = state.deck.slice(14, 20).concat(state.deck.slice(0, 2)).slice(0, 6);
  c.exhaustPile = state.deck.slice(0, 1);
  c.powers.might = 2; c.powers.thorns = 3;
  c.block = 8; c.energy = 3; c.maxEnergy = 3; c.turn = 3;
  state.fx = [{ id: "a", target: brute, text: "-14", cls: "" },
    { id: "b", target: cantor, text: "🧪 Brine", cls: "heal" }];
  state.log = "Turn 3 — the Cantor is Exposed and Brine-sick. The Brute winds up a Slam!";
  state.screen = "combat";
}

if (SHOT) setupShot(SHOT);
render();
})();
