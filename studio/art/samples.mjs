// 植鉴六个植物样例的内联矢量示意图，仅用于呈现样例差异，不是真实照片。
function frame(inner, label) {
  return `<svg class="sample-art" viewBox="0 0 240 170" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">
    <rect x="1" y="1" width="238" height="168" rx="14" fill="#121a17"/>
    <circle cx="120" cy="88" r="64" fill="#18231f"/>
    <path d="M18 144 H222" stroke="#27352f" stroke-width="1.5" stroke-linecap="round"/>
    ${inner}
  </svg>`;
}

function roseLeaves(spots = false, powder = false) {
  const powderMarks = powder
    ? `<g fill="#eef4ec" opacity=".9">
        <ellipse cx="86" cy="64" rx="9" ry="4" transform="rotate(-24 86 64)"/>
        <ellipse cx="104" cy="82" rx="7" ry="3.4" transform="rotate(16 104 82)"/>
        <ellipse cx="138" cy="62" rx="8" ry="3.6" transform="rotate(28 138 62)"/>
        <ellipse cx="150" cy="88" rx="6" ry="3" transform="rotate(-12 150 88)"/>
        <circle cx="118" cy="52" r="2.4"/><circle cx="128" cy="74" r="2"/><circle cx="96" cy="96" r="2.2"/>
        <path d="M116 92 C122 74 126 58 128 42" fill="none" stroke="#e9efe7" stroke-width="3" stroke-linecap="round" opacity=".75"/>
      </g>`
    : '';
  const spotMarks = spots
    ? `<g fill="#5b3a24" opacity=".85"><circle cx="96" cy="62" r="4"/><circle cx="148" cy="74" r="3.4"/><circle cx="114" cy="106" r="3"/></g>`
    : '';
  return `
    <path d="M120 142 C116 116 112 82 118 44" fill="none" stroke="#4f7e4c" stroke-width="4" stroke-linecap="round"/>
    <path d="M117 118 C104 112 92 108 80 108" fill="none" stroke="#4f7e4c" stroke-width="3" stroke-linecap="round"/>
    <path d="M117 100 C132 92 144 84 156 74" fill="none" stroke="#4f7e4c" stroke-width="3" stroke-linecap="round"/>
    <g>
      <path d="M64 112 C68 84 92 72 116 82 C124 104 106 128 82 128 C70 127 63 122 64 112 Z" fill="#3c8f5b"/>
      <path d="M68 114 C84 106 100 98 114 86" fill="none" stroke="#a9dca8" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M86 120 C88 106 92 96 98 88 M100 108 C104 102 108 96 111 90" fill="none" stroke="#8fca95" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M122 94 C130 72 158 66 176 82 C180 104 162 124 138 118 C126 114 120 106 122 94 Z" fill="#43a063"/>
      <path d="M126 98 C142 94 158 88 172 80" fill="none" stroke="#b6e5ad" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M143 105 C148 95 155 88 162 83 M155 106 C160 99 165 94 169 90" fill="none" stroke="#99d39a" stroke-width="1.4" stroke-linecap="round"/>
    </g>
    <g>
      <path d="M106 44 C104 30 114 22 126 26 C138 30 140 44 130 52 C120 58 108 54 106 44 Z" fill="#d98a86"/>
      <path d="M112 40 C116 32 124 31 128 36 C130 42 124 48 116 48" fill="none" stroke="#f4c4be" stroke-width="2" stroke-linecap="round"/>
      <path d="M102 50 C96 48 92 52 94 58 C98 58 102 56 104 54 Z" fill="#4c8f5a"/>
    </g>
    ${spotMarks}${powderMarks}
  `;
}

