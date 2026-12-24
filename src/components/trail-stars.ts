// 報頭拖尾的小物：紫微斗數十四主星的擬物小圖（簡化成扁平 SVG），加上幾個 Chris 自己的東西。
// 每顆星一個 48×48 的圖；破軍有三種（船、魯班鎖、捲尺），出場時隨機挑一種。
// 圖都用同一組描邊和臉，看起來是同一套。

const L = '#5a4636'; // 描邊色
const S = `stroke="${L}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"`;

type Face = 'happy' | 'dot' | 'sleep' | 'wink' | 'grumpy' | 'sharp';

// 臉：cx, cy 是兩眼中間，w 是兩眼距離的一半
function face(cx: number, cy: number, kind: Face, w = 4.5, blush = true): string {
  const e = (x: number) => {
    switch (kind) {
      case 'dot': return `<circle cx="${x}" cy="${cy}" r="1.1" fill="${L}"/>`;
      case 'sleep': return `<path d="M${x - 1.8} ${cy - 0.6}q1.8 1.8 3.6 0" fill="none" ${S} stroke-width="1.1"/>`;
      default: return `<path d="M${x - 1.8} ${cy + 0.6}q1.8 -2 3.6 0" fill="none" ${S} stroke-width="1.1"/>`;
    }
  };
  let eyes = e(cx - w) + e(cx + w);
  if (kind === 'wink') eyes = e(cx - w) + `<circle cx="${cx + w}" cy="${cy}" r="1.1" fill="${L}"/>`;
  if (kind === 'grumpy' || kind === 'sharp') {
    const r = kind === 'sharp' ? 1.6 : 1.1;
    eyes = `<circle cx="${cx - w}" cy="${cy + 0.4}" r="${r}" fill="${L}"/><circle cx="${cx + w}" cy="${cy + 0.4}" r="${r}" fill="${L}"/>`
      + `<path d="M${cx - w - 2} ${cy - 2.2}l3.4 1.2M${cx + w + 2} ${cy - 2.2}l-3.4 1.2" ${S} stroke-width="1.1"/>`;
  }
  const mouth = kind === 'grumpy'
    ? `<path d="M${cx - 1.6} ${cy + 3.6}q1.6 -1.2 3.2 0" fill="none" ${S} stroke-width="1.1"/>`
    : `<path d="M${cx - 1.6} ${cy + 2.6}q1.6 1.6 3.2 0" fill="none" ${S} stroke-width="1.1"/>`;
  const cheeks = blush
    ? `<ellipse cx="${cx - w - 2.2}" cy="${cy + 2.6}" rx="1.6" ry="1" fill="#f19a9a" opacity=".75"/><ellipse cx="${cx + w + 2.2}" cy="${cy + 2.6}" rx="1.6" ry="1" fill="#f19a9a" opacity=".75"/>`
    : '';
  return cheeks + eyes + mouth;
}

const svg = (body: string) => `<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">${body}</svg>`;

export type Trinket = { id: string; name: string; svg?: string; emoji?: string };

