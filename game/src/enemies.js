// Enemy roster: 6 regular tide-things, 2 elites and the boss. Each has a move
// list; combat.js rolls the next intent from it so the player can plan around it.


// Move kinds: attack {dmg,hits}, defend {block}, buff {might}, debuff {vuln,weak,poison},
// drain {dmg, stealGold}, summon {summonId}.
window.EW = window.EW || {};
(() => {
const EW = window.EW;
const { weightedPick, randInt } = EW;
const ENEMY_DEFS = {
  kelp_husk: { name: "Kelp Husk", hp: 28, art: "kelp", hue: "#4fae7d",
    moves: [
      [{ kind: "attack", dmg: 7, label: "Lash" }, 5],
      [{ kind: "attack", dmg: 4, hits: 2, label: "Double Lash" }, 3],
      [{ kind: "debuff", weak: 1, label: "Entangle" }, 2],
    ] },
  drowned_cantor: { name: "Drowned Cantor", hp: 34, art: "cantor", hue: "#7d9fd4",
    moves: [
      [{ kind: "debuff", vuln: 2, label: "Drowning Hymn" }, 3],
      [{ kind: "attack", dmg: 9, label: "Bell Note" }, 5],
      [{ kind: "buff", might: 2, label: "Crescendo" }, 2],
    ] },
  barnacle_brute: { name: "Barnacle Brute", hp: 50, art: "brute", hue: "#c47d5a",
    moves: [
      [{ kind: "attack", dmg: 12, label: "Slam" }, 5],
      [{ kind: "defend", block: 10, label: "Shell Up" }, 3],
      [{ kind: "attack", dmg: 17, label: "Crushing Blow" }, 2],
    ] },
  gloom_eel: { name: "Gloom Eel", hp: 26, art: "eel", hue: "#5ac4b8",
    moves: [
      [{ kind: "attack", dmg: 5, hits: 2, label: "Twin Bite" }, 5],
      [{ kind: "debuff", poison: 3, label: "Brine Spit" }, 3],
      [{ kind: "attack", dmg: 9, label: "Lunge" }, 3],
    ] },
  candle_thief: { name: "Candle Thief", hp: 30, art: "thief", hue: "#d4b45a",
    moves: [
      [{ kind: "drain", dmg: 6, stealGold: 12, label: "Snuff & Steal" }, 4],
      [{ kind: "attack", dmg: 8, label: "Wax Dagger" }, 4],
      [{ kind: "defend", block: 8, might: 1, label: "Hide in Smoke" }, 2],
    ] },
  rust_revenant: { name: "Rust Revenant", hp: 44, art: "revenant", hue: "#b45a4a",
    moves: [
      [{ kind: "attack", dmg: 10, label: "Rusted Blade" }, 5],
      [{ kind: "attack", dmg: 6, vuln: 1, label: "Grave Cut" }, 3],
      [{ kind: "buff", might: 3, label: "Old Anger" }, 2],
    ] },
  sunken_abbess: { name: "The Sunken Abbess", hp: 88, art: "abbess", hue: "#9a7dd4", elite: true,
    moves: [
      [{ kind: "attack", dmg: 13, label: "Abbess's Verdict" }, 4],
      [{ kind: "debuff", weak: 2, vuln: 1, label: "Salt Confession" }, 3],
      [{ kind: "attack", dmg: 6, hits: 3, label: "Choir of Knives" }, 3],
      [{ kind: "defend", block: 14, might: 1, label: "Veil of Kelp" }, 2],
    ] },
  brine_colossus: { name: "Brine Colossus", hp: 98, art: "colossus", hue: "#4a8ab4", elite: true,
    moves: [
      [{ kind: "attack", dmg: 16, label: "Tidal Fist" }, 5],
      [{ kind: "attack", dmg: 8, hits: 2, label: "Twin Breakers" }, 3],
      [{ kind: "buff", might: 3, label: "Gathering Deep" }, 2],
    ] },
  bellkeeper: { name: "The Drowned Bellkeeper", hp: 155, art: "bellkeeper", hue: "#d45a7d", boss: true,
    moves: [
      [{ kind: "attack", dmg: 14, label: "Bell Toll" }, 4],
      [{ kind: "attack", dmg: 7, hits: 3, label: "Triple Toll" }, 3],
      [{ kind: "debuff", weak: 1, vuln: 2, label: "Funeral Peal" }, 2],
      [{ kind: "summon", summonId: "kelp_husk", label: "Call the Drowned" }, 2],
      [{ kind: "defend", block: 16, might: 2, label: "Iron Shroud" }, 2],
    ] },
};

const NORMAL_ENEMIES = ["kelp_husk", "drowned_cantor", "barnacle_brute",
  "gloom_eel", "candle_thief", "rust_revenant"];
const ELITE_ENEMIES = ["sunken_abbess", "brine_colossus"];

function makeEnemy(id, floor, rng) {
  const def = ENEMY_DEFS[id];
  const hpScale = def.boss ? 1 : 1 + floor * 0.03;
  const maxHp = Math.round(def.hp * hpScale) + randInt(rng, -2, 3);
  return {
    id, name: def.name, art: def.art, hue: def.hue,
    elite: !!def.elite, boss: !!def.boss,
    maxHp, hp: maxHp, block: 0,
    statuses: { vuln: 0, weak: 0, poison: 0, might: 0 },
    intent: null, lastMove: "", enraged: false,
    dmgBonus: Math.min(2, Math.floor(floor / 4)),
  };
}

function chooseIntent(enemy, rng) {
  const def = ENEMY_DEFS[enemy.id];
  let move = weightedPick(rng, def.moves);
  if (move.label === enemy.lastMove && def.moves.length > 1) {
    move = weightedPick(rng, def.moves.filter(([m]) => m.label !== enemy.lastMove));
  }
  enemy.lastMove = move.label;
  enemy.intent = { ...move };
  return enemy.intent;
}

// Damage one hit of an intent will deal right now (Might, Sapped, floor scaling).
function intentHitDamage(enemy) {
  const move = enemy.intent;
  if (!move || !move.dmg) return 0;
  let dmg = move.dmg + enemy.dmgBonus + enemy.statuses.might;
  if (enemy.statuses.weak > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}

function intentText(enemy) {
  const move = enemy.intent;
  if (!move) return { icon: "?", main: "…", sub: "", calm: true };
  if (move.dmg) {
    const hits = move.hits || 1;
    return { icon: "⚔", main: hits > 1 ? `${intentHitDamage(enemy)}×${hits}` : `${intentHitDamage(enemy)}`,
      sub: move.label, calm: false };
  }
  if (move.kind === "defend") return { icon: "🛡", main: `${move.block}`, sub: move.label, calm: true };
  if (move.kind === "buff") return { icon: "▲", main: `+${move.might} Might`, sub: move.label, buff: true };
  if (move.kind === "summon") return { icon: "✚", main: "Summon", sub: move.label, buff: true };
  const bits = [];
  if (move.vuln) bits.push(`${move.vuln} Exposed`);
  if (move.weak) bits.push(`${move.weak} Sapped`);
  if (move.poison) bits.push(`${move.poison} Brine`);
  return { icon: "☠", main: bits.join(" · "), sub: move.label, buff: true };
}
EW.ENEMY_DEFS = ENEMY_DEFS;
EW.NORMAL_ENEMIES = NORMAL_ENEMIES;
EW.ELITE_ENEMIES = ELITE_ENEMIES;
EW.makeEnemy = makeEnemy;
EW.chooseIntent = chooseIntent;
EW.intentHitDamage = intentHitDamage;
EW.intentText = intentText;
})();
