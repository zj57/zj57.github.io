// 手绘风内联盆栽矢量图，所有路径为本地原创，不依赖外部图片。
const POT_TERRACOTTA = `
  <g class="pot">
    <ellipse cx="160" cy="262" rx="68" ry="12" fill="#4b2f24"/>
    <path d="M92 258 H228 L214 334 Q160 348 106 334 Z" fill="#c67a56"/>
    <path d="M92 258 H228 L225 276 H95 Z" fill="#e0a07c"/>
    <path d="M106 334 Q160 348 214 334" fill="none" stroke="#8d4f38" stroke-width="3" stroke-linecap="round"/>
    <path d="M118 286 Q160 296 202 286" fill="none" stroke="#a96145" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M126 314 Q160 322 194 314" fill="none" stroke="#a96145" stroke-width="2" stroke-linecap="round"/>
  </g>`;

const POT_STONE = `
  <g class="pot">
    <ellipse cx="160" cy="262" rx="66" ry="12" fill="#2c3334"/>
    <path d="M96 258 H224 L212 334 Q160 346 108 334 Z" fill="#5d6b6c"/>
    <path d="M96 258 H224 L221 275 H99 Z" fill="#7e8d8e"/>
    <path d="M108 334 Q160 346 212 334" fill="none" stroke="#3b4748" stroke-width="3" stroke-linecap="round"/>
    <path d="M122 288 Q160 298 198 288" fill="none" stroke="#4a5859" stroke-width="2.4" stroke-linecap="round"/>
  </g>`;

function pothosLeaf(x, y, rotate, scale = 1, tone = '#3f9b63') {
  return `
  <g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})">
    <path d="M0 0 C-26 -6 -44 -34 -26 -58 C-14 -72 0 -60 3 -48 C10 -66 32 -62 36 -40 C40 -18 18 -4 0 0 Z" fill="${tone}"/>
    <path d="M0 0 C2 -16 3 -34 4 -49" fill="none" stroke="#c8efba" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>
    <path d="M2 -18 C-8 -27 -16 -35 -23 -42 M2 -30 C12 -39 21 -46 27 -52 M2 -40 C-4 -46 -8 -51 -12 -55" fill="none" stroke="#a9dea4" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>
    <path d="M-20 -44 C-15 -53 -8 -58 -1 -59" fill="none" stroke="#8fd0a0" stroke-width="1.8" stroke-linecap="round" opacity=".7"/>
  </g>`;
}

