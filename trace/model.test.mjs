import test from 'node:test'
import assert from 'node:assert/strict'
import { contours } from './contours.js'
import { trace, spread, svgText, workingSize } from './model.js'

function raster(width, height, pixel) {
  const data = new Uint8ClampedArray(width * height * 4)
  for (let i = 0; i < width * height; i++) data.set(pixel(i % width, Math.floor(i / width)), 4 * i)
  return { data, width, height }
}
const red = [255, 0, 0, 255], blue = [0, 0, 255, 255]

test('working rasters preserve aspect ratio, cap both axes and keep thin lines', () => {
  assert.deepEqual(workingSize(1200, 900, 'flat'), [400, 300])
  assert.deepEqual(workingSize(800, 1600, 'balanced'), [300, 600])
  assert.deepEqual(workingSize(1, 5000, 'fine'), [1, 800])
  assert.deepEqual(workingSize(2, 4, 'fine'), [2, 4])
})

test('contours stay closed with holes, borders and diagonal neighbors', () => {
  const ring = contours([1,1,1,1,0,1,1,1,1], 3, 3, 1, 0.2)
  assert.equal(ring.length, 2)
  assert.match(ring[0], /^M0 0.*Z$/)
  for (let mask = 0; mask < 512; mask++) {
    const bits = Array.from({ length: 9 }, (_, i) => (mask >> i) & 1)
    const paths = contours(bits, 3, 3, 1, 0.4)
    assert.equal(paths.length > 0, Boolean(mask))
    for (const path of paths) assert.match(path, /^M[0-9LQ. -]+Z$/)
  }
})

test('alpha cutoff preserves a cutout and rejects empty files', () => {
  const cutout = raster(80, 80, (x, y) => x > 20 && x < 50 && y > 20 && y < 50 ? [0,0,0,1] : blue)
  const result = trace(cutout, 8, 'balanced')
  assert.equal(result.layers.length, 1)
  assert.equal(result.layers[0].count, 2)
  assert.match(svgText(result, ['#FFAA00']), /fill-rule="evenodd"/)
  assert.throws(() => trace(raster(2, 2, () => [0,0,0,127]), 8, 'fine'), /可见/)
})

test('isolated speckles merge before vectorization with no holes', () => {
  const flat = raster(90, 90, (x, y) => x === y && x % 9 === 0 ? blue : red)
  const result = trace(flat, 2, 'balanced')
  assert.equal(result.layers.length, 1)
  assert.equal(result.layers[0].color, '#FF0000')
  assert.equal(result.layers[0].count, 1)
})

test('generated SVG is deterministic, path-only and recolorable', () => {
  const img = raster(92, 64, (x, y) => x < 40 ? blue : y > 35 ? red : [24, 197, 31, 255])
  for (const level of ['flat', 'balanced', 'fine']) {
    const result = trace(img, 2, level)
    assert.deepEqual(result, trace(img, 2, level))
    assert.equal(result.layers.length, 2)
    const svg = svgText(result, ['#123456', '#789abc'])
    assert.match(svg, /viewBox="0 0 92 64"/)
    assert.match(svg, /fill="#123456"/)
    assert.equal(svg.match(/<path /g).length, 2)
    assert.doesNotMatch(svg, /<image|script|NaN|Infinity|data:/i)
    assert.throws(() => svgText(result, ['" onload="x', '#000000']))
  }
})

test('palette stops are mapped by luminance, including single-color images', () => {
  assert.deepEqual(spread(['#ffffff', '#000000'], 3), ['#000000', '#ffffff', '#ffffff'])
  assert.deepEqual(spread(['#fedcba'], 5), Array(5).fill('#fedcba'))
})
