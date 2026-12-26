;(() => {
  'use strict'
  // Old shared bookmarks keep pointing to the original tools.
  if (['#practice', '#tools'].includes(location.hash)) {
    location.replace('tools/index.html' + location.hash)
    return
  }
  const canvas = document.getElementById('knot')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const toggle = document.getElementById('motion')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const { sin, cos, sqrt, PI } = Math
  const tau = 2 * PI
  let width,
    height,
    scale,
    previous = 0,
    anim = 0,
    pointer = null
  let yaw = -0.25,
    pitch = 0.2,
    roll = -0.45,
    time = 0,
    visible = true
  let playing = !reduced.matches
  const count = 336,
    span = 12
  const point = (i) => {
    const t = (i * tau) / count
    const x = sin(t) + 2 * sin(2 * t)
    const y = cos(t) - 2 * cos(2 * t)
    const z = -1.2 * sin(3 * t)
    return [x, y, z]
  }
  const knot = Array.from({ length: count }, (_, i) => point(i))
  // A bundle of fine, twisted filaments. Shade and depth-sort the tube in short strips.
  function frame() {
    if (!width) return
    const a = yaw + sin(time * 0.7) * 0.39,
      b = pitch + sin(time * 0.47) * 0.24,
      c = roll + time * 0.095
    const sa = sin(a),
      ca = cos(a),
      sb = sin(b),
      cb = cos(b),
      sc = sin(c),
      cc = cos(c)
    const ring = knot.map(([x, y, z]) => {
      const X = x * ca + z * sa,
        Z = z * ca - x * sa,
        Y = y * cb - Z * sb
      return { x: X * cc - Y * sc, y: X * sc + Y * cc, z: Z * cb + y * sb }
    })
    const maxX = Math.max(...ring.map((p) => p.x)),
      minX = Math.min(...ring.map((p) => p.x))
    const maxY = Math.max(...ring.map((p) => p.y)),
      minY = Math.min(...ring.map((p) => p.y))
    const d = Math.min((width * 0.89) / (maxX - minX + 1.65), (height * 0.855) / (maxY - minY + 1.65))
    const sx = width * 0.5 - (minX + maxX) * 0.5 * d,
      sy = height * 0.485 - (minY + maxY) * 0.5 * d
    ring.forEach((p, i) => {
      const next = ring[(i + 1) % count],
        prev = ring[(i + count - 1) % count]
      const dx = next.x - prev.x,
        dy = next.y - prev.y,
        dz = next.z - prev.z
      const norm = sqrt(dx * dx + dy * dy) || 0.0001,
        depth = dz / sqrt(norm * norm + dz * dz)
      p.nx = -dy / norm
      p.ny = dx / norm
      p.bx = -p.ny * depth
      p.by = p.nx * depth
      p.r = 0.748 + 0.064 * sin((i * tau * 6) / count + time)
    })
    const section = (i, t, r = 1) => {
      const p = ring[i % count]
      return [
        p.x + p.r * r * (p.nx * sin(t) + p.bx * cos(t)),
        p.y + p.r * r * (p.ny * sin(t) + p.by * cos(t)),
      ]
    }
    const strips = []
    for (let start = 0; start < count; start += span) strips.push({ start, mid: ring[start + span / 2] })
    strips.sort((a, b) => a.mid.z - b.mid.z)
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    ctx.clearRect(0, 0, width, height)
    ctx.save()
    ctx.translate(sx, sy)
    ctx.scale(d, d)
    ctx.lineJoin = ctx.lineCap = 'round'
    const edge = PI / 2
    for (const { start } of strips) {
      const end = start + span + 1
      ctx.beginPath()
      for (let i = start; i <= end; i++) ctx.lineTo(...section(i, -edge))
      for (let i = end; i >= start; i--) ctx.lineTo(...section(i, edge))
      ctx.closePath()

      const grad = ctx.createLinearGradient(
        ...section(start + span / 2, -edge),
        ...section(start + span / 2, edge),
      )
      grad.addColorStop(0, '#2b6351')
      grad.addColorStop(0.08, '#073c30')
      grad.addColorStop(0.31, '#0b241d')
      grad.addColorStop(0.74, '#0a1714')
      grad.addColorStop(0.95, '#184130')
      grad.addColorStop(1, '#418257')
      ctx.fillStyle = grad
      ctx.fill()
      const N = width < 440 ? 38 : 60
      const tint = (i, u, rim) => {
        const sample = ring[i % count]
        const az = Math.atan2(sample.nx, sample.ny)
        const wave = 0.5 + 0.5 * cos(tau * (u * 2.3 - (3 * i) / count) + az + time * 0.54)
        const glint = wave ** 4
        const illum = (0.68 + (0.26 * sample.z) / 3) * (0.36 + 0.63 * wave + glint * 0.87 + rim * 0.65)
        const mint = (1 + sin((i * tau * 2) / count + u * 4.1 - time * 0.34)) / 2
        const R = (64 + 112 * mint + 40 * glint) * illum,
          G = (190 + 53 * mint) * illum,
          B = (151 - 74 * mint + 43 * glint) * illum
        return 'rgb(' + Math.round(R) + ',' + Math.round(G) + ',' + Math.round(B) + ')'
      }
      for (let j = 0; j <= N; j++) {
        const u = j / N,
          angle = (u - 0.5) * PI
        const rim = Math.abs(u - 0.5) ** 3 * 8
        const p = section(start, angle),
          q = section(end, angle)
        const strand = ctx.createLinearGradient(...p, ...q)
        strand.addColorStop(0, tint(start, u, rim))
        strand.addColorStop(1, tint(end, u, rim))
        ctx.strokeStyle = strand
        ctx.lineWidth = (0.012 + 0.003 * rim) * (width < 440 ? 1.52 : 1)
        ctx.beginPath()
        for (let i = start; i <= end; i++) {
          const twist = 0.12 * cos(angle) * sin((i * 6 * tau) / count + u * 3 - time * 0.42)
          ctx.lineTo(...section(i, angle + twist))
        }
        ctx.stroke()
      }
      ctx.lineWidth = 0.005
      ctx.strokeStyle = 'rgba(199,255,197,.37)'
      for (let i = start; i < start + span; i += 3) {
        ctx.beginPath()
        for (let j = 0; j <= 18; j++) ctx.lineTo(...section(i, PI * (j / 18 - 0.5), 1.006))
        ctx.stroke()
      }
    }
    ctx.restore()
  }
  function draw(t) {
    anim = 0
    if (t - previous > 39) {
      time += Math.min(t - previous, 80) * 0.001
      previous = t
      frame()
    }
    schedule()
  }
  function schedule() {
    const run = visible && playing && !pointer && !document.hidden
    if (run && !anim) anim = requestAnimationFrame(draw)
    if (!run && anim) {
      cancelAnimationFrame(anim)
      anim = 0
    }
  }
  function setPlaying(on) {
    playing = on
    toggle.toggleAttribute('data-hold', !playing)
    toggle.setAttribute('aria-label', playing ? '暂停旋转' : '继续旋转')
    schedule()
  }
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    scale = Math.min(2, devicePixelRatio || 1)
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    frame()
  }
  canvas.onpointerdown = (e) => {
    if (pointer || e.button !== 0) return
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY }
    canvas.setPointerCapture(e.pointerId)
    schedule()
  }
  canvas.onpointermove = (e) => {
    if (pointer?.id !== e.pointerId) return
    yaw += (e.clientX - pointer.x) * 0.009
    pitch += (e.clientY - pointer.y) * 0.009
    pointer.x = e.clientX
    pointer.y = e.clientY
    frame()
  }
  canvas.onlostpointercapture = () => {
    pointer = null
    schedule()
  }
  canvas.onkeydown = (e) => {
    if (e.key === ' ') setPlaying(!playing)
    else if (e.key === 'ArrowRight') yaw += 0.19
    else if (e.key === 'ArrowLeft') yaw -= 0.19
    else if (e.key === 'ArrowUp') pitch -= 0.19
    else if (e.key === 'ArrowDown') pitch += 0.19
    else return
    e.preventDefault()
    frame()
  }
  toggle.parentElement.hidden = false
  toggle.onclick = () => setPlaying(!playing)
  reduced.addEventListener('change', () => setPlaying(!reduced.matches))
  document.addEventListener('visibilitychange', schedule)
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    schedule()
  }).observe(canvas)
  resize()
  setPlaying(playing)
})()