export function plantSvg(id) {
  if (id === 'pothos') {
    return `<svg class="plant-art" viewBox="0 0 320 360" role="img" aria-label="手绘绿萝盆栽" xmlns="http://www.w3.org/2000/svg">
      <title>绿萝盆栽</title>
      <g fill="none" stroke="#4f9c68" stroke-width="3.4" stroke-linecap="round">
        <path d="M160 262 C158 224 146 190 128 158"/>
        <path d="M160 262 C162 214 182 170 204 130"/>
        <path d="M160 262 C154 208 160 164 160 116"/>
        <path d="M160 262 C176 232 206 212 244 202 C264 196 274 204 270 220"/>
        <path d="M158 262 C132 238 106 224 78 214"/>
      </g>
      ${pothosLeaf(126, 160, -32, 0.96, '#3d9760')}
      ${pothosLeaf(204, 132, 38, 1.02, '#48a66a')}
      ${pothosLeaf(160, 118, 4, 1.06, '#3f9b63')}
      ${pothosLeaf(88, 176, -56, 0.72, '#52ad71')}
      ${pothosLeaf(232, 176, 58, 0.76, '#3a8f5c')}
      ${pothosLeaf(72, 212, -96, 0.66, '#4ba66c')}
      ${pothosLeaf(246, 204, 104, 0.68, '#45a065')}
      ${pothosLeaf(270, 228, 132, 0.58, '#58b276')}
      ${pothosLeaf(164, 232, 76, 0.55, '#4aa56b')}
      ${POT_TERRACOTTA}
      <path d="M144 258 Q160 252 178 258" fill="none" stroke="#7d4a37" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    </svg>`;
  }
  if (id === 'monstera') {
    const bigLeaf = (x, y, rotate, scale, tone) => `
      <g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})">
        <path fill-rule="evenodd" d="M0 0 C-34 -12 -68 -48 -60 -88 C-55 -116 -26 -132 -2 -116 C22 -134 56 -120 61 -90 C68 -50 34 -12 0 0 Z
          M-38 -78 C-30 -84 -20 -86 -12 -84 C-18 -74 -30 -72 -38 -78 Z
          M23 -86 C32 -88 42 -84 47 -78 C40 -72 28 -76 23 -86 Z
          M-8 -56 C0 -60 9 -59 15 -54 C10 -47 0 -47 -8 -56 Z
          M-66 -66 C-48 -72 -36 -68 -24 -64 C-38 -58 -52 -58 -66 -66 Z
          M65 -56 C47 -64 35 -60 24 -56 C38 -50 52 -50 65 -56 Z"
          fill="${tone}"/>
        <path d="M0 0 C1 -30 1 -66 -1 -108" fill="none" stroke="#c4e7b6" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M-1 -22 C-16 -34 -30 -44 -43 -52 M0 -38 C15 -50 28 -60 39 -68 M-1 -62 C-12 -70 -20 -77 -27 -82 M0 -74 C10 -82 18 -88 23 -93" fill="none" stroke="#a7d8a1" stroke-width="1.7" stroke-linecap="round" opacity=".9"/>
      </g>`;
    return `<svg class="plant-art" viewBox="0 0 320 360" role="img" aria-label="手绘龟背竹盆栽" xmlns="http://www.w3.org/2000/svg">
      <title>龟背竹盆栽</title>
      <g fill="none" stroke="#4f8f60" stroke-width="4" stroke-linecap="round">
        <path d="M160 262 C154 222 146 178 130 142"/>
        <path d="M160 262 C168 214 190 166 214 122"/>
        <path d="M160 262 C158 208 162 160 166 108"/>
        <path d="M160 262 C138 246 116 236 92 230"/>
      </g>
      ${bigLeaf(130, 142, -28, 1.02, '#2f7f54')}
      ${bigLeaf(214, 124, 34, 0.96, '#398f5e')}
      ${bigLeaf(164, 108, 4, 1.12, '#34885a')}
      ${bigLeaf(92, 228, -72, 0.68, '#3d9760')}
      ${POT_STONE}
      <path d="M142 258 Q160 250 180 258" fill="none" stroke="#1e2a28" stroke-width="2" stroke-linecap="round" opacity=".6"/>
    </svg>`;
  }
  if (id === 'fiddle') {
    const fiddleLeaf = (x, y, rotate, scale, tone) => `
      <g transform="translate(${x} ${y}) rotate(${rotate}) scale(${scale})">
        <path d="M0 0 C-18 -6 -38 -20 -44 -42 C-50 -64 -32 -76 -24 -94 C-15 -114 15 -114 24 -94 C32 -76 50 -64 44 -42 C38 -20 18 -6 0 0 Z" fill="${tone}"/>
        <path d="M0 0 C0 -28 0 -62 0 -106" fill="none" stroke="#d6e8a4" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M0 -18 C-12 -26 -24 -34 -34 -42 M0 -32 C12 -42 24 -50 34 -56 M0 -48 C-11 -57 -21 -65 -29 -72 M0 -64 C9 -72 18 -80 24 -87 M0 -80 C-6 -86 -11 -90 -15 -94 M0 -88 C5 -93 9 -96 12 -99" fill="none" stroke="#b8d590" stroke-width="1.7" stroke-linecap="round" opacity=".9"/>
      </g>`;
    return `<svg class="plant-art" viewBox="0 0 320 360" role="img" aria-label="手绘琴叶榕盆栽" xmlns="http://www.w3.org/2000/svg">
      <title>琴叶榕盆栽</title>
      <path d="M160 262 C154 214 168 160 156 104" fill="none" stroke="#8a6548" stroke-width="8" stroke-linecap="round"/>
      <path d="M160 262 C154 214 168 160 156 104" fill="none" stroke="#a8825e" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
      ${fiddleLeaf(154, 112, 2, 0.94, '#2f7d4c')}
      ${fiddleLeaf(150, 152, -40, 0.84, '#3b8f59')}
      ${fiddleLeaf(166, 164, 42, 0.86, '#368754')}
      ${fiddleLeaf(146, 200, -58, 0.78, '#429965')}
      ${fiddleLeaf(174, 204, 60, 0.76, '#3c905c')}
      ${fiddleLeaf(152, 234, -74, 0.62, '#4aa36c')}
      ${fiddleLeaf(170, 236, 78, 0.6, '#47a068')}
      ${POT_TERRACOTTA}
      <path d="M148 258 Q160 254 174 258" fill="none" stroke="#7d4a37" stroke-width="2" stroke-linecap="round" opacity=".7"/>
    </svg>`;
  }
  throw new RangeError(`未知盆栽插画 ${id}`);
}

export function plantThumb(id) {
  return plantSvg(id);
}
