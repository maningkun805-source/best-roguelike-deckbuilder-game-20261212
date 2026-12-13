// All artwork is hand-drawn inline SVG: the drowned spire backdrop, the
// lamplighter hero, nine enemy silhouettes and card illustrations.

window.EW = window.EW || {};
(() => {
const EW = window.EW;
function backgroundSvg() {
  let stars = "";
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % 1280, y = (i * 97) % 330, r = 1 + (i % 3) * 0.7;
    stars += `<circle cx="${x}" cy="${y}" r="${r}" fill="#cfe9f2" opacity="${0.25 + (i % 5) * 0.13}"/>`;
  }
  let windows = "";
  for (let i = 0; i < 26; i++) {
    const x = 1005 + (i * 37) % 130, y = 120 + i * 19;
    windows += `<rect x="${x}" y="${y}" width="7" height="11" rx="3" fill="${i % 3 ? "#ffd98a" : "#31586a"}" opacity="0.9"/>`;
  }
  let waves = "";
  for (let i = 0; i < 9; i++) {
    const y = 560 + i * 26;
    waves += `<path d="M0 ${y} Q 160 ${y - 16} 320 ${y} T 640 ${y} T 960 ${y} T 1280 ${y}" fill="none" stroke="#2c7d94" stroke-width="3" opacity="${0.5 - i * 0.045}"/>`;
  }
  return `<svg class="bg-art" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <radialGradient id="moonGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffeec4" stop-opacity="0.95"/>
        <stop offset="35%" stop-color="#f7d98a" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#f7d98a" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="spireGrad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#0b2c3a"/><stop offset="55%" stop-color="#123f52"/>
        <stop offset="100%" stop-color="#071e29"/>
      </linearGradient>
    </defs>
    ${stars}
    <circle cx="212" cy="118" r="150" fill="url(#moonGlow)"/>
    <circle cx="212" cy="118" r="52" fill="#f9e7bb"/>
    <circle cx="192" cy="102" r="9" fill="#e8d09a"/><circle cx="232" cy="134" r="6" fill="#e8d09a"/>
    <g transform="translate(64,0)"><path d="M980 800 L1006 210 L1044 96 L1072 210 L1108 800 Z" fill="url(#spireGrad)"/>
    <path d="M1018 210 L1044 96 L1070 210 Z" fill="#0a2a39"/>
    <rect x="1032" y="66" width="24" height="34" rx="5" fill="#ffd98a"/>
    <path d="M1044 40 L1062 68 L1026 68 Z" fill="#071e29"/>
    ${windows}</g>
    <path d="M0 800 L0 640 Q 300 590 640 626 T 1280 612 L1280 800 Z" fill="#06222f" opacity="0.92"/>
    ${waves}
    <ellipse cx="640" cy="640" rx="560" ry="46" fill="#0d3d4f" opacity="0.55"/>
  </svg>`;
}

function heroSvg() {
  return `<svg viewBox="0 0 240 280" aria-hidden="true">
    <defs><radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff0c0" stop-opacity="0.95"/>
      <stop offset="45%" stop-color="#ffb84d" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#ffb84d" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="118" cy="268" rx="74" ry="10" fill="#000" opacity="0.4"/>
    <path d="M118 62 C 84 78 70 128 66 268 L 172 268 C 166 150 152 82 118 62 Z" fill="#1d5c6e"/>
    <path d="M118 62 C 96 76 84 130 80 268 L 118 268 Z" fill="#17495a"/>
    <path d="M66 268 L172 268 L164 238 L74 238 Z" fill="#f2a63b"/>
    <circle cx="118" cy="58" r="27" fill="#f0c8a0"/>
    <path d="M84 52 Q118 12 152 52 L162 60 Q118 44 74 60 Z" fill="#7a4a12"/>
    <rect x="100" y="20" width="36" height="30" rx="6" fill="#8a5a1a"/>
    <circle cx="108" cy="58" r="3.4" fill="#241503"/><circle cx="128" cy="58" r="3.4" fill="#241503"/>
    <path d="M108 72 Q118 78 128 72" stroke="#8a5a3a" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M150 110 Q196 96 204 66" stroke="#f0c8a0" stroke-width="13" fill="none" stroke-linecap="round"/>
    <line x1="204" y1="66" x2="204" y2="96" stroke="#5d3d10" stroke-width="5"/>
    <circle cx="204" cy="126" r="52" fill="url(#lampGlow)"/>
    <rect x="186" y="96" width="36" height="52" rx="7" fill="#2b1c08"/>
    <rect x="192" y="103" width="24" height="38" rx="5" fill="#ffd98a"/>
    <path d="M204 112 Q214 126 204 140 Q194 126 204 112Z" fill="#f2762e"/>
    <path d="M86 118 Q58 150 54 196" stroke="#f0c8a0" stroke-width="13" fill="none" stroke-linecap="round"/>
    <rect x="96" y="150" width="44" height="12" rx="5" fill="#7a4a12"/>
    <rect x="112" y="148" width="13" height="16" rx="3" fill="#ffd98a"/>
  </svg>`;
}

const ENEMY_SHAPES = {
  kelp: (c) => `<path d="M120 30 C90 90 150 130 110 200 C90 235 100 260 96 272 L150 272 C140 210 170 160 145 100 C132 68 138 44 120 30Z" fill="${c}"/>
    <path d="M70 272 C60 200 30 170 44 110 C70 150 84 200 92 272Z" fill="${c}" opacity="0.75"/>
    <path d="M176 272 C186 205 214 175 202 118 C178 155 164 205 158 272Z" fill="${c}" opacity="0.75"/>
    <circle cx="112" cy="96" r="7" fill="#eafff2"/><circle cx="140" cy="96" r="7" fill="#eafff2"/>
    <path d="M108 128 Q126 142 146 128" stroke="#0b2e1e" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  cantor: (c) => `<path d="M120 36 C82 60 66 150 60 272 L182 272 C174 150 158 60 120 36Z" fill="${c}"/>
    <path d="M120 36 C98 54 88 90 86 130 L154 130 C152 90 142 54 120 36Z" fill="#0d2233"/>
    <circle cx="106" cy="92" r="6" fill="#ffe9b8"/><circle cx="134" cy="92" r="6" fill="#ffe9b8"/>
    <ellipse cx="120" cy="118" rx="10" ry="14" fill="#ffe9b8"/>
    <path d="M168 150 q34 10 30 44 l-52 0 q-4-34 22-44Z" fill="#c9a13b"/>
    <circle cx="173" cy="202" r="8" fill="#7a5a12"/>
    <path d="M60 272 L182 272 L176 240 L66 240Z" fill="#0d2233" opacity="0.55"/>`,
  brute: (c) => `<ellipse cx="120" cy="168" rx="92" ry="104" fill="${c}"/>
    <path d="M36 168 Q120 60 204 168 Q120 128 36 168Z" fill="#8a4f34"/>
    <circle cx="76" cy="120" r="17" fill="#e8d9c0"/><circle cx="122" cy="96" r="21" fill="#e8d9c0"/>
    <circle cx="166" cy="124" r="15" fill="#e8d9c0"/><circle cx="98" cy="150" r="12" fill="#d9c4a4"/>
    <circle cx="152" cy="156" r="11" fill="#d9c4a4"/>
    <circle cx="96" cy="196" r="7" fill="#2b1206"/><circle cx="144" cy="196" r="7" fill="#2b1206"/>
    <path d="M92 232 Q120 216 148 232" stroke="#2b1206" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M28 210 q-16 40 8 62 l26-8 q-18-26-14-54Z" fill="${c}"/>
    <path d="M212 210 q16 40-8 62 l-26-8 q18-26 14-54Z" fill="${c}"/>`,
  eel: (c) => `<path d="M52 272 C40 190 120 210 128 150 C134 104 84 92 96 48 C104 20 140 8 164 26 C196 50 184 96 160 118 C196 140 196 200 168 272Z" fill="${c}"/>
    <path d="M96 48 C104 20 140 8 164 26 C150 30 128 44 120 66 C106 62 98 56 96 48Z" fill="#bff2e8"/>
    <circle cx="140" cy="52" r="7" fill="#06222f"/>
    <path d="M150 78 Q168 84 178 72" stroke="#06222f" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M158 84 l6 14 l7-12Z" fill="#fff"/><path d="M140 88 l5 12 l6-11Z" fill="#fff"/>
    <path d="M84 200 q26 14 52 2 M92 232 q24 12 46 0" stroke="#0b3d3a" stroke-width="6" fill="none"/>`,
  thief: (c) => `<path d="M120 66 C88 84 76 160 72 272 L170 272 C164 160 152 84 120 66Z" fill="#3c3a52"/>
    <path d="M84 92 Q120 40 156 92 L146 108 Q120 78 94 108Z" fill="${c}"/>
    <circle cx="106" cy="104" r="6" fill="#ffe9b8"/><circle cx="134" cy="104" r="6" fill="#ffe9b8"/>
    <path d="M104 128 Q120 120 136 128" stroke="#ffe9b8" stroke-width="4" fill="none" stroke-linecap="round"/>
    <rect x="168" y="150" width="17" height="52" rx="4" fill="#f3e9d2"/>
    <path d="M176 122 Q188 140 176 152 Q164 140 176 122Z" fill="#f2762e"/>
    <circle cx="176" cy="140" r="34" fill="#ffb84d" opacity="0.28"/>
    <path d="M66 190 q-24 30-12 58 l24-4 q-8-28 4-46Z" fill="#3c3a52"/>
    <circle cx="88" cy="222" r="15" fill="#c9a13b"/><text x="88" y="229" text-anchor="middle" font-size="16" font-weight="bold" fill="#5d3d10">G</text>`,
  revenant: (c) => `<path d="M84 96 L156 96 L168 272 L72 272Z" fill="#4a3a3a"/>
    <path d="M84 96 L156 96 L160 150 L80 150Z" fill="${c}"/>
    <rect x="92" y="34" width="56" height="66" rx="16" fill="#6e5a52"/>
    <rect x="100" y="62" width="40" height="9" rx="4" fill="#140b08"/>
    <circle cx="110" cy="66" r="4" fill="#ff7a5a"/><circle cx="130" cy="66" r="4" fill="#ff7a5a"/>
    <path d="M120 34 L120 8 M104 14 L120 34 L136 14" stroke="${c}" stroke-width="7" fill="none"/>
    <path d="M168 120 L222 40 L232 48 L186 140Z" fill="#c8d4da"/>
    <rect x="158" y="132" width="34" height="10" rx="4" transform="rotate(-52 175 137)" fill="#7a4a12"/>
    <circle cx="120" cy="188" r="17" fill="none" stroke="${c}" stroke-width="7"/>`,
  abbess: (c) => `<path d="M120 22 C76 52 58 160 52 272 L190 272 C182 160 164 52 120 22Z" fill="${c}"/>
    <path d="M120 22 C92 44 80 96 78 150 L162 150 C160 96 148 44 120 22Z" fill="#1c1433"/>
    <circle cx="105" cy="92" r="6.5" fill="#e6dcff"/><circle cx="135" cy="92" r="6.5" fill="#e6dcff"/>
    <path d="M108 122 Q120 130 132 122" stroke="#e6dcff" stroke-width="4" fill="none"/>
    <path d="M70 60 Q120 6 172 60 L162 44 Q120 2 80 44Z" fill="#e6dcff"/>
    <path d="M52 272 L190 272 L182 232 L60 232Z" fill="#1c1433" opacity="0.6"/>
    <circle cx="120" cy="196" r="20" fill="none" stroke="#ffd98a" stroke-width="6"/>
    <path d="M120 182 L120 210 M108 196 L132 196" stroke="#ffd98a" stroke-width="6"/>`,
  colossus: (c) => `<path d="M56 272 L66 120 L96 66 L150 58 L186 116 L192 272Z" fill="${c}"/>
    <path d="M66 120 L120 96 L186 116 L178 170 L74 170Z" fill="#2c5a7d"/>
    <circle cx="102" cy="132" r="8" fill="#bfe9ff"/><circle cx="144" cy="132" r="8" fill="#bfe9ff"/>
    <path d="M96 196 L150 196 L142 220 L104 220Z" fill="#0d2c40"/>
    <path d="M40 272 L48 160 L72 150 L76 272Z" fill="${c}"/><path d="M196 272 L200 160 L176 150 L172 272Z" fill="${c}"/>
    <path d="M84 66 q10-30 36-34 q28 2 36 30 q-36-14-72 4Z" fill="#4fae7d"/>
    <circle cx="88" cy="86" r="10" fill="#e8d9c0"/><circle cx="162" cy="80" r="8" fill="#e8d9c0"/>`,
  bellkeeper: (c) => `<path d="M120 30 C76 44 58 110 52 196 L38 236 L202 236 L188 196 C182 110 164 44 120 30Z" fill="#8a6a2c"/>
    <path d="M120 30 C88 42 72 100 66 190 L52 226 L90 226 C92 140 102 66 120 30Z" fill="#c9a13b"/>
    <rect x="34" y="232" width="172" height="20" rx="9" fill="#5d4512"/>
    <circle cx="120" cy="272" r="17" fill="#3c2c08"/>
    <circle cx="96" cy="116" r="9" fill="#2b1c08"/><circle cx="144" cy="116" r="9" fill="#2b1c08"/>
    <circle cx="99" cy="113" r="3" fill="#ffb3a0"/><circle cx="147" cy="113" r="3" fill="#ffb3a0"/>
    <path d="M92 162 Q120 146 148 162" stroke="#2b1c08" stroke-width="8" fill="none" stroke-linecap="round"/>
    <path d="M70 84 q50-22 100 0" stroke="${c}" stroke-width="9" fill="none"/>
    <path d="M44 150 q-30 34-18 76 l28-6 q-8-36 6-60Z" fill="#5d4512"/>
    <path d="M196 150 q30 34 18 76 l-28-6 q8-36-6-60Z" fill="#5d4512"/>`,
};

function enemySvg(art, hue) {
  const shape = ENEMY_SHAPES[art] || ENEMY_SHAPES.kelp;
  return `<svg viewBox="0 0 240 280" aria-hidden="true">
    <ellipse cx="120" cy="270" rx="80" ry="10" fill="#000" opacity="0.42"/>${shape(hue)}</svg>`;
}

const CARD_ICONS = {
  flame: "🔥", lantern: "🏮", flask: "🧪", spark: "✨", arc: "🌙", wave: "🌊",
  dagger: "🗡", harpoon: "⚓", salt: "🧂", wall: "🧱", wind: "💨", flare: "🎆",
  kindling: "🪵", wick: "🕯", needle: "🪡", mist: "🌫", anchor: "⚓", swing: "🔦",
  mirror: "🪞", storm: "⛈", breath: "🌬", ration: "🍞", fuse: "🧨", grave: "⚰",
  dawn: "🌅", undertow: "🌀", wax: "🟠", prism: "🔺", scavenge: "🧺", bell: "🔔",
};
const CARD_SCENES = {
  attack: ["#7a2410", "#c6531f", "#f2a63b"],
  skill: ["#14455a", "#1d7d74", "#7dd4b8"],
  power: ["#33204f", "#6a4a9e", "#c9a8f2"],
};

function cardArtSvg(icon, type) {
  const [deep, mid, bright] = CARD_SCENES[type] || CARD_SCENES.skill;
  const glyph = CARD_ICONS[icon] || "✦";
  return `<svg viewBox="0 0 160 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="cg-${icon}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${mid}"/><stop offset="100%" stop-color="${deep}"/>
    </linearGradient></defs>
    <rect width="160" height="104" fill="url(#cg-${icon})"/>
    <circle cx="80" cy="54" r="40" fill="${bright}" opacity="0.35"/>
    <circle cx="80" cy="54" r="27" fill="${bright}" opacity="0.4"/>
    <path d="M0 92 Q40 78 80 90 T160 88 L160 104 L0 104Z" fill="#000" opacity="0.28"/>
    <text x="80" y="76" text-anchor="middle" font-size="54">${glyph}</text>
  </svg>`;
}
EW.backgroundSvg = backgroundSvg;
EW.heroSvg = heroSvg;
EW.enemySvg = enemySvg;
EW.cardArtSvg = cardArtSvg;
})();
