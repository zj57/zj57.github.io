import { sample } from './bounds.js'
import { hex, rgb, valid, labelColor, contrast } from '../assets/chroma.js'

export const roles = ['文字', '主色', '辅助色', '点缀色', '背景']
export const tokens = ['ink', 'primary', 'secondary', 'accent', 'paper']
export const initial = ['#172C43', '#2351C7', '#A2DBCA', '#FF8554', '#FFF5E1']
export const threshold = 4.5

function hsv(h, s, v) {
  const channel = offset => {
    const k = (offset + h / 60) % 6
    return 2.55 * v * (1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1)))
  }
  return hex([channel(5), channel(3), channel(1)])
}

function mix(a, b, amount) {
  const end = rgb(b)
  return hex(rgb(a).map((n, i) => n + amount * (end[i] - n)))
}

function readable(color, background) {
  if (contrast(color, background) >= threshold) return color
  const target = labelColor(background)
  for (let i = 1; i < 100; i++) {
    const trial = mix(color, target, i / 100)
    if (contrast(trial, background) >= threshold) return trial
  }
  return target
}

export function repair(colors, locked) {
  return colors.map((color, i) =>
    i < 2 && !locked[i] ? readable(color, colors[4]) : color
  )
}

export function generate(mode, current, locked, random = Math.random) {
  const start = mode === 'warm' ? 330 + random() * 85 :
    mode === 'cool' ? 150 + random() * 115 : 360 * random()
  const angle = (offset = 0) => (start + offset + 360) % 360
  const gap = mode === 'near' ? 29 : 142 + random() * 60
  const dark = mode === 'dark'
  const primary = hsv(...sample(angle(), dark, random))
  const accent = hsv(...sample(angle(gap), false, random))
  const fresh = [
    mix(primary, dark ? '#FFFFFF' : '#090D15', 0.81),
    primary,
    hsv(...sample(angle(-46), true, random)),
    accent,
    mix(accent, dark ? '#080B13' : '#FFFFFF', dark ? 0.90 : 0.94),
  ]
  return repair(fresh.map((color, i) => locked[i] ? current[i] : color), locked)
}

export function css(colors) {
  if (colors.length !== tokens.length || !colors.every(valid)) throw new TypeError('颜色无效')
  const vars = tokens.map((token, i) => '  --' + token + ': ' + colors[i] + ';')
  return ':root {\n' + vars.join('\n') + '\n}\n'
}
