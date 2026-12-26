// Edge walk and curve fitting adapted from ImageTracerJS 1.2.6 (Unlicense).
// Directions are east, north, west, south. Each transition gives the new mask,
// new direction, dx and dy. Masks 5 and 10 have two edges to visit.
const walk = [
  [null, null, null, null],
  [[0, 1, 0, -1], null, null, [0, 2, -1, 0]],
  [null, null, [0, 1, 0, -1], [0, 0, 1, 0]],
  [[0, 0, 1, 0], null, [0, 2, -1, 0], null],
  [null, [0, 0, 1, 0], [0, 3, 0, 1], null],
  [[13, 3, 0, 1], [13, 2, -1, 0], [7, 1, 0, -1], [7, 0, 1, 0]],
  [null, [0, 1, 0, -1], null, [0, 3, 0, 1]],
  [[0, 3, 0, 1], [0, 2, -1, 0], null, null],
  [[0, 3, 0, 1], [0, 2, -1, 0], null, null],
  [null, [0, 1, 0, -1], null, [0, 3, 0, 1]],
  [[11, 1, 0, -1], [14, 0, 1, 0], [14, 3, 0, 1], [11, 2, -1, 0]],
  [null, [0, 0, 1, 0], [0, 3, 0, 1], null],
  [[0, 0, 1, 0], null, [0, 2, -1, 0], null],
  [null, null, [0, 1, 0, -1], [0, 0, 1, 0]],
  [[0, 1, 0, -1], null, null, [0, 2, -1, 0]],
  [null, null, null, null],
]

function nodes(points) {
  const mid = []
  const n = points.length
  for (let i = 0; i < n; i++) {
    const p = points[i], next = points[(i + 1) % n]
    const prev2 = points[(i + n - 2) % n], next2 = points[(i + 2) % n]
    // Keep corners between two straight runs. Else trace through edge midpoints.
    if ((p.x === prev2.x && p.y === next2.y) || (p.y === prev2.y && p.x === next2.x)) {
      mid.push(p)
    }
    mid.push({ x: (p.x + next.x) / 2, y: (p.y + next.y) / 2 })
  }
  mid.push(mid[0])
  return mid
}

const round = value => Math.round(value * 10) / 10

// Try a line, then a quadratic through the point with the largest error.
// An explicit stack avoids recursive calls on long, noisy contours.
function fit(pts, start, end, tolerance, result) {
  const stack = [[start, end]]
  while (stack.length) {
    const [a, b] = stack.pop()
    const p = pts[a], q = pts[b]
    let error = 0, split = a
    for (let i = a + 1; i < b; i++) {
      const t = (i - a) / (b - a)
      const dx = p.x + (q.x - p.x) * t - pts[i].x
      const dy = p.y + (q.y - p.y) * t - pts[i].y
      const d = dx * dx + dy * dy
      if (d > error) { error = d; split = i }
    }
    if (error <= tolerance) {
      result.push('L' + q.x + ' ' + q.y)
      continue
    }
    const t = (split - a) / (b - a), u = 1 - t
    const cx = (pts[split].x - u * u * p.x - t * t * q.x) / (2 * u * t)
    const cy = (pts[split].y - u * u * p.y - t * t * q.y) / (2 * u * t)
    let fits = true
    for (let i = a + 1; i < b; i++) {
      const v = (i - a) / (b - a), w = 1 - v
      const dx = w * w * p.x + 2 * v * w * cx + v * v * q.x - pts[i].x
      const dy = w * w * p.y + 2 * v * w * cy + v * v * q.y - pts[i].y
      if (dx * dx + dy * dy > tolerance) { fits = false; break }
    }
    if (fits) result.push('Q' + round(cx) + ' ' + round(cy) + ' ' + q.x + ' ' + q.y)
    else stack.push([split, b], [a, split])
  }
}

function pathData(points, tolerance) {
  const pts = nodes(points)
  const commands = ['M' + pts[0].x + ' ' + pts[0].y]
  let start = 0
  // Each fitted run spans at most two directions of the interpolated contour.
  while (start < pts.length - 1) {
    let first, second, end = start
    while (end < pts.length - 1 && end - start < 512) {
      const p = pts[end], q = pts[end + 1]
      const dir = 3 * Math.sign(q.x - p.x) + Math.sign(q.y - p.y)
      if (first === undefined) first = dir
      else if (dir !== first && second === undefined) second = dir
      else if (dir !== first && dir !== second) break
      end++
    }
    fit(pts, start, end, tolerance, commands)
    start = end
  }
  return commands.join('') + 'Z'
}

export function contours(index, width, height, color, tolerance) {
  const stride = width + 1
  const masks = new Uint8Array(stride * (height + 1))
  for (let i = 0; i < index.length; i++) {
    if (index[i] !== color) continue
    const j = i + Math.floor(i / width)
    masks[j] |= 4
    masks[j + 1] |= 8
    masks[j + stride] |= 2
    masks[j + stride + 1] |= 1
  }
  const paths = []
  for (let start = 0; start < masks.length; start++) {
    if (masks[start] !== 4 && masks[start] !== 11) continue
    let pos = start, dir = 1
    const points = []
    do {
      points.push({ x: pos % stride, y: Math.floor(pos / stride) })
      const [mask, next, dx, dy] = walk[masks[pos]][dir]
      masks[pos] = mask
      dir = next
      pos += dy * stride + dx
    } while (pos !== start)
    paths.push(pathData(points, tolerance))
  }
  // One compound path per ink, with even-odd filling to preserve inner holes.
  return paths
}
