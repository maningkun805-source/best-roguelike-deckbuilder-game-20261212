// Rendering: pure functions from state to HTML strings. main.js owns the
// state and binds clicks through data-action attributes (event delegation).


window.EW = window.EW || {};
(() => {
const EW = window.EW;
const { cardView, intentText, RELIC_DEFS, ROOM_ICONS, ROOM_LABELS, reachableNodes, MAP_FLOORS, playerChips, enemyChips, canPlay, backgroundSvg, heroSvg, enemySvg, cardArtSvg } = EW;
function esc(text) {
  return String(text).replace(/[&<>"]/g, (ch) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
}

function hpBar(hp, maxHp) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar"><i style="width:${pct}%"></i><b>❤ ${hp} / ${maxHp}</b></div>`;
}

function cardHtml(card, opts = {}) {
  const v = cardView(card);
  const cls = ["card", v.type, opts.cls || ""].join(" ");
  const action = opts.action ? `data-action="${opts.action}" data-index="${opts.index ?? ""}"` : "";
  const key = opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : "";
  return `<button class="${cls}" ${action} title="${esc(v.name)} — ${esc(v.text)}">
    <span class="cost">${v.cost}</span>${key}
    <div class="cname">${esc(v.name)}</div>
    <div class="cart">${cardArtSvg(v.icon, v.type)}</div>
    <div class="ctype">${v.type.toUpperCase()}${v.rarity === "rare" ? " ★" : ""}</div>
    <div class="ctext">${esc(v.text)}</div>
  </button>`;
}

function topBar(state) {
  const relics = state.relics.map((id) => {
    const r = RELIC_DEFS[id];
    return `<span class="relic" title="${esc(r.name)}: ${esc(r.text)}">${r.icon}</span>`;
  }).join("");
  const floorLabel = state.screen === "combat" && state.combat?.kind === "boss"
    ? "THE BELL TOWER" : `Floor ${Math.min(state.floor + 1, MAP_FLOORS + 1)} / ${MAP_FLOORS + 1}`;
  return `<header class="topbar">
    <span class="brand">EMBERWICK</span>
    <span class="stat">🧑‍✈️ The Lamplighter</span>
    ${hpBar(state.hp, state.maxHp)}
    <span class="stat" title="Gold">🪙 ${state.gold}</span>
    <span class="stat">🗼 ${floorLabel}</span>
    <span class="relic-row">${relics}</span>
    <span class="spacer"></span>
    <button class="top-btn" data-action="show-deck">🂠 Deck (${state.deck.length})</button>
    <button class="top-btn" data-action="show-help">? Help</button>
  </header>`;
}

function fxHtml(state, target) {
  return state.fx.filter((f) => f.target === target)
    .map((f) => `<span class="fx ${f.cls} ${state.shotFx ? "static" : ""}">${esc(f.text)}</span>`).join("");
}

function chipsHtml(chips) {
  return `<div class="chips">${chips.map((c) =>
    `<span class="chip ${c.cls}">${esc(c.text)}</span>`).join("")}</div>`;
}

function heroHtml(state) {
  return `<div class="fighter hero" style="left:56px">
    ${fxHtml(state, "hero")}
    <div class="sprite">${heroSvg()}</div>
    <div class="name">The Lamplighter</div>
    ${hpBar(state.hp, state.maxHp)}
    ${chipsHtml(playerChips(state))}
  </div>`;
}

function enemyHtml(state, enemy, index, left) {
  const intent = intentText(enemy);
  const intentCls = intent.calm ? "calm" : intent.buff ? "buff" : "";
  const targeting = state.selected >= 0 && enemy.hp > 0;
  const scale = enemy.boss ? "transform:scale(1.18);transform-origin:bottom center;" : "";
  return `<div class="fighter enemy ${enemy.hp <= 0 ? "dead" : ""} ${targeting ? "targetable" : ""}"
      style="left:${left}px" data-action="target-enemy" data-index="${index}"
      title="${esc(enemy.name)} — intent: ${esc(intent.sub)}">
    ${enemy.hp > 0 ? `<div class="intent ${intentCls}"><span>${intent.icon}</span>${esc(intent.main)}<small>${esc(intent.sub)}</small></div>` : ""}
    ${fxHtml(state, enemy)}
    <div class="sprite" style="${scale}">${enemySvg(enemy.art, enemy.hue)}</div>
    <div class="name">${enemy.elite ? "💀 " : ""}${esc(enemy.name)}</div>
    ${hpBar(enemy.hp, enemy.maxHp)}
    ${chipsHtml(enemyChips(enemy))}
  </div>`;
}

function combatScreen(state) {
  const c = state.combat;
  const n = c.enemies.length;
  const lefts = n === 1 ? [820] : n === 2 ? [648, 938] : [548, 786, 1024];
  const orbs = [];
  for (let i = 0; i < Math.max(c.maxEnergy, c.energy); i++) {
    orbs.push(`<span class="orb ${i < c.energy ? "" : "spent"}"></span>`);
  }
  const handScale = c.hand.length > 5 ? Math.max(0.62, 5.15 / c.hand.length) : 1;
  const hand = c.hand.map((card, i) => cardHtml(card, {
    action: "play-card", index: i, keyHint: i + 1,
    cls: `${canPlay(state, card) ? "" : "unplayable"} ${state.selected === i ? "selected" : ""}`,
  })).join("");
  const banner = c.kind === "boss" ? `<div class="boss-banner">🔔 THE DROWNED BELLKEEPER 🔔</div>`
    : c.kind === "elite" ? `<div class="boss-banner">💀 ELITE — a relic guards this stair 💀</div>` : "";
  return `<section class="screen">${topBar(state)}
    <div class="field"><div class="ground"></div>${banner}
      <div class="log-line">${esc(state.log)}</div>
      ${heroHtml(state)}
      ${c.enemies.map((e, i) => enemyHtml(state, e, i, lefts[i])).join("")}
    </div>
    <div class="hand-zone">
      <div class="pile draw"><div class="stack">🂠</div>
        <div class="pile-label">DRAW PILE</div><div class="pile-count">${c.drawPile.length}</div></div>
      <div class="energy"><div class="orbs">${orbs.join("")}</div>
        <div class="energy-num">${c.energy}/${c.maxEnergy}</div>
        <div class="energy-label">ENERGY</div></div>
      <div class="hand" style="transform:scale(${handScale})">${hand}</div>
      <button class="end-turn" data-action="end-turn">END TURN ⏭</button>
      <div class="exhaust-note">Exhausted: ${c.exhaustPile.length} · Turn ${c.turn}</div>
      <div class="pile discard"><div class="stack">🂡</div>
        <div class="pile-label">DISCARD</div><div class="pile-count">${c.discardPile.length}</div></div>
    </div>
  </section>`;
}

function mapNodePos(node) {
  return { x: node.x * 1280, y: node.type === "boss" ? 80 : 690 - node.row * 50 };
}

function mapScreen(state) {
  const reachable = new Set(reachableNodes(state).map((n) => `${n.row}:${n.col}`));
  let edges = "";
  for (const row of state.map) {
    for (const node of row) {
      const a = mapNodePos(node);
      for (const col of node.next) {
        const target = state.map[node.row + 1][col];
        const b = mapNodePos(target);
        const walked = node.visited && target.visited;
        const open = reachable.has(`${target.row}:${target.col}`) &&
          (!state.pos || (node.row === state.pos.row && node.col === state.pos.col));
        const stroke = walked ? "#ffd98a" : open ? "#ffe9b8" : "#5a8a9c";
        const width = walked || open ? 5 : 3;
        const dash = open && !walked ? `stroke-dasharray="9 7"` : "";
        edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${stroke}" stroke-width="${width}" ${dash} opacity="${walked || open ? 0.95 : 0.45}"/>`;
      }
    }
  }
  let nodes = "";
  for (const row of state.map) {
    for (const node of row) {
      const p = mapNodePos(node);
      const isReachable = reachable.has(`${node.row}:${node.col}`);
      const isCurrent = state.pos && state.pos.row === node.row && state.pos.col === node.col;
      const cls = ["map-node",
        node.type === "boss" ? "boss-node" : node.type === "elite" ? "elite-node" : "",
        node.visited ? "visited" : "", isReachable ? "reachable" : "",
        isCurrent ? "current" : ""].join(" ");
      const action = isReachable ? `data-action="enter-room" data-row="${node.row}" data-col="${node.col}"` : "";
      nodes += `<button class="${cls}" style="left:${p.x}px;top:${p.y}px" ${action}
        title="${ROOM_LABELS[node.type]} — floor ${node.row + 1}">${ROOM_ICONS[node.type]}
        <small>${ROOM_LABELS[node.type]}</small></button>`;
    }
  }
  return `<section class="screen">${topBar(state)}
    <div class="map-wrap">
      <div class="map-title">🗼 THE DROWNED SPIRE</div>
      <div class="map-sub">Choose your stair — the Bellkeeper waits at the top.</div>
      <svg class="map-svg" viewBox="0 0 1280 742" preserveAspectRatio="none">${edges}</svg>
      ${nodes}
      <div class="map-legend"><b>Rooms:</b> ⚔ Fight · 💀 Elite (relic!)<br>
        🔥 Rest · 🪙 Shop · ? Event · 🔔 Boss<br>
        <b>Glowing</b> rooms are reachable.</div>
    </div>
  </section>`;
}

function rewardScreen(state) {
  const r = state.reward;
  const relic = r.relic ? `<span class="loot-pill">${RELIC_DEFS[r.relic].icon} Relic: ${esc(RELIC_DEFS[r.relic].name)} — ${esc(RELIC_DEFS[r.relic].text)}</span>` : "";
  return `<section class="screen">${topBar(state)}
    <div class="screen panel-screen"><div class="panel">
      <h2>⚔ VICTORY ⚔</h2>
      <p class="panel-sub">The stair is clear. Take your spoils, Lamplighter.</p>
      <div class="loot-line"><span class="loot-pill">🪙 +${r.gold} gold</span>${relic}</div>
      <p class="panel-sub">Choose <b>1 card</b> to add to your deck (${state.deck.length} cards):</p>
      <div class="choice-row">${r.cards.map((card, i) =>
        cardHtml(card, { action: "take-reward", index: i })).join("")}</div>
      <button class="skip-btn" data-action="skip-reward">Skip — keep the deck lean</button>
    </div></div>
  </section>`;
}

function shopScreen(state) {
  const s = state.shop;
  const items = s.cards.map((item, i) => `<div class="shop-item ${item.sold ? "sold" : ""}">
      ${cardHtml(item.card, { action: "buy-card", index: i })}
      <div class="price">🪙 ${item.price}${item.sold ? " · SOLD" : ""}</div></div>`).join("");
  const relicItem = s.relic ? `<div class="shop-item ${s.relic.sold ? "sold" : ""}">
      <button class="card power" data-action="buy-relic">
        <div class="cname" style="padding-left:10px;text-align:center">${esc(RELIC_DEFS[s.relic.id].name)}</div>
        <div class="cart" style="display:grid;place-items:center;font-size:56px;background:linear-gradient(#6a4a9e,#33204f)">${RELIC_DEFS[s.relic.id].icon}</div>
        <div class="ctype">RELIC</div><div class="ctext">${esc(RELIC_DEFS[s.relic.id].text)}</div>
      </button><div class="price">🪙 ${s.relic.price}${s.relic.sold ? " · SOLD" : ""}</div></div>` : "";
  return `<section class="screen">${topBar(state)}
    <div class="screen panel-screen"><div class="panel">
      <h2>🪙 THE TIDE-MARKET</h2>
      <p class="panel-sub">"Everything the sea took, I sell back." You have <b>🪙 ${state.gold}</b>.</p>
      <div class="shop-grid">${items}${relicItem}</div>
      <button class="option-btn" data-action="buy-remove" ${s.removed || state.gold < s.removePrice ? "disabled" : ""}>
        ✂ Card removal — 🪙 ${s.removePrice}
        <small>${s.removed ? "Already used this visit." : "Remove one card from your deck for good."}</small></button>
      <button class="skip-btn" data-action="leave-room">Leave the market →</button>
    </div></div>
  </section>`;
}

function restScreen(state) {
  if (state.restMode === "upgrade" || state.restMode === "remove") {
    const verb = state.restMode === "upgrade" ? "upgrade" : "remove";
    const cards = state.deck.map((card, i) => {
      const done = verb === "upgrade" && card.up;
      return cardHtml(card, { action: "rest-pick", index: i, cls: done ? "unplayable" : "" });
    }).join("");
    return `<section class="screen">${topBar(state)}
      <div class="screen panel-screen"><div class="panel">
        <h2>${verb === "upgrade" ? "🔨 TRIM THE WICK" : "✂ LET IT SINK"}</h2>
        <p class="panel-sub">Choose a card to ${verb}:</p>
        <div class="deck-grid">${cards}</div>
        <button class="skip-btn" data-action="rest-back">← Back</button>
      </div></div>
    </section>`;
  }
  const heal = state.restHeal;
  return `<section class="screen">${topBar(state)}
    <div class="screen panel-screen"><div class="panel">
      <h2>🔥 A DRY LANDING</h2>
      <p class="panel-sub">A brazier still burns here. The tide cannot reach this stair — yet.</p>
      <button class="option-btn" data-action="rest-heal" ${state.hp >= state.maxHp ? "disabled" : ""}>
        🛌 Rest — heal ${heal} HP<small>Wake at ${Math.min(state.maxHp, state.hp + heal)} / ${state.maxHp} HP.</small></button>
      <button class="option-btn" data-action="rest-upgrade">
        🔨 Trim the wick — upgrade a card<small>One card burns brighter for the rest of the run.</small></button>
    </div></div>
  </section>`;
}

function eventScreen(state) {
  const ev = state.event;
  return `<section class="screen">${topBar(state)}
    <div class="screen panel-screen"><div class="panel">
      <h2>${ev.icon} ${esc(ev.title)}</h2>
      <p class="panel-sub" style="max-width:780px;margin-left:auto;margin-right:auto">${esc(ev.text)}</p>
      ${ev.choices.map((choice, i) => `<button class="option-btn" data-action="event-choice"
        data-index="${i}" ${choice.disabled ? "disabled" : ""}>${esc(choice.label)}
        <small>${esc(choice.hint)}</small></button>`).join("")}
    </div></div>
  </section>`;
}

function titleScreen(state) {
  return `<section class="screen title-screen">
    <h1>EMBERWICK</h1>
    <h2>— THE DROWNED SPIRE —</h2>
    <p>You are the last <b>Lamplighter</b>. The sea swallowed the spire, its bells,
       and everyone who kept them. Climb 12 flooded floors, build a deck from
       cinders and salt, and ring the great bell before the tide rings you.</p>
    <button class="big-btn" data-action="start-run">🕯 LIGHT THE LAMP — START RUN</button>
    <div class="title-keys">🖱 Click a card, then click its target · <b>1–9</b> play cards ·
      <b>E</b> end turn · <b>D</b> view deck · Seed ${state.seed}</div>
  </section>`;
}

function endScreen(state, won) {
  const s = state.stats;
  return `<section class="screen">${topBar(state)}
    <div class="screen panel-screen"><div class="panel">
      <h2>${won ? "🔔 THE BELL RINGS AGAIN" : "🌊 THE TIDE TAKES YOU"}</h2>
      <p class="panel-sub">${won
        ? "Dawn breaks over the water. Every window in the spire burns gold, and the drowned, at last, can rest."
        : "Your lamp gutters out on the flooded stair. Somewhere below, the sea keeps your cards."}</p>
      <div class="end-stats">
        <span class="loot-pill">🗼 Floor ${Math.min(state.floor + 1, MAP_FLOORS + 1)}</span>
        <span class="loot-pill">⚔ ${s.kills} foes dissolved</span>
        <span class="loot-pill">🂠 ${s.cardsPlayed} cards played</span>
        <span class="loot-pill">🪙 ${state.gold} gold</span>
        <span class="loot-pill">✨ ${state.relics.length} relics</span>
      </div>
      <button class="big-btn" data-action="restart">🕯 NEW RUN — NEW SEED</button>
    </div></div>
  </section>`;
}

function overlayHtml(state) {
  if (state.overlay === "deck") {
    const sorted = state.deck.slice().sort((a, b) =>
      cardView(a).name.localeCompare(cardView(b).name));
    return `<div class="overlay"><div class="panel">
      <h2>🂠 YOUR DECK (${state.deck.length})</h2>
      <p class="panel-sub">Every card you will draw this run.</p>
      <div class="deck-grid">${sorted.map((card) => cardHtml(card)).join("")}</div>
      <button class="skip-btn" data-action="close-overlay">Close (Esc)</button>
    </div></div>`;
  }
  if (state.overlay === "help") {
    return `<div class="overlay"><div class="panel">
      <h2>🕯 HOW TO PLAY</h2>
      <div class="help-text">
        <p><b>Goal:</b> climb the branching spire map and defeat the Drowned Bellkeeper at the top.</p>
        <p><b>Combat:</b> each turn you gain <b>3 Energy</b> and draw <b>5 cards</b>. Click a card to play it;
           attacks then ask you to click an enemy. <b>Block</b> absorbs damage and fades next turn.</p>
        <p><b>Intents:</b> the badge over each enemy shows exactly what it will do — plan around it.</p>
        <p><b>Statuses:</b> ☠ <b>Exposed</b> takes +50% damage · ↓ <b>Sapped</b> deals −25% ·
           🧪 <b>Brine</b> ticks damage each turn · ▲ <b>Might</b> adds attack damage.</p>
        <p><b>Build:</b> after fights, draft 1 of 3 cards. Elites drop <b>relics</b> with passive powers.
           Rest to heal or upgrade; spend gold at the Tide-Market; gamble at events.</p>
        <p><b>Keys:</b> 1–9 play a card · E / Space end turn · D deck · Esc cancel / close.</p>
      </div>
      <button class="skip-btn" data-action="close-overlay">Close (Esc)</button>
    </div></div>`;
  }
  return "";
}

function renderGame(state) {
  let body = "";
  if (state.screen === "title") body = titleScreen(state);
  else if (state.screen === "map") body = mapScreen(state);
  else if (state.screen === "combat") body = combatScreen(state);
  else if (state.screen === "reward") body = rewardScreen(state);
  else if (state.screen === "shop") body = shopScreen(state);
  else if (state.screen === "rest") body = restScreen(state);
  else if (state.screen === "event") body = eventScreen(state);
  else if (state.screen === "victory") body = endScreen(state, true);
  else if (state.screen === "defeat") body = endScreen(state, false);
  return `${backgroundSvg()}${body}${overlayHtml(state)}`;
}
EW.esc = esc;
EW.cardHtml = cardHtml;
EW.renderGame = renderGame;
})();