function monsteraLeaf(variant) {
  const diseased = variant === 'spot';
  const base = diseased ? '#4a7d50' : '#39895c';
  const vein = diseased ? '#c8d9a3' : '#b9e4b2';
  const spots = diseased
    ? `<g>
        <ellipse cx="102" cy="88" rx="12" ry="9" transform="rotate(-18 102 88)" fill="#6e4426" opacity=".92"/>
        <ellipse cx="140" cy="112" rx="10" ry="8" transform="rotate(20 140 112)" fill="#5c3a22" opacity=".9"/>
        <ellipse cx="152" cy="74" rx="7" ry="5" transform="rotate(-8 152 74)" fill="#77502c" opacity=".9"/>
        <ellipse cx="102" cy="88" rx="18" ry="14" transform="rotate(-18 102 88)" fill="#c9b468" opacity=".28"/>
        <ellipse cx="140" cy="112" rx="15" ry="12" transform="rotate(20 140 112)" fill="#c9b468" opacity=".25"/>
        <circle cx="118" cy="62" r="3.2" fill="#6b4527"/>
        <circle cx="126" cy="124" r="2.6" fill="#6b4527"/>
      </g>`
    : `<path d="M92 64 C100 58 112 58 120 62" fill="none" stroke="#9ed59d" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
  return `
    <path d="M120 148 C118 132 116 120 118 106" fill="none" stroke="#4a8252" stroke-width="4" stroke-linecap="round"/>
    <g transform="translate(120 96) rotate(-6) scale(.94)">
      <path fill-rule="evenodd" d="M0 10 C-38 -4 -62 -40 -54 -78 C-48 -104 -22 -116 0 -102 C22 -118 50 -104 56 -78 C64 -40 38 -4 0 10 Z
        M-34 -70 C-26 -76 -16 -78 -9 -76 C-15 -66 -26 -64 -34 -70 Z
        M19 -78 C28 -80 37 -76 42 -70 C35 -64 24 -68 19 -78 Z
        M-7 -48 C0 -52 8 -51 13 -46 C8 -40 0 -40 -7 -48 Z
        M-58 -58 C-42 -64 -31 -60 -21 -56 C-34 -50 -47 -50 -58 -58 Z
        M60 -48 C44 -56 33 -52 23 -48 C36 -42 49 -42 60 -48 Z" fill="${base}"/>
      <path d="M0 8 C0 -24 0 -60 -1 -98" fill="none" stroke="${vein}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M-1 -16 C-14 -26 -26 -36 -37 -44 M0 -32 C13 -42 24 -52 34 -60 M-1 -54 C-10 -62 -17 -68 -22 -73 M0 -66 C8 -73 14 -79 19 -84" fill="none" stroke="${vein}" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>
      ${spots}
    </g>
  `;
}

function azaleaPlant(rot) {
  const leaves = rot
    ? '<g fill="#8f7d4a" opacity=".95"><path d="M88 92 C72 88 62 98 64 112 C78 116 92 108 92 96 Z"/><path d="M152 92 C168 88 178 98 176 112 C162 116 148 108 148 96 Z"/><path d="M108 78 C94 68 96 52 108 48 C118 58 120 70 114 80 Z"/><path d="M132 78 C146 68 144 52 132 48 C122 58 120 70 126 80 Z"/></g>'
    : '<g fill="#3e8f5c"><path d="M88 92 C72 88 62 98 64 112 C78 116 92 108 92 96 Z"/><path d="M152 92 C168 88 178 98 176 112 C162 116 148 108 148 96 Z"/><path d="M108 78 C94 68 96 52 108 48 C118 58 120 70 114 80 Z"/><path d="M132 78 C146 68 144 52 132 48 C122 58 120 70 126 80 Z"/></g>';
  const flowers = rot
    ? '<g fill="#b08a8e" opacity=".8"><circle cx="82" cy="104" r="4"/><circle cx="160" cy="104" r="4"/></g>'
    : '<g fill="#e58fa3"><circle cx="80" cy="102" r="6"/><circle cx="160" cy="100" r="6"/><circle cx="112" cy="66" r="5"/><circle cx="136" cy="60" r="5"/><circle cx="80" cy="102" r="2" fill="#f6d7c9"/><circle cx="160" cy="100" r="2" fill="#f6d7c9"/></g>';
  return `
    <path d="M120 138 C116 118 112 96 118 72 M120 118 C108 108 98 102 88 96 M120 108 C134 100 146 94 156 90" fill="none" stroke="${rot ? '#6d5b43' : '#5b7f4f'}" stroke-width="3.4" stroke-linecap="round"/>
    ${leaves}${flowers}
    <path d="M64 142 C76 118 104 112 120 120 C136 112 164 118 176 142 Z" fill="${rot ? '#3a2f2a' : '#5b4433'}"/>
    <path d="M74 138 C90 126 108 124 120 128 C132 124 150 126 166 138" fill="none" stroke="${rot ? '#5e4c3f' : '#8a684f'}" stroke-width="3" stroke-linecap="round"/>
    ${rot ? '<g fill="none" stroke="#6f7d5a" stroke-width="2" stroke-linecap="round" opacity=".8"><path d="M84 122 C88 116 94 112 100 110"/><path d="M150 120 C144 114 138 110 132 108"/></g>' : ''}
  `;
}

export function sampleSvg(artId) {
  switch (artId) {
    case 'rose-healthy':
      return frame(roseLeaves(false, false), '月季健康枝叶示意图');
    case 'rose-powdery':
      return frame(roseLeaves(false, true), '月季白粉病叶片示意图');
    case 'monstera-healthy':
      return frame(monsteraLeaf('healthy'), '龟背竹健康叶片示意图');
    case 'monstera-spot':
      return frame(monsteraLeaf('spot'), '龟背竹叶斑病叶片示意图');
    case 'azalea-healthy':
      return frame(azaleaPlant(false), '杜鹃健康植株示意图');
    case 'azalea-rootrot':
      return frame(azaleaPlant(true), '杜鹃根腐病植株示意图');
    default:
      throw new RangeError(`未知样例插画 ${artId}`);
  }
}
