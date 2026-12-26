import { contours } from './contours.js'
import { hex, luminance, valid } from '../assets/chroma.js'

const profiles = {
  flat: { side: 400, minArea: 22, tolerance: 2.4 },
  balanced: { side: 600, minArea: 6, tolerance: 0.85 },
  fine: { side: 800, minArea: 2, tolerance: 0.35 },
}

export function workingSize(width, height, detail) {
  const scale = Math.min(1, profiles[detail].side / Math.max(width, height))
  return [width, height].map(v => Math.max(1, Math.round(v * scale)))
}

function distance(a, b) {
  const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2]
  return 2 * dr * dr + 3 * dg * dg + db * db
}

// Quantize a 5-bit histogram instead of clustering every pixel. Start with
// the largest bin and add colors weighted by distance and area, deterministically.
function separate(data, count) {
  const bins = new Map()
  const ids = new Int32Array(data.length / 4).fill(-1)
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue
    const r = data[i], g = data[i + 1], b = data[i + 2]
    const key = (r >> 3) * 1024 + (g >> 3) * 32 + (b >> 3)
    ids[i / 4] = key
    if (!bins.has(key)) bins.set(key, { rgb: [0, 0, 0], n: 0, distance: Infinity })
    const bin = bins.get(key)
    bin.rgb[0] += r
    bin.rgb[1] += g
    bin.rgb[2] += b
    bin.n++
  }
  const samples = [...bins.values()].sort((a, b) => b.n - a.n)
  if (!samples.length) throw new Error('图片中没有可见区域，请换一张不透明的图片。')
  for (const bin of samples) bin.rgb = bin.rgb.map(v => v / bin.n)
  let colors = [samples[0].rgb]
  while (colors.length < Math.min(count, samples.length)) {
    let score = 0, next
    for (const bin of samples) {
      bin.distance = Math.min(bin.distance, distance(bin.rgb, colors.at(-1)))
      const weight = bin.distance * Math.sqrt(bin.n)
      if (weight > score) { score = weight; next = bin.rgb }
    }
    if (!next) break
    colors.push(next)
  }
  for (let pass = 0; pass < 6; pass++) {
    const totals = colors.map(() => [0, 0, 0, 0])
    for (const bin of samples) {
      let min = Infinity
      for (let i = 0; i < colors.length; i++) {
        const d = distance(colors[i], bin.rgb)
        if (d < min) { min = d; bin.index = i }
      }
      const sum = totals[bin.index]
      for (let c = 0; c < 3; c++) sum[c] += bin.rgb[c] * bin.n
      sum[3] += bin.n
    }
    colors = totals.map((sum, i) => sum[3] ? sum.slice(0, 3).map(v => v / sum[3]) : colors[i])
  }
  const index = new Int8Array(ids.length)
  for (let i = 0; i < ids.length; i++) index[i] = ids[i] < 0 ? -1 : bins.get(ids[i]).index
  return { index, colors: colors.map(hex) }
}

// Suppress single pixel islands, keeping the alpha boundary intact.
function denoise(index, w, h, minArea) {
  const output = index.slice()
  const seen = new Uint8Array(index.length)
  const queue = new Int32Array(index.length)
  const edges = new Int32Array(10)
  // Merge tiny regions into their most frequent neighbor BEFORE tracing.
  // Dropping paths after tracing can leave transparent pinholes in solid fills.
  for (let start = 0; start < index.length; start++) {
    if (seen[start] || index[start] < 0) continue
    let size = 1, best = -1
    queue[0] = start
    seen[start] = 1
    edges.fill(0)
    for (let j = 0; j < size; j++) {
      const p = queue[j]
      for (const n of [p - w, p + w, p % w ? p - 1 : -1, (p + 1) % w ? p + 1 : -1]) {
        if (n < 0 || n >= w * h || output[n] < 0) continue
        if (output[n] !== output[start]) {
          const color = output[n]
          edges[color]++
          if (best < 0 || edges[color] > edges[best]) best = color
        } else if (!seen[n]) {
          queue[size++] = n
          seen[n] = 1
        }
      }
    }
    if (size < minArea && best >= 0) {
      for (let k = 0; k < size; k++) output[queue[k]] = best
    }
  }
  return output
}

export function trace({ data, width, height }, count, detail) {
  const profile = profiles[detail]
  if (!profile || !Number.isInteger(count) || count < 2 || count > 10 ||
      width * height * 4 !== data.length || Math.max(width, height) > profile.side) {
    throw new Error('图片尺寸或描摹参数不正确。')
  }
  const { index, colors } = separate(data, count)
  const labels = Math.min(width, height) < 60 ? index : denoise(index, width, height, profile.minArea)
  const layers = []
  for (const [i, color] of colors.entries()) {
    const paths = contours(labels, width, height, i, profile.tolerance)
    if (paths.length) layers.push({ color, d: paths.join(''), count: paths.length })
  }
  if (!layers.length) throw new Error('未找到完整轮廓，请选择精细模式或使用更清晰的图片。')
  layers.sort((a, b) => luminance(a.color) - luminance(b.color))
  return { width, height, layers }
}

export function svgText({ width, height, layers }, colors) {
  if (colors.length !== layers.length || !colors.every(valid)) throw new Error('无效的图层颜色。')
  const elements = layers.map(({ d }, i) =>
    '<path fill="' + colors[i] + '" stroke="' + colors[i] + '" d="' + d + '"/>')
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + width + ' ' + height +
    '" width="' + width + '" height="' + height +
    '" fill-rule="evenodd" stroke-width="1" stroke-linejoin="round">\n' +
    elements.join('\n') + '\n</svg>\n'
}

// Re-ink from shadows to highlights. For palettes with few colors, repeat stops.
export function spread(colors, n) {
  const sorted = [...colors].sort((a, b) => luminance(a) - luminance(b))
  return Array.from({ length: n }, (_, i) => sorted[Math.round(i * (sorted.length - 1) / Math.max(1, n - 1))])
}
