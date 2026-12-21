import { useEffect, useState, type ReactNode } from "react";

/** `cut` is the outline the paper is cut along, and `art` is what's printed on it. Everything stands on the bottom edge. */
export type Piece = { w: number; h: number; cut: string; art: ReactNode };

const INK = "#1c1d3b", WHITE = "#fff", YELLOW = "#ffd23f", ORANGE = "#ff9a52", PINK = "#ff9fb8", RED = "#e8476a", LILAC = "#c0aaff", BLUE = "#8ec5ff", DEEP = "#3346d3", MINT = "#7fdfae", GREEN = "#2fa277", CREAM = "#fff0a8";
const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const count = (n: number) => Array.from({ length: n }, (_, i) => i);
const shade = (d: string, o = 0.14) => <path d={d} fill={INK} opacity={o} />;
const ticks = (n: number, gap: number, at: (i: number, y: number) => string) => <path d={count(n).map((i) => at(i, i * gap)).join("")} stroke={INK} strokeWidth="2.5" fill="none" />;

const pencil = (body: string, dark: string): Piece => ({
  w: 56, h: 230, cut: "M6 230V62L28 4L50 62V230z",
  art: <>
    <path d="M6 62L28 4L50 62z" fill="#ffe0b8" /><path d="M20.500 24L28 4L35.500 24Q28 30 20.500 24z" fill={INK} />
    <path d="M6 62q7.300 -12 14.600 0q7.400 -12 14.800 0q7.300 -12 14.600 0V230H6z" fill={body} /><path d="M6 62q7.300 -12 14.600 0V230H6z" fill={dark} /><path d="M41 58q5 -6 9 4V230h-9z" fill={WHITE} opacity=".35" />
    <path d={box(6, 186, 44, 20)} fill="#d9dae8" /><path d="M6 192h44M6 199h44" stroke={INK} strokeWidth="2" opacity=".45" />
  </>,
});

const column = (h: number): Piece => ({
  w: 92, h, cut: `M4 0h84v16H78l-6 12V${h - 28}l6 12h10v16H4v-16h10l6 -12V28l-6 -12H4z`,
  art: <><path d={`M4 0h84v16H78l-6 12V${h - 28}l6 12h10v16H4v-16h10l6 -12V28l-6 -12H4z`} fill="#fdf6e0" />
    {[26, 38, 50, 62].map((x) => <path key={x} d={box(x, 34, 5, h - 68)} fill="#d9c99a" />)}{shade(`M4 0h14v16H4zM20 28h7V${h - 28}h-7zM4 ${h - 16}h14v16H4z`)}<path d={`M14 16h64M20 28h52M20 ${h - 28}h52M14 ${h - 16}h64`} stroke={INK} strokeWidth="2" opacity=".35" /></>,
});

const tree = (leaf: string, dark: string): Piece => ({
  w: 110, h: 170, cut: "M48 170V124C20 130 2 110 8 84C-2 56 20 34 34 36C38 8 74 4 80 32C104 32 114 62 100 82C110 108 88 130 62 124V170z",
  art: <><path d={box(48, 92, 14, 78)} fill="#a8683c" /><path d="M8 84C-2 56 20 34 34 36C38 8 74 4 80 32C104 32 114 62 100 82C110 108 88 130 55 124C20 132 2 110 8 84z" fill={leaf} />
    <path d="M8 84C-2 56 20 34 34 36C20 60 30 104 55 124C20 132 2 110 8 84z" fill={dark} /><path d="M55 126V70M55 98L74 80M55 88L40 74" stroke="#a8683c" strokeWidth="6" strokeLinecap="round" /></>,
});