export const STARS: Trinket[] = [
  {
    id: 'ziwei', name: '紫微．皇冠',
    svg: svg(`<path d="M8 36 6 15l9 9 9-14 9 14 9-9-2 21z" fill="#8e6cc7" ${S}/>`
      + `<rect x="7" y="35" width="34" height="5" rx="2" fill="#e2b84a" ${S}/>`
      + `<circle cx="6" cy="14" r="2.4" fill="#e2b84a" ${S}/><circle cx="24" cy="9" r="2.4" fill="#e2b84a" ${S}/><circle cx="42" cy="14" r="2.4" fill="#e2b84a" ${S}/>`
      + face(24, 28, 'sleep')),
  },
  {
    id: 'tianji', name: '天機．懷錶指南針',
    svg: svg(`<circle cx="24" cy="8" r="3.4" fill="none" stroke="#c9a347" stroke-width="2.4"/><rect x="21" y="9" width="6" height="5" rx="1.5" fill="#e2b84a" ${S}/>`
      + `<circle cx="24" cy="28" r="16" fill="#e2b84a" ${S}/><circle cx="24" cy="28" r="13" fill="#a9cbe6"/><circle cx="24" cy="28" r="10.5" fill="#fbf4e4" ${S} stroke-width="1"/>`
      + `<path d="M24 28 31 19l-5 10z" fill="#d6524a"/><path d="M24 28 17 37l5-10z" fill="#4a6fa5"/><circle cx="24" cy="28" r="1.6" fill="#c9a347"/>`),
  },
  {
    id: 'taiyang', name: '太陽．暖暖包',
    svg: svg(`<path d="M37 31q7 1 6 8t-6 4" fill="none" stroke="#d6524a" stroke-width="2.6" stroke-linecap="round"/>`
      + `<path d="M24 6c9 0 15 11 15 21s-6 15-15 15S9 37 9 27 15 6 24 6z" fill="#f5c142" ${S}/>`
      + `<ellipse cx="18" cy="15" rx="3" ry="4.5" fill="#fff" opacity=".45"/>`
      + face(24, 26, 'happy')),
  },
  {
    id: 'wuqu', name: '武曲．鐵撲滿',
    svg: svg(`<rect x="10" y="10" width="28" height="28" rx="4" fill="#9aa1a8" ${S}/>`
      + `<rect x="18" y="13" width="12" height="2.4" rx="1" fill="${L}"/>`
      + `<circle cx="13.5" cy="13.5" r="1" fill="${L}"/><circle cx="34.5" cy="13.5" r="1" fill="${L}"/><circle cx="13.5" cy="34.5" r="1" fill="${L}"/><circle cx="34.5" cy="34.5" r="1" fill="${L}"/>`
      + `<path d="M24 10l-5-4v6zM24 10l5-4v6z" fill="#d6524a" ${S} stroke-width="1"/>`
      + `<path d="M10 26H6M38 26h4M17 38v4M31 38v4" ${S} stroke-width="2.4"/>`
      + face(24, 24, 'grumpy', 5, false)),
  },
  {
    id: 'lianzhen', name: '廉貞．小鬧鐘',
    svg: svg(`<path d="M24 9l-5-4v7zM24 9l5-4v7z" fill="#d6524a" ${S} stroke-width="1"/>`
      + `<rect x="9" y="10" width="30" height="29" rx="10" fill="#2f2f33" ${S}/>`
      + `<circle cx="19" cy="14" r="1.1" fill="#e2584a"/><circle cx="24" cy="14" r="1.1" fill="#f5c142"/><circle cx="29" cy="14" r="1.1" fill="#6cc28a"/>`
      + `<ellipse cx="24" cy="26" rx="11" ry="9" fill="#f6f1e6"/>`
      + `<path d="M15 41h5M28 41h5" ${S} stroke="#2f2f33" stroke-width="3"/>`
      + face(24, 25, 'sharp', 4.6, false)),
  },
  {
    id: 'tiantong', name: '天同．布丁',
    svg: svg(`<path d="M13 29c0-12 4-18 11-18s11 6 11 18z" fill="#f7dc8a" ${S}/>`
      + `<path d="M15.6 15q8.4-6 16.8 0q-2 2.4-3.6.6q-2.6 2.4-4.6 0q-2.6 2.4-4.6 0q-2 2-4-.6z" fill="#c9813a" ${S} stroke-width="1"/>`
      + `<path d="M21 10.6q3-6 6 0q-3 2-6 0z" fill="#fff" ${S} stroke-width="1"/>`
      + `<path d="M8 29h32l-3 12H11z" fill="#a8dcc9" ${S}/><path d="M15 31v8M20 31v8M28 31v8M33 31v8" stroke="#fff" stroke-width="1.4" opacity=".7"/>`
      + face(24, 22, 'sleep', 4, true)),
  },
  {
    id: 'tianfu', name: '天府．木寶盒',
    svg: svg(`<rect x="8" y="16" width="32" height="23" rx="3" fill="#c98f55" ${S}/>`
      + `<path d="M8 22h32" ${S}/><rect x="21.5" y="19.5" width="5" height="5" rx="1" fill="#e2b84a" ${S} stroke-width="1"/>`
      + `<path d="M13 16v23M35 16v23" stroke="#3f7d55" stroke-width="2.6"/>`
      + `<path d="M24 15q-9-8-9 0t9 0q9-8 9 0t-9 0z" fill="#3f7d55" ${S} stroke-width="1"/>`
      + `<path d="M11 39v3M37 39v3" ${S} stroke-width="2.4"/>`
      + face(24, 30, 'happy', 4.6)),
  },
  {
    id: 'tianliang', name: '天梁．小洋傘',
    svg: svg(`<path d="M24 26v11q0 5 4 5t4-4" fill="none" stroke="#9a6a3c" stroke-width="2.6" stroke-linecap="round"/>`
      + `<path d="M5 26Q6 8 24 7q18 1 19 19q-3-3-6.3 0q-3-3-6.3 0q-3.2-3-6.4 0q-3.2-3-6.3 0q-3.4-3-6.4 0z" fill="#f3ead6" ${S}/>`
      + `<path d="M24 7q-6 8-6.4 19M24 7q6 8 6.3 19" fill="none" ${S} stroke-width="1"/>`
      + `<path d="M24 7Q10 10 11.4 26Q8 24 5 26Q6 8 24 7zM24 7q14 3 12.7 19q3-2 6.3 0q-1-18-19-19z" fill="#9fc7ad" ${S} stroke-width="1"/>`
      + `<line x1="24" y1="3" x2="24" y2="7" ${S} stroke-width="2"/>`
      + `<circle cx="20" cy="18" r="2.6" fill="none" stroke="#c9a347" stroke-width="1.1"/><circle cx="28" cy="18" r="2.6" fill="none" stroke="#c9a347" stroke-width="1.1"/><path d="M22.6 18h2.8" stroke="#c9a347" stroke-width="1.1"/>`
      + `<path d="M18.8 18.4q1.2-1.2 2.4 0M26.8 18.4q1.2-1.2 2.4 0M22.6 21.4q1.4 1.2 2.8 0" fill="none" ${S} stroke-width="1"/>`),
  },
  {
    id: 'taiyin', name: '太陰．月亮燈',
    svg: svg(`<ellipse cx="24" cy="41" rx="12" ry="3.6" fill="#a8dcc9" ${S}/>`
      + `<path d="M28 4C16 6 10 15 11 25s9 15 19 14C20 34 16 27 16 20s4-13 12-16z" fill="#bcd6ef" ${S}/>`
      + `<path d="M14 18q1.6 1.6 3.2 0M14.4 25q1.4 1.2 2.8 0" fill="none" ${S} stroke-width="1"/>`
      + `<ellipse cx="13" cy="21.6" rx="1.4" ry=".9" fill="#f19a9a" opacity=".75"/>`),
  },
  {
    id: 'tianxiang', name: '天相．印章',
    svg: svg(`<ellipse cx="24" cy="11" rx="9" ry="7" fill="#b98250" ${S}/>`
      + `<path d="M17 16h14q-3 6-1 10q5 4 5 9H13q0-5 5-9q2-4-1-10z" fill="#f6f1e6" ${S}/>`
      + `<path d="M17.6 20h12.8" stroke="#8fc4a6" stroke-width="2.4"/>`
      + `<rect x="11" y="35" width="26" height="6" rx="2" fill="#bfc4c9" ${S}/>`
      + face(24, 29, 'happy', 4)),
  },
  {
    id: 'jumen', name: '巨門．鑰匙放大鏡',
    svg: svg(`<rect x="21.5" y="23" width="5" height="20" rx="1.5" fill="#2f4c7a" ${S}/>`
      + `<path d="M26.5 32h5v3h-2v3h-3M26.5 39h4v3h-4" fill="#e2b84a" ${S} stroke-width="1"/>`
      + `<circle cx="24" cy="14" r="11" fill="#2f4c7a" ${S}/><circle cx="24" cy="14" r="7.4" fill="#dff1f7" ${S} stroke-width="1"/>`
      + `<path d="M19.6 11.6q1.6-2.6 4-3" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`
      + face(24, 14.5, 'dot', 2.8, false)),
  },
  {
    id: 'tanlang', name: '貪狼．萬花筒',
    svg: svg(`<rect x="14" y="7" width="20" height="36" rx="3" fill="#f6efe0" ${S}/>`
      + `<path d="M14 15l5 6 5-6 5 6 5-6M14 31l5 6 5-6 5 6 5-6" fill="none" stroke="#e98fa6" stroke-width="2.4"/><path d="M14 21l5 5 5-5 5 5 5-5" fill="none" stroke="#7fc4d6" stroke-width="2.4"/>`
      + `<rect x="13" y="4" width="22" height="5" rx="2" fill="#e2b84a" ${S}/>`
      + `<path d="M34 12q7-3 6 3M34 12q5 5 0 8" fill="none" stroke="#f5c142" stroke-width="2"/>`
      + `<rect x="17" y="22" width="14" height="10" rx="4" fill="#f6efe0"/>`
      + face(24, 26, 'wink', 3.6)),
  },
  {
    id: 'qisha', name: '七殺．哨子',
    svg: svg(`<path d="M30 5a5 5 0 1 1 6 7" fill="none" stroke="#6a6f75" stroke-width="2.4" stroke-linecap="round"/>`
      + `<path d="M14 14q4-8 13-6t11 12v17q0 5-6 5H14q-6 0-6-6v-6q0-4 4-5z" fill="#d6524a" ${S}/>`
      + `<rect x="4" y="27" width="11" height="6" rx="2" fill="#b43e38" ${S}/>`
      + `<rect x="5.5" y="29" width="7" height="2.4" rx="1" fill="${L}"/>`
      + face(25, 20, 'grumpy', 4.4, false)),
  },
];

