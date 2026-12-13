// Combat rules: energy, drawing, playing cards, statuses (Exposed / Sapped /
// Brine / Might / Thorns), enemy intents resolving, and win/lose detection.
// Every function mutates state and appends human-readable lines to state.log;
// floating damage numbers go to state.fx for render.js to show.


window.EW = window.EW || {};
(() => {
const EW = window.EW;
const { cardView, makeEnemy, chooseIntent, intentHitDamage, hasRelic, shuffle, sfx } = EW;
function addFx(state, target, text, cls = "") {
  state.fx.push({ id: Math.random().toString(36).slice(2), target, text, cls });
}

function logLine(state, text) {
  state.log = text;
}

function createCombat(state, enemyIds, kind) {
  const combat = {
    kind,
    enemies: enemyIds.map((id) => makeEnemy(id, state.floor, state.rng)),
    drawPile: shuffle(state.rng, state.deck.slice()),
    discardPile: [],
    exhaustPile: [],
    hand: [],
    energy: 0,
    maxEnergy: 3,
    block: 0,
    turn: 0,
    powers: { might: 0, plated: 0, thorns: 0, aura: 0, energyPerTurn: 0 },
    playerStatus: { vuln: 0, weak: 0, poison: 0 },
    firstAttackDone: false,
    over: null,
  };
  state.combat = combat;
  if (hasRelic(state, "iron_bell")) combat.block += 10;
  if (hasRelic(state, "ember_heart")) combat.powers.might += 1;
  if (hasRelic(state, "thorn_coral")) combat.powers.thorns += 2;
  for (const enemy of combat.enemies) chooseIntent(enemy, state.rng);
  startPlayerTurn(state, true);
  return combat;
}

function drawCards(state, count) {
  const c = state.combat;
  for (let i = 0; i < count; i++) {
    if (c.hand.length >= 10) return;
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) return;
      c.drawPile = shuffle(state.rng, c.discardPile);
      c.discardPile = [];
      logLine(state, "Discard pile shuffled back into the deck.");
    }
    c.hand.push(c.drawPile.pop());
  }
}

function startPlayerTurn(state, first = false) {
  const c = state.combat;
  c.turn += 1;
  if (!first) {
    c.block = hasRelic(state, "wax_seal") ? Math.floor(c.block / 2) : 0;
  }
  if (c.powers.plated > 0) c.block += c.powers.plated;
  c.maxEnergy = 3 + c.powers.energyPerTurn;
  c.energy = c.maxEnergy;
  if (first && hasRelic(state, "brass_wick")) c.energy += 1;
  if (c.playerStatus.poison > 0) {
    damagePlayer(state, c.playerStatus.poison, true);
    c.playerStatus.poison = Math.max(0, c.playerStatus.poison - 1);
    if (checkCombatEnd(state)) return;
  }
  if (c.powers.aura > 0) {
    for (const enemy of livingEnemies(state)) {
      hurtEnemy(state, enemy, c.powers.aura, true);
    }
    if (checkCombatEnd(state)) return;
  }
  let draw = 5;
  if (first && hasRelic(state, "gull_feather")) draw += 2;
  drawCards(state, draw);
  logLine(state, first
    ? `Turn 1 — ${c.enemies.map((e) => e.name).join(" & ")} block the stair.`
    : `Turn ${c.turn} — your move, Lamplighter.`);
}

function livingEnemies(state) {
  return state.combat.enemies.filter((e) => e.hp > 0);
}

// Raw damage to an enemy after Block; returns HP actually lost.
function hurtEnemy(state, enemy, amount, ignoreBlock = false) {
  if (enemy.hp <= 0 || amount <= 0) return 0;
  let left = amount;
  if (!ignoreBlock && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, left);
    enemy.block -= absorbed;
    left -= absorbed;
    if (absorbed > 0) addFx(state, enemy, `🛡${absorbed}`, "blockfx");
  }
  enemy.hp = Math.max(0, enemy.hp - left);
  if (left > 0) addFx(state, enemy, `-${left}`);
  if (enemy.hp === 0) {
    state.stats.kills += 1;
    logLine(state, `${enemy.name} dissolves into the tide.`);
    sfx("bell");
  } else if (enemy.boss && !enemy.enraged && enemy.hp <= enemy.maxHp / 2) {
    enemy.enraged = true;
    enemy.statuses.might += 2;
    logLine(state, "The Bellkeeper's toll turns furious: +2 Might!");
  }
  return left;
}