const books = (list: [x: number, w: number, color: string][]): Piece => {
  const h = list.length * 30;
  return {
    w: 170, h, cut: list.map(([x, w], i) => box(x, i * 30, w, 30)).join(""),
    art: list.map(([x, w, color], i) => <g key={i}>
      <path d={box(x, i * 30, w, 30)} fill={color} /><path d={`M${x + w} ${i * 30 + 5}h-22q-7 10 0 20h22z`} fill={WHITE} /><path d={`M${x + w} ${i * 30 + 11}h-24M${x + w} ${i * 30 + 18}h-24`} stroke="#b9bacb" strokeWidth="2" />
      <path d={`${box(x + 14, i * 30, 6, 30)}${box(x + 25, i * 30, 3, 30)}`} fill={i % 2 ? YELLOW : WHITE} /><path d={box(x + 44, i * 30 + 12, Math.min(44, w - 90), 6)} fill={INK} opacity=".55" />{shade(box(x, i * 30 + 25, w, 5))}
    </g>),
  };
};

const bubble = (color: string, word: string, flip = false): Piece => ({
  w: 130, h: 150, cut: flip ? "M16 0h98q16 0 16 16v62q0 16 -16 16H74l-4 56h-6l-2 -56H16q-16 0 -16 -16V16q0 -16 16 -16z" : "M16 0h98q16 0 16 16v62q0 16 -16 16H92l-22 22V150h-6V94H16q-16 0 -16 -16V16q0 -16 16 -16z",
  art: <><path d={box(64, 90, 6, 60)} fill="#a8683c" /><path d={flip ? "M16 0h98q16 0 16 16v62q0 16 -16 16H74l-7 20l-5 -20H16q-16 0 -16 -16V16q0 -16 16 -16z" : "M16 0h98q16 0 16 16v62q0 16 -16 16H92l-22 22V94H16q-16 0 -16 -16V16q0 -16 16 -16z"} fill={color} />
    <text x="65" y="63" textAnchor="middle" fontSize="44" fontWeight="800" fill={INK}>{word}</text></>,
});

const block = (color: string, word: string): Piece => ({
  w: 110, h: 110, cut: "M0 18L18 0H110V92L92 110H0z",
  art: <><path d="M0 18L18 0H110L92 18z" fill={WHITE} /><path d="M92 18L110 0V92L92 110z" fill={INK} opacity=".45" /><path d={box(0, 18, 92, 92)} fill={color} /><rect x="9" y="27" width="74" height="74" rx="6" fill={WHITE} /><text x="46" y="82" textAnchor="middle" fontSize="50" fontWeight="800" fill={INK}>{word}</text></>,
});