export const POJUN: Trinket[] = [
  {
    id: 'pojun-boat', name: '破軍．小木船',
    svg: svg(`<rect x="22" y="9" width="4" height="9" fill="#c9a347" ${S} stroke-width="1"/><rect x="17" y="17" width="14" height="9" rx="2" fill="#f5c142" ${S}/>`
      + `<rect x="20" y="20" width="3" height="3" fill="${L}" opacity=".6"/><rect x="25" y="20" width="3" height="3" fill="${L}" opacity=".6"/>`
      + `<path d="M5 26h38q-2 14-19 14T5 26z" fill="#d6524a" ${S}/><path d="M5 26h38v3H5z" fill="#c98f55" ${S} stroke-width="1"/>`
      + `<circle cx="31" cy="34" r="1" fill="${L}"/><circle cx="35" cy="34" r="1" fill="${L}"/><path d="M32 36.4q1 .8 2 0" fill="none" ${S} stroke-width="1"/>`),
  },
  {
    id: 'pojun-luban', name: '破軍．魯班鎖',
    svg: svg(`<path d="M8 16 24 8l16 8v18l-16 8-16-8z" fill="#e7c99c" ${S}/>`
      + `<path d="M8 16l16 8 16-8M24 24v18" fill="none" ${S}/>`
      + `<path d="M13 18.6l6 3v8l-6-3zM29 21.6l6-3v8l-6 3z" fill="#c4524a" ${S} stroke-width="1"/>`
      + `<path d="M18 11.5l6 3 6-3-6-3z" fill="#f5c142" ${S} stroke-width="1"/>`
      + face(16, 31, 'dot', 2.6, false)),
  },
  {
    id: 'pojun-tape', name: '破軍．捲尺',
    svg: svg(`<path d="M34 34q6 4 12 2v-4q-6 2-12-2" fill="#f6f1e6" ${S} stroke-width="1"/>`
      + `<circle cx="22" cy="24" r="17" fill="#c4473f" ${S}/><circle cx="22" cy="24" r="13" fill="#e9b85a" ${S} stroke-width="1"/>`
      + `<circle cx="22" cy="30" r="2.6" fill="#c9a347" ${S} stroke-width="1"/>`
      + face(22, 20, 'dot', 3.4)),
  },
];