function damagePlayer(state, amount, ignoreBlock = false) {
  const c = state.combat;
  let left = amount;
  if (!ignoreBlock && c.block > 0) {
    const absorbed = Math.min(c.block, left);
    c.block -= absorbed;
    left -= absorbed;
    if (absorbed > 0) addFx(state, "hero", `🛡${absorbed}`, "blockfx");
  }
  if (left > 0) {
    state.hp = Math.max(0, state.hp - left);
    addFx(state, "hero", `-${left}`);
    sfx("hurt");
  }
  return left;
}

function attackDamage(state, view, enemy) {
  let dmg = view.dmg + state.combat.powers.might;
  if (view.bonusVuln && enemy.statuses.vuln > 0) dmg += view.bonusVuln;
  if (state.combat.playerStatus.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (enemy.statuses.vuln > 0) dmg = Math.floor(dmg * 1.5);
  if (!state.combat.firstAttackDone && hasRelic(state, "storm_glass")) dmg += 8;
  return Math.max(0, dmg);
}

function canPlay(state, card) {
  const c = state.combat;
  return c && !c.over && cardView(card).cost <= c.energy;
}

// Play hand[handIndex]; targetIndex is required for single-target cards.
function playCard(state, handIndex, targetIndex = -1) {
  const c = state.combat;
  const card = c.hand[handIndex];
  if (!card || c.over) return false;
  const view = cardView(card);
  if (view.cost > c.energy) {
    logLine(state, `Not enough Energy for ${view.name} (needs ${view.cost}).`);
    return false;
  }
  const targets = view.target === "all"
    ? livingEnemies(state)
    : view.target === "enemy"
      ? [c.enemies[targetIndex]].filter((e) => e && e.hp > 0)
      : [];
  if (view.target === "enemy" && targets.length === 0) return false;

  c.energy -= view.cost;
  c.hand.splice(handIndex, 1);
  state.stats.cardsPlayed += 1;
  sfx(view.type === "power" ? "power" : view.type === "attack" ? "hit" : "play");

  if (view.dmg) {
    const hits = view.hits || 1;
    for (const enemy of targets) {
      for (let h = 0; h < hits && enemy.hp > 0; h++) {
        hurtEnemy(state, enemy, attackDamage(state, view, enemy));
      }
    }
    c.firstAttackDone = true;
  }
  for (const enemy of targets) {
    if (view.vuln) enemy.statuses.vuln += view.vuln;
    if (view.weak) enemy.statuses.weak += view.weak;
    if (view.poison) enemy.statuses.poison += view.poison;
  }
  if (view.block) { c.block += view.block; addFx(state, "hero", `🛡+${view.block}`, "blockfx"); sfx("block"); }
  if (view.heal) {
    const healed = Math.min(view.heal, state.maxHp - state.hp);
    state.hp += healed;
    addFx(state, "hero", `+${healed} HP`, "heal");
  }
  if (view.might) c.powers.might += view.might;
  if (view.plated) c.powers.plated += view.plated;
  if (view.thorns) c.powers.thorns += view.thorns;
  if (view.aura) c.powers.aura += view.aura;
  if (view.energyPerTurn) c.powers.energyPerTurn += view.energyPerTurn;
  if (view.energy) c.energy += view.energy;
  if (view.draw) drawCards(state, view.draw);
  if (view.drawIfPoisoned && targets[0] && targets[0].statuses.poison > 0) {
    drawCards(state, view.drawIfPoisoned);
  }
  logLine(state, `You play ${view.name}.`);
  if (view.exhaust || view.type === "power") c.exhaustPile.push(card);
  else c.discardPile.push(card);
  checkCombatEnd(state);
  return true;
}

function resolveEnemyMove(state, enemy) {
  const c = state.combat;
  const move = enemy.intent;
  if (!move) return;
  if (move.dmg) {
    const hits = move.hits || 1;
    for (let h = 0; h < hits && state.hp > 0; h++) {
      let dmg = intentHitDamage(enemy);
      if (c.playerStatus.vuln > 0) dmg = Math.floor(dmg * 1.5);
      damagePlayer(state, dmg);
      if (c.powers.thorns > 0 && enemy.hp > 0) hurtEnemy(state, enemy, c.powers.thorns, true);
    }
    logLine(state, `${enemy.name} uses ${move.label}!`);
  }
  if (move.stealGold) {
    const stolen = Math.min(move.stealGold, state.gold);
    state.gold -= stolen;
    if (stolen > 0) addFx(state, "hero", `-${stolen} gold`, "goldfx");
  }
  if (move.block) enemy.block += move.block;
  if (move.might) enemy.statuses.might += move.might;
  if (move.vuln) c.playerStatus.vuln += move.vuln;
  if (move.weak) c.playerStatus.weak += move.weak;
  if (move.poison) c.playerStatus.poison += move.poison;
  if (move.summonId && livingEnemies(state).length < 3) {
    const summoned = makeEnemy(move.summonId, state.floor, state.rng);
    chooseIntent(summoned, state.rng);
    c.enemies.push(summoned);
    logLine(state, `${enemy.name} calls a ${summoned.name} from the deep!`);
    sfx("bell");
  }
  if (!move.dmg) logLine(state, `${enemy.name}: ${move.label}.`);
}

function endTurn(state) {
  const c = state.combat;
  if (!c || c.over) return;
  c.discardPile.push(...c.hand);
  c.hand = [];
  state.selected = -1;
  for (const enemy of livingEnemies(state)) {
    enemy.block = 0;
    if (enemy.statuses.poison > 0) {
      hurtEnemy(state, enemy, enemy.statuses.poison, true);
      enemy.statuses.poison = Math.max(0, enemy.statuses.poison - 1);
      if (checkCombatEnd(state)) return;
      if (enemy.hp <= 0) continue;
    }
    resolveEnemyMove(state, enemy);
    if (checkCombatEnd(state)) return;
    if (enemy.statuses.vuln > 0) enemy.statuses.vuln -= 1;
    if (enemy.statuses.weak > 0) enemy.statuses.weak -= 1;
    chooseIntent(enemy, state.rng);
  }
  if (c.playerStatus.vuln > 0) c.playerStatus.vuln -= 1;
  if (c.playerStatus.weak > 0) c.playerStatus.weak -= 1;
  startPlayerTurn(state);
}

function checkCombatEnd(state) {
  const c = state.combat;
  if (!c || c.over) return !!c?.over;
  if (state.hp <= 0) {
    c.over = "lose";
    sfx("lose");
    return true;
  }
  if (livingEnemies(state).length === 0) {
    c.over = "win";
    sfx("win");
    return true;
  }
  return false;
}

function playerChips(state) {
  const c = state.combat;
  const chips = [];
  if (c.block > 0) chips.push({ text: `🛡 Block ${c.block}`, cls: "block" });
  if (c.powers.might > 0) chips.push({ text: `▲ Might ${c.powers.might}`, cls: "good" });
  if (c.powers.plated > 0) chips.push({ text: `🧱 Plated ${c.powers.plated}`, cls: "good" });
  if (c.powers.thorns > 0) chips.push({ text: `🌵 Thorns ${c.powers.thorns}`, cls: "good" });
  if (c.powers.aura > 0) chips.push({ text: `⛈ Storm ${c.powers.aura}`, cls: "good" });
  if (c.playerStatus.vuln > 0) chips.push({ text: `☠ Exposed ${c.playerStatus.vuln}`, cls: "bad" });
  if (c.playerStatus.weak > 0) chips.push({ text: `↓ Sapped ${c.playerStatus.weak}`, cls: "bad" });
  if (c.playerStatus.poison > 0) chips.push({ text: `🧪 Brine ${c.playerStatus.poison}`, cls: "bad" });
  return chips;
}

function enemyChips(enemy) {
  const s = enemy.statuses;
  const chips = [];
  if (enemy.block > 0) chips.push({ text: `🛡 ${enemy.block}`, cls: "block" });
  if (s.might > 0) chips.push({ text: `▲ Might ${s.might}`, cls: "bad" });
  if (s.vuln > 0) chips.push({ text: `☠ Exposed ${s.vuln}`, cls: "good" });
  if (s.weak > 0) chips.push({ text: `↓ Sapped ${s.weak}`, cls: "good" });
  if (s.poison > 0) chips.push({ text: `🧪 Brine ${s.poison}`, cls: "good" });
  return chips;
}
EW.addFx = addFx;
EW.logLine = logLine;
EW.createCombat = createCombat;
EW.drawCards = drawCards;
EW.startPlayerTurn = startPlayerTurn;
EW.livingEnemies = livingEnemies;
EW.hurtEnemy = hurtEnemy;
EW.damagePlayer = damagePlayer;
EW.canPlay = canPlay;
EW.playCard = playCard;
EW.endTurn = endTurn;
EW.checkCombatEnd = checkCombatEnd;
EW.playerChips = playerChips;
EW.enemyChips = enemyChips;
})();
