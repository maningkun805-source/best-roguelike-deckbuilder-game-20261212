// The spire map: 12 branching floors of rooms ending in the boss at the top.
// Each node links to the nearest nodes on the floor above, so routes weave.


window.EW = window.EW || {};
(() => {
const EW = window.EW;
const { randInt, weightedPick, chance } = EW;
const MAP_FLOORS = 12;

function roomType(rng, row) {
  if (row === 0) return "combat";
  if (row === MAP_FLOORS - 1) return "rest"; // a breather before the boss
  if (row === 5) return weightedPick(rng, [["elite", 2], ["combat", 2], ["event", 1]]);
  return weightedPick(rng, [
    ["combat", 46], ["event", 16], ["elite", 13], ["rest", 13], ["shop", 12],
  ]);
}

function generateMap(rng) {
  const rows = [];
  for (let row = 0; row < MAP_FLOORS; row++) {
    const count = row === MAP_FLOORS - 1 ? 2 : randInt(rng, 3, 4);
    const nodes = [];
    for (let col = 0; col < count; col++) {
      const spread = count === 1 ? 0.5 : col / (count - 1);
      nodes.push({
        row, col,
        x: 0.17 + spread * 0.66 + (rng() - 0.5) * 0.06,
        type: roomType(rng, row),
        next: [], visited: false,
      });
    }
    rows.push(nodes);
  }
  const boss = { row: MAP_FLOORS, col: 0, x: 0.5, type: "boss", next: [], visited: false };
  rows.push([boss]);

  for (let row = 0; row < MAP_FLOORS; row++) {
    const above = rows[row + 1];
    for (const node of rows[row]) {
      const sorted = above.slice().sort((a, b) =>
        Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].col);
      if (sorted[1] && (chance(rng, 0.55) || Math.abs(sorted[1].x - node.x) < 0.16)) {
        node.next.push(sorted[1].col);
      }
      node.next = [...new Set(node.next)].sort((a, b) => a - b);
    }
    // No orphan rooms: every node above needs at least one path up to it.
    for (const target of above) {
      const linked = rows[row].some((n) => n.next.includes(target.col));
      if (!linked) {
        const nearest = rows[row].slice().sort((a, b) =>
          Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next = [...new Set([...nearest.next, target.col])].sort((a, b) => a - b);
      }
    }
  }
  return rows;
}

function reachableNodes(state) {
  if (!state.pos) return state.map[0];
  const here = state.map[state.pos.row][state.pos.col];
  return here.next.map((col) => state.map[state.pos.row + 1][col]);
}

const ROOM_ICONS = {
  combat: "⚔", elite: "💀", rest: "🔥", shop: "🪙", event: "?", boss: "🔔",
};
const ROOM_LABELS = {
  combat: "Fight", elite: "Elite", rest: "Rest", shop: "Shop", event: "Event", boss: "BOSS",
};
EW.MAP_FLOORS = MAP_FLOORS;
EW.generateMap = generateMap;
EW.reachableNodes = reachableNodes;
EW.ROOM_ICONS = ROOM_ICONS;
EW.ROOM_LABELS = ROOM_LABELS;
})();