// Chris 說要留下的東西：愛樂壓、香蕉、燈泡、書、筆記、鉛筆、耳機、茶（加上報頭本身的報紙）
export const MINE: Trinket[] = [
  {
    id: 'aeropress', name: '愛樂壓',
    svg: svg(`<rect x="17" y="4" width="14" height="4" rx="1.5" fill="#3a3a3e" ${S}/><rect x="19" y="7" width="10" height="11" fill="#5b5f66" ${S}/>`
      + `<rect x="15" y="15" width="18" height="21" rx="2" fill="#d9e6ee" fill-opacity=".85" ${S}/>`
      + `<rect x="15" y="15" width="18" height="8" rx="1" fill="#6b4a33" opacity=".85"/>`
      + `<path d="M18 26h4M18 30h4" stroke="${L}" stroke-width="1"/>`
      + `<path d="M11 36h26v3H11z" fill="#3a3a3e" ${S}/><rect x="16" y="39" width="16" height="5" rx="1.5" fill="#f6f1e6" ${S}/>`),
  },
  { id: 'banana', name: '香蕉', emoji: '🍌' },
  { id: 'bulb', name: '燈泡', emoji: '💡' },
  { id: 'books', name: '書', emoji: '📚' },
  { id: 'notes', name: '筆記', emoji: '📝' },
  { id: 'pencil', name: '鉛筆', emoji: '✏️' },
  { id: 'headphones', name: '耳機', emoji: '🎧' },
  { id: 'tea', name: '茶', emoji: '🍵' },
  { id: 'paper', name: '報紙', emoji: '📰' },
];

// 出場順序：一輪裡十四主星各一次（破軍隨機挑一種）、Chris 的東西各一次，整輪洗牌；
// 換輪時避開跟上一個重複。
export function makeDeck(rand: () => number = Math.random) {
  let deck: Trinket[] = [];
  let lastId = '';
  const fill = () => {
    const pojun = POJUN[Math.floor(rand() * POJUN.length)];
    deck = [...STARS, pojun, ...MINE];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    if (deck[deck.length - 1].id === lastId) deck.unshift(deck.pop()!);
  };
  return () => {
    if (!deck.length) fill();
    const t = deck.pop()!;
    lastId = t.id;
    return t;
  };
}