export const PIECES = {
  pencil: pencil(YELLOW, "#f0a92a"),
  pencilPink: pencil(PINK, RED),
  pencilBlue: pencil(BLUE, DEEP),
  treeMint: tree(MINT, GREEN),
  treeOrange: tree("#ffbf7d", ORANGE),
  treePink: tree("#ffc3d2", PINK),
  books: books([[34, 104, PINK], [16, 138, BLUE], [26, 122, YELLOW], [6, 150, GREEN], [0, 168, LILAC]]),
  booksShort: books([[20, 124, ORANGE], [4, 152, DEEP], [12, 146, MINT]]),
  column: column(200),
  columnShort: column(130),
  bubbleA: bubble(YELLOW, "¿?"),
  bubbleB: bubble(PINK, "你好", true),
  bubbleC: bubble(BLUE, "Ça va"),
  blockA: block(RED, "A"),
  blockX: block(DEEP, "x²"),
  blockPi: block(ORANGE, "π"),
  school: {
    w: 280, h: 230, cut: "M0 96H92V70L134 36V0h44v24h-38v12L188 70V96H280V230H0z",
    art: <>
      <path d={box(0, 96, 280, 134)} fill="#ff8f7a" /><path d={box(0, 96, 280, 12)} fill="#b93a52" /><path d="M134 0h5v40h-5z" fill={INK} /><path d="M139 0h39l-9 12l9 12h-39z" fill={YELLOW} />
      <path d="M92 230V74L140 36L188 74V230z" fill="#ffd9a0" /><path d="M84 80L140 34L196 80L188 88L140 49L92 88z" fill="#b93a52" />
      <circle cx="140" cy="94" r="19" fill={WHITE} stroke={INK} strokeWidth="4" /><SchoolClock />
      <path d="M114 230v-62a26 26 0 0 1 52 0v62z" fill={DEEP} /><path d="M140 143V230" stroke={WHITE} strokeWidth="3" /><circle cx="133" cy="192" r="3.500" fill={YELLOW} /><circle cx="147" cy="192" r="3.500" fill={YELLOW} />
      {[14, 52, 202, 240].map((x) => <g key={x}><path d={box(x, 122, 26, 34) + box(x, 176, 26, 34)} fill="#d4ecff" /><path d={`M${x + 13} 122v34M${x} 139h26M${x + 13} 176v34M${x} 193h26`} stroke={WHITE} strokeWidth="3" />{shade(box(x, 122, 26, 6) + box(x, 176, 26, 6), 0.25)}</g>)}
      {shade(box(84, 108, 8, 122) + box(0, 222, 280, 8))}
    </>,
  },
  temple: {
    w: 250, h: 190, cut: "M125 0L250 58V78H238V162H250V190H0V162H12V78H0V58z",
    art: <>
      <path d="M125 0L250 58V78H0V58z" fill="#fdf6e0" /><path d="M125 16L206 56H44z" fill="#e9d7a3" /><circle cx="125" cy="42" r="9" fill={ORANGE} /><path d={box(12, 78, 226, 84)} fill="#b99a5c" />
      {[16, 64, 112, 160, 208].map((x) => <g key={x}><path d={box(x, 78, 26, 84)} fill="#fdf6e0" /><path d={box(x + 5, 86, 4, 70) + box(x + 13, 86, 4, 70)} fill="#d9c99a" />{shade(box(x - 5, 78, 5, 84))}</g>)}
      <path d={box(6, 162, 238, 14) + box(0, 176, 250, 14)} fill="#fdf6e0" /><path d="M0 58H250M0 78H250M6 176H244" stroke={INK} strokeWidth="2" opacity=".35" />
    </>,
  },
  ruler: {
    w: 52, h: 220, cut: "M6 0h40q6 0 6 6V220H0V6q0 -6 6 -6z",
    art: <><path d="M6 0h40q6 0 6 6V220H0V6q0 -6 6 -6z" fill={ORANGE} /><path d={box(0, 4, 9, 216)} fill="#d9692a" />{ticks(21, 10, (i, y) => `M52 ${y + 14}h${i % 5 ? -11 : -22}`)}{[1, 2, 3].map((n) => <text key={n} x="20" y={n * 50 + 20} fontSize="17" fontWeight="800" fill={INK} textAnchor="middle">{4 - n}</text>)}</>,
  },
  protractor: {
    w: 220, h: 118, cut: "M0 108A110 108 0 0 1 220 108V118H0z",
    art: <><path d="M0 108A110 108 0 0 1 220 108V118H0z" fill={BLUE} /><path d="M52 108a58 57 0 0 1 116 0z" fill={WHITE} opacity=".75" />
      <path d={count(17).map((i) => { const a = ((i + 1) * Math.PI) / 18, far = i % 3 === 2 ? 82 : 92; return `M${(110 - 104 * Math.cos(a)).toFixed(1)} ${(108 - 102 * Math.sin(a)).toFixed(1)}L${(110 - far * Math.cos(a)).toFixed(1)} ${(108 - far * 0.98 * Math.sin(a)).toFixed(1)}`; }).join("")} stroke={INK} strokeWidth="2.5" />
      <path d="M110 108L162 62" stroke={RED} strokeWidth="5" strokeLinecap="round" /><circle cx="110" cy="106" r="6" fill={INK} />{shade(box(0, 108, 220, 10))}</>,
  },
  setSquare: {
    w: 130, h: 180, cut: "M0 0L130 180H0z",
    art: <><path d="M0 0L130 180H0z" fill={LILAC} /><path d="M28 78L82 152H28z" fill={WHITE} opacity=".8" /><path d="M0 0L10 14V180H0z" fill="#8f74e8" />{ticks(11, 11, (i, y) => `M${y + 12} 180v${i % 5 ? -8 : -14}`)}</>,
  },
  calculator: {
    w: 110, h: 160, cut: "M10 0h90q10 0 10 10V160H0V10q0 -10 10 -10z",
    art: <><path d="M10 0h90q10 0 10 10V160H0V10q0 -10 10 -10z" fill={DEEP} /><path d={box(0, 8, 8, 152)} fill={INK} opacity=".3" /><rect x="15" y="13" width="82" height="34" rx="5" fill="#d6f3df" /><text x="90" y="39" textAnchor="end" fontSize="25" fontWeight="800" fill={INK}>42</text>
      {count(12).map((i) => <rect key={i} x={15 + (i % 3) * 29} y={58 + Math.floor(i / 3) * 24} width="23" height="18" rx="4" fill={i % 3 === 2 ? YELLOW : WHITE} />)}</>,
  },
  flask: {
    w: 140, h: 190, cut: "M48 0h44v12h-6v56L138 170q6 20 -14 20H16q-20 0 -14 -20L54 68V12h-6z",
    art: <><path d="M54 12h32v56L138 170q6 20 -14 20H16q-20 0 -14 -20L54 68z" fill="#e4f3ff" /><path d="M34 108Q54 98 72 108T106 107L138 170q6 20 -14 20H16q-20 0 -14 -20z" fill={PINK} /><path d="M34 108L2 170q-6 20 14 20h16q-16 -6 -8 -24z" fill={RED} /><path d={box(48, 0, 44, 12)} fill={BLUE} />
      <path d={disc(70, 140, 9) + disc(98, 158, 6) + disc(84, 122, 5)} fill={WHITE} opacity=".85" /><circle cx="68" cy="84" r="5" fill={PINK} /><path d="M78 20V66L108 124" stroke={WHITE} strokeWidth="6" fill="none" strokeLinecap="round" opacity=".9" /></>,
  },
  tubes: {
    w: 170, h: 150, cut: "M10 0H160V50H170V74H160V132H170V150H0V132H10V74H0V50H10z",
    art: <>{[[16, MINT, 66], [66, YELLOW, 40], [116, LILAC, 84]].map(([x, c, y]) => <g key={x as number}><path d={`M${x} 0h38v112a19 19 0 0 1 -38 0z`} fill="#e4f3ff" /><path d={`M${x} ${y}h38V112a19 19 0 0 1 -38 0z`} fill={c as string} />{shade(`M${x} ${y}h9V128q-9 -6 -9 -16z`)}<path d={`M${Number(x) + 29} 10v96`} stroke={WHITE} strokeWidth="5" strokeLinecap="round" /></g>)}
      <path d={box(0, 50, 170, 20) + box(0, 132, 170, 18)} fill="#a8683c" /><path d={box(0, 70, 10, 62) + box(160, 70, 10, 62)} fill="#8a5028" /><path d={box(0, 50, 170, 5) + box(0, 132, 170, 5)} fill={WHITE} opacity=".3" /></>,
  },
  atom: {
    w: 170, h: 210, cut: `${disc(85, 85, 85)}${box(80, 160, 10, 50)}`,
    art: <><path d={box(80, 160, 10, 50)} fill="#a8683c" /><circle cx="85" cy="85" r="85" fill={INK} /><g fill="none" strokeWidth="5">{[[0, BLUE], [60, PINK], [120, YELLOW]].map(([a, c]) => <ellipse key={a} cx="85" cy="85" rx="70" ry="26" stroke={c as string} transform={`rotate(${a} 85 85)`} />)}</g><circle cx="85" cy="85" r="13" fill={ORANGE} /><circle cx="155" cy="85" r="8" fill={BLUE} /><circle cx="50" cy="24" r="8" fill={PINK} /><circle cx="50" cy="146" r="8" fill={YELLOW} /></>,
  },
  planet: {
    w: 210, h: 210, cut: `${disc(105, 82, 62)}M8 118Q-6 98 40 70L170 70Q216 60 202 46Q214 72 160 104T40 128Q14 130 8 118z${box(100, 140, 10, 70)}`,
    art: <><path d={box(100, 140, 10, 70)} fill="#a8683c" /><circle cx="105" cy="82" r="62" fill={ORANGE} /><path d="M46 64Q105 44 162 58Q154 38 138 30Q96 22 62 38Q50 50 46 64zM44 92Q105 108 166 84Q162 112 144 130Q92 120 48 106z" fill={YELLOW} /><path d="M44 82a61 61 0 0 0 61 62q-34 -22 -32 -112Q46 50 44 82z" fill={INK} opacity=".14" />
      <path d="M46 92Q8 108 12 117Q18 132 96 110T198 50Q196 44 164 60" fill="none" stroke={LILAC} strokeWidth="13" strokeLinecap="round" /></>,
  },
  globe: {
    w: 160, h: 210, cut: `${disc(80, 82, 82)}${box(72, 156, 16, 40)}M36 192h88q8 0 8 18H28q0 -18 8 -18z`,
    art: <><path d={box(72, 156, 16, 40)} fill="#a8683c" /><path d="M36 192h88q8 0 8 18H28q0 -18 8 -18z" fill="#8a5028" /><circle cx="80" cy="82" r="82" fill="#ffd9a0" /><circle cx="80" cy="82" r="68" fill={BLUE} />
      <path d="M34 40Q58 22 84 30Q92 46 74 54Q78 72 58 78Q38 74 34 40zM66 88Q88 82 92 100Q84 120 74 138Q62 120 66 88zM104 44Q130 36 142 60Q146 84 132 102Q118 112 112 90Q96 80 100 62z" fill={MINT} /><path d="M80 14A68 68 0 0 0 80 150Q30 130 30 82T80 14z" fill={INK} opacity=".14" /></>,
  },
  bulb: {
    w: 120, h: 190, cut: "M60 0C94 0 120 26 120 60C120 92 92 104 88 134V166L76 178V190H44V178L32 166V134C28 104 0 92 0 60C0 26 26 0 60 0z",
    art: <><path d="M60 0C94 0 120 26 120 60C120 92 92 104 88 134H32C28 104 0 92 0 60C0 26 26 0 60 0z" fill={YELLOW} /><path d="M60 0C26 0 0 26 0 60C0 92 28 104 32 134H52C46 100 18 92 22 52Q28 14 60 0z" fill="#f0a92a" /><path d="M44 134L40 72l20 14l20 -14l-4 62" fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" /><path d="M32 134H88V166L76 178V190H44V178L32 166z" fill="#c9cadb" /><path d="M32 144H88M32 156H88" stroke={INK} strokeWidth="3" opacity=".5" /><path d="M92 30Q104 42 102 60" stroke={WHITE} strokeWidth="8" fill="none" strokeLinecap="round" /></>,
  },
  plant: {
    w: 130, h: 190, cut: "M22 128H108L98 190H32zM60 130V76Q8 80 4 26Q52 22 62 64Q64 10 116 0Q126 56 72 78V130z",
    art: <><path d="M60 130V60h11V130z" fill={GREEN} /><path d="M62 78Q8 80 4 26Q52 22 62 78z" fill={MINT} /><path d="M66 78Q58 12 116 0Q126 60 66 78z" fill="#5cc992" /><path d="M16 36Q44 48 62 78M106 12Q82 40 66 78" stroke={GREEN} strokeWidth="4" fill="none" /><path d="M22 128H108L98 190H32z" fill={ORANGE} /><path d={box(18, 126, 94, 16)} fill="#d9692a" />{shade("M24 142h14l6 48H32z")}</>,
  },
  ink: {
    w: 130, h: 200, cut: "M10 126H48L92 14Q118 -8 128 6Q134 56 92 104L74 128H110V146Q120 152 120 164V200H0V164Q0 152 10 146z",
    art: <><path d="M60 140L92 14Q118 -8 128 6Q134 56 92 104z" fill={PINK} /><path d="M60 140L122 8Q134 56 92 104z" fill={RED} /><path d="M54 142L122 8" stroke={WHITE} strokeWidth="4" /><path d="M10 126H110V146Q120 152 120 164V200H0V164Q0 152 10 146z" fill={DEEP} /><path d={box(10, 126, 100, 14)} fill={INK} /><rect x="22" y="158" width="76" height="28" rx="4" fill={CREAM} /><path d="M32 168h54M32 177h36" stroke={INK} strokeWidth="3" /></>,
  },
  openBook: {
    w: 240, h: 120, cut: "M0 14Q64 -14 120 18Q176 -14 240 14V116Q176 92 120 120Q64 92 0 116z",
    art: <><path d="M0 14Q64 -14 120 18Q176 -14 240 14V116Q176 92 120 120Q64 92 0 116z" fill={RED} /><path d="M10 14Q66 -8 120 20V110Q64 84 10 106z" fill={WHITE} /><path d="M230 14Q174 -8 120 20V110Q176 84 230 106z" fill={CREAM} /><path d="M88 16Q108 12 120 20V110Q108 98 88 92z" fill={INK} opacity=".12" />
      <path d="M26 30Q60 18 96 32M26 46Q60 34 96 48M26 62Q60 50 96 64M26 78Q50 68 74 72M144 32Q180 18 214 30M144 48Q180 34 214 46" stroke="#9fa0b8" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M144 66Q180 52 214 62V88Q180 78 144 92z" fill={BLUE} /></>,
  },
  palette: {
    w: 190, h: 150, cut: "M96 0C154 0 190 32 190 72C190 100 168 104 146 102C122 100 124 122 132 136Q134 150 110 150C44 150 0 122 0 76C0 30 42 0 96 0z",
    art: <><path d="M96 0C154 0 190 32 190 72C190 100 168 104 146 102C122 100 124 122 132 136Q134 150 110 150C44 150 0 122 0 76C0 30 42 0 96 0z" fill="#ffd9a0" /><path d="M0 76C0 30 42 0 96 0Q28 24 30 82Q36 136 110 150C44 150 0 122 0 76z" fill="#e0a860" />
      {[[58, 46, RED], [100, 28, YELLOW], [146, 48, DEEP], [48, 92, GREEN], [88, 118, LILAC]].map(([x, y, c]) => <g key={x}><circle cx={x} cy={y} r="17" fill={c as string} /><circle cx={Number(x) + 5} cy={Number(y) - 6} r="4" fill={WHITE} opacity=".8" /></g>)}</>,
  },
  note: {
    w: 130, h: 190, cut: "M38 12L130 -4V144q0 26 -28 28q-26 0 -26 -20q2 -22 34 -24V58L58 68V164q0 26 -30 26q-26 0 -28 -18q0 -24 38 -26z",
    art: <><path d="M38 12L130 -4V144H110V58L58 68V164H38z" fill={DEEP} /><path d="M38 12L130 -4V20L38 36z" fill={INK} /><ellipse cx="29" cy="167" rx="29" ry="22" fill={DEEP} transform="rotate(-14 29 167)" /><ellipse cx="102" cy="149" rx="28" ry="21" fill={DEEP} transform="rotate(-14 102 149)" /><path d="M14 160q8 -10 22 -8M88 142q8 -10 20 -8" stroke={BLUE} strokeWidth="5" fill="none" strokeLinecap="round" /></>,
  },
  masks: {
    w: 190, h: 190, cut: "M0 24Q50 2 110 20V92Q104 138 58 146Q4 130 0 24zM92 62Q140 46 190 60Q192 148 148 172V190h-10V174Q94 160 92 62z",
    art: <><path d={box(138, 160, 10, 30)} fill="#a8683c" /><path d="M92 62Q140 46 190 60Q192 154 143 174Q92 156 92 62z" fill={LILAC} /><path d="M112 96q10 -10 20 0M152 96q10 -10 20 0M122 144q20 -22 40 0" stroke={INK} strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M0 24Q50 2 110 20Q114 124 58 146Q4 130 0 24z" fill={YELLOW} /><path d="M0 24Q16 16 26 14Q20 100 58 146Q4 130 0 24z" fill="#f0a92a" /><path d="M24 58q12 -14 24 0M66 56q12 -14 24 0" stroke={INK} strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M30 86Q58 94 86 84Q82 120 58 122Q36 118 30 86z" fill={RED} /></>,
  },
  laptop: {
    w: 220, h: 140, cut: "M24 0H196q8 0 8 8V118H220V140H0V118H16V8q0 -8 8 -8z",
    art: <><path d="M24 0H196q8 0 8 8V118H16V8q0 -8 8 -8z" fill={INK} /><rect x="26" y="10" width="168" height="98" rx="4" fill="#2c3170" /><g strokeWidth="7" strokeLinecap="round"><path d="M40 28h46" stroke={PINK} /><path d="M54 46h62" stroke={BLUE} /><path d="M54 64h34" stroke={YELLOW} /><path d="M100 64h54" stroke={MINT} /><path d="M40 82h28" stroke={PINK} /></g><path d={box(0, 118, 220, 22)} fill="#d9dae8" /><path d={box(84, 118, 52, 8)} fill={INK} opacity=".35" />{shade(box(0, 133, 220, 7))}</>,
  },
  gear: {
    w: 170, h: 170, cut: count(8).map((i) => { const a = (i * Math.PI) / 4, p = (r: number, t: number) => `${(85 + r * Math.cos(a + t)).toFixed(1)} ${(88 + r * Math.sin(a + t)).toFixed(1)}`; return `${i ? "L" : "M"}${p(64, -0.27)}L${p(84, -0.17)}L${p(84, 0.17)}L${p(64, 0.27)}`; }).join("") + "z",
    art: <><path d={count(8).map((i) => { const a = (i * Math.PI) / 4, p = (r: number, t: number) => `${(85 + r * Math.cos(a + t)).toFixed(1)} ${(88 + r * Math.sin(a + t)).toFixed(1)}`; return `${i ? "L" : "M"}${p(64, -0.27)}L${p(84, -0.17)}L${p(84, 0.17)}L${p(64, 0.27)}`; }).join("") + "z"} fill={ORANGE} /><circle cx="85" cy="88" r="46" fill="#d9692a" /><circle cx="85" cy="88" r="24" fill={CREAM} /></>,
  },
  cap: {
    w: 220, h: 170, cut: "M110 0L220 46L178 64V106q-4 24 -68 24T42 106V64L26 57V112h8v30H8V112h10V54L0 46zM105 128h10v42h-10z",
    art: <><path d={box(105, 120, 10, 50)} fill="#a8683c" /><path d="M42 50H178V106q-4 24 -68 24T42 106z" fill={DEEP} /><path d="M42 50H70V124Q44 118 42 106z" fill={INK} opacity=".4" /><path d="M110 0L220 46L110 92L0 46z" fill={INK} /><path d="M110 8L200 46L110 84z" fill={WHITE} opacity=".1" /><path d="M110 46L22 55V112" stroke={YELLOW} strokeWidth="6" fill="none" /><path d="M8 142V116q14 -12 26 0V142z" fill={YELLOW} /></>,
  },
} satisfies Record<string, Piece>;

export type PieceName = keyof typeof PIECES;

/** The hands on the school's clock show the real time where you are, to the minute. */
function SchoolClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const every = setInterval(tick, 20000);
    return () => { clearTimeout(first); clearInterval(every); };
  }, []);
  // Until the page knows the time, it shows four o'clock, when school lets out
  const minutes = now ? now.getMinutes() + now.getSeconds() / 60 : 0;
  const hours = now ? (now.getHours() % 12) + minutes / 60 : 4;
  return (
    <g stroke={INK} strokeWidth="4" strokeLinecap="round">
      <path d="M140 94V83" transform={`rotate(${(minutes * 6).toFixed(1)} 140 94)`} />
      <path d="M140 94V86.5" transform={`rotate(${(hours * 30).toFixed(1)} 140 94)`} />
    </g>
  );
}
