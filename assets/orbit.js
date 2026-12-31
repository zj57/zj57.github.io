// A cached point-cloud planet and orbiting layers. Only the moving particles
// are redrawn individually. No external fonts, textures or WebGL setup.
;(() => {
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
  let width, height, r, cx, cy, dpr, planet, ring, stars, dust
  let running = !reduced.matches, visible = true, drag, frame = 0, last = 0, time = 0
  let tilt = -0.32, opening = 0.32, spin = 0, pointer = null
  let seed
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function layer(w, h, draw) {
    const image = document.createElement('canvas')
    image.width = Math.ceil(w * dpr)
    image.height = Math.ceil(h * dpr)
    const c = image.getContext('2d')
    c.scale(dpr, dpr)
    c.translate(w / 2, h / 2)
    draw(c)
    return image
  }
  function glow(c, x, y, radius, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, radius)
    g.addColorStop(0, color)
    g.addColorStop(1, 'transparent')
    c.fillStyle = g
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  }
  function glint(c, x, y, scale) {
    glow(c, x, y, 14 * scale, '#689dffb5')
    c.fillStyle = '#e5fbff'
    c.beginPath()
    for (let i = 0; i < 8; i++) {
      const len = scale * (i % 2 ? 0.83 : i % 4 ? 4 : 7)
      c.lineTo(x + cos(i * PI / 4) * len, y + sin(i * PI / 4) * len)
    }
    c.fill()
  }
  function buildStars(c) {
    for (let i = 0; i < 1000; i++) {
      const x = (rand() - 0.5) * width, y = (rand() - 0.5) * height
      c.fillStyle = i % 3 ? '#97baff' : '#ebf4ff'
      c.globalAlpha = 0.13 + rand() ** 3 * 0.72
      const size = 0.42 + rand() ** 6 * 1.36
      c.fillRect(x, y, size, size)
      if (i % 103 === 0) glint(c, x, y, 0.45 + rand() * 0.6)
    }
    c.globalAlpha = 1
  }

  function buildPlanet(c) {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.67)
    for (const [p, color] of [[0,'#030617'],[0.36,'#071231'],[0.52,'#112459'],[0.58,'#275799'],
      [0.596,'#68bcff'],[0.601,'#367affb0'],[0.626,'#244fff60'],[0.72,'#393baf40'],[1,'#08227000']]) g.addColorStop(p, color)
    c.fillStyle = g
    c.fillRect(-r * 2, -r * 2, r * 4, r * 4)
    c.globalCompositeOperation = 'lighter'
    const colors = ['#4381ef','#32adff','#54e9ff','#7ae7ff','#a2faff','#6d7eff','#a070f8','#ae99ff']
    // Surface samples follow rippled latitude lines. The projected horizon
    // concentrates dots on the rim, while a slow wave changes their brightness.
    const rows = r < 110 ? 103 : 151
    for (let j = 0; j <= rows; j++) {
      const lat = (j / rows - 0.5) * PI
      const n = Math.ceil(290 * cos(lat))
      for (let i = 0; i < n; i++) {
        const lon = (i / n - 0.5) * PI
        const phase = lon * 3 + 3.4 * lat + 0.68 * sin(7 * lat + lon * 2) + 0.45 * sin(lon * 5 - lat * 3)
        const wave = sin(phase * 2)
        const b = lat + (wave * 0.044 + 0.003 * (rand() - 0.5)) * cos(lat)
        const x = sin(lon) * cos(b), y = sin(b), z = cos(lon) * cos(b)
        const energy = (1 - z) ** 3 + 0.15 + 0.72 * ((wave + 1) / 2) ** 3
        c.globalAlpha = Math.min(1, energy * (0.32 + rand() * 0.48) * (1 - y * 0.4))
        c.fillStyle = colors[Math.floor(x + y * 0.5 < -0.02 ? 1 + rand() * 4 : rand() * 3 + 5)]
        const size = (0.22 + rand() * 0.93 + 0.55 * (1 - z)) * Math.max(0.72, r / 158)
        c.fillRect(x * r, y * r, size, size)
      }
    }
    c.globalAlpha = 1
    glow(c,-0.67*r,-0.63*r,r*0.52,'#1abfffbb')
    glow(c,0.82*r,0.38*r,r*0.48,'#a14dfcb0')
    for (let i = 0; i < 4200; i++) {
      const a = rand() * tau, d = r * (1 + rand() ** 3 * 0.34)
      c.globalAlpha = rand() * 0.56
      c.fillStyle = cos(a) < 0 ? '#4cdfff' : '#bd87ff'
      c.fillRect(d * cos(a), d * sin(a), rand() * 1.6, 1)
    }
  }

  function buildRing(c) {
    c.globalCompositeOperation = 'lighter'
    const g = c.createLinearGradient(-r * 2.55,0,r * 2.55,0)
    g.addColorStop(0,'#3c9aff')
    g.addColorStop(0.29,'#6efaff')
    g.addColorStop(0.55,'#62a4fc')
    g.addColorStop(0.8,'#9061fe')
    g.addColorStop(1,'#7d8cff')
    c.strokeStyle = g
    c.fillStyle = g
    for (let i = 0; i < 120; i++) {
      const d = r * (1.17 + rand() * 1.45)
      const bright = 0.02 + 0.15 * Math.exp(-((d / r - 1.74) ** 2) / 0.022)
      c.globalAlpha = bright * rand()
      c.lineWidth = i % 4 ? 0.7 : 3
      c.beginPath()
      c.ellipse(0, 0, d, d * 0.36, 0, 0, tau)
      c.stroke()
    }
    for (let i = 0; i < 30; i++) {
      const d = r * (1.15 + rand() * 1.58), start = rand() * tau
      c.globalAlpha = rand() * 0.5 + 0.18
      c.lineWidth = i % 5 ? 0.58 : 1.1
      c.beginPath()
      c.ellipse(0, 0, d, d * 0.36, 0, start, start + rand() * 3.4)
      c.stroke()
    }
    for (let i = 0; i < 39000; i++) {
      const a = rand() * tau
      const d = r * (i % 3 ? 1.8 + (rand() + rand() - 1) * 0.49 : 1.13 + rand() * 1.48)
      const scatter = (rand() - 0.5) * r * (0.02 + rand() ** 8 * 0.32)
      const s = (0.35 + rand() ** 4 * 1.6) * Math.min(1.2,r / 130)
      c.globalAlpha = 0.06 + rand() ** 2 * 0.7
      c.fillRect(cos(a)*d,sin(a)*d*0.36+scatter,s,s)
    }
  }
  // The contour cloud stays in face space. Only the light travelling over it moves.
  const relief = new Image()
  const faceLayer = document.createElement('canvas')
  const faceContext = faceLayer.getContext('2d')
  const band = document.createElement('canvas')
  const pigment = band.getContext('2d')
  const between = (a,b) => a + (b-a) * Math.random()
  const soft = n => (n = Math.min(1, Math.max(0, n)), n*n*(3-2*n))
  const lights = Array.from({ length: 440 }, () => ({
    u: Math.random(), v: between(-1, 1), w: between(.15,.42),
    size: between(.23,1.06), phase: between(0,tau), hue: Math.random()
  }))
  let onEye = false, eye = Math.random()<.5 ? -1 : 1, wave, lastFocus
  function newWave(first) {
    onEye = !onEye
    let focus
    if (onEye) {
      eye = -eye
      focus = [eye * 48, -24]
    } else {
      const targets = [[-8,10], [8,35], [-21,65], [21,65], [eye*49,-46], [-eye*56,7]]
      let i
      do { i = Math.floor(Math.random()*targets.length) } while (i === lastFocus)
      lastFocus = i
      focus = targets[i]
    }
    const duration = between(2.55,3.55)
    wave = {
      start:time-(first ? duration*.45 : 0), duration, x:focus[0]+between(-4,4), y:focus[1]+between(-2,2),
      angle: between(-.66,.66), bend:between(-.38,.38), sign:Math.random()<.5?-1:1,
      sx:between(.86,1.07), sy:between(.84,1.09), phase:between(0,tau)
    }
  }
  function buildBand() {
    // A feathered, corrugated footprint has no straight scanning edge.
    band.width=360
    band.height=216
    const data=pigment.createImageData(band.width, band.height)
    for(let j=0;j<216;j++) for(let i=0;i<360;i++){
      const x=(i-180)/2, y=(j-108)/2
      const d=y-4.6*sin(.061*x)-1.6*sin(.132*x)
      const ay=34+3.5*sin(x*.102+1)-1.7*sin(.175*x)
      const q=sqrt((x/74)**2+(d/ay)**2)
      const k=4*(j*360+i)
      data.data[k]=data.data[k+1]=data.data[k+2]=255
      data.data[k+3]=Math.round(255*(1-soft((q-.43)/.57)))
    }
    pigment.putImageData(data,0,0)
  }
  function drawTide() {
    if (!relief.naturalWidth) return
    if (!wave || time>=wave.start+wave.duration) newWave(!wave)
    const u=(time-wave.start)/wave.duration, t=u*2-1
    // The crest lingers briefly around the landmark, then quickly washes away.
    const travel=wave.sign*(43*t+49*t*t*t)
    const pitch=wave.angle+.12*sin(3*t)
    const x=wave.x+travel*cos(pitch)-wave.bend*travel*sin(pitch)
    const y=wave.y+travel*sin(pitch)+wave.bend*travel*cos(pitch)+4*sin(4*t)
    const localWidth=wave.sx*(1-.46*soft((43-Math.abs(x))/38))
    const alpha=soft(u/.23)*soft((1-u)/.23)
    const w=faceLayer.width, f=faceContext
    f.setTransform(1,0,0,1,0,0)
    f.clearRect(0,0,w,w)
    f.globalCompositeOperation='source-over'
    f.drawImage(relief,0,0,w,w)
    f.translate(w/2,w/2)
    f.scale(w/290,w/290)
    f.translate(x,y)
    f.rotate(pitch)
    f.scale(localWidth,wave.sy)
    f.globalCompositeOperation='destination-in'
    f.drawImage(band,-90,-54,180,108)
    ctx.save()
    ctx.translate(cx,cy)
    ctx.scale(r/145,r/145)
    ctx.rotate(tilt*.065+.012*sin(.6*time))
    ctx.beginPath()
    ctx.arc(0,0,141,0,tau)
    ctx.clip()
    ctx.globalAlpha=alpha
    ctx.drawImage(faceLayer,-145,-145,290,290)
    ctx.translate(x,y)
    ctx.rotate(pitch)
    ctx.scale(localWidth,wave.sy)
    ctx.globalCompositeOperation='lighter'
    const a=wave.phase-time*wave.sign*1.8
    // Each ion follows a moving wavefront. Keep the pupil clear between the crests.
    for(const p of lights){
      const b=((p.u+time*p.w*wave.sign)%1+1)%1
      const h=b*2-1
      const dx=h*113
      const edge=sin(PI*b)
      const dy=(p.v>0?1:-1)*(20+Math.abs(p.v)**2*16)+
          6.1*sin(.057*dx+a+p.v*.6)+3.5*sin(.097*dx+a*.7)+p.v*3
      const s=p.size*(.92+.36*sin(time*3+p.phase))
      ctx.globalAlpha=alpha*edge*(.2+.7*(1-Math.abs(p.v)))
      ctx.fillStyle=p.hue<.32?'#f0ffff':p.hue<.66?'#40efff':'#aa90ff'
      ctx.fillRect(dx,dy,s*1.74,s)
    }
    ctx.restore()
  }
  buildBand()
  relief.onload=()=>{ if(width && height) render() }
  relief.src=new URL('./relief.webp?v=2',document.currentScript.src).href

  function render() {
    if (!width || !height) return
    ctx.setTransform(dpr,0,0,dpr,0,0)
    ctx.clearRect(0,0,width,height)
    ctx.drawImage(stars,0,0,width,height)
    ctx.translate(cx,cy)
    ctx.rotate(tilt + sin(time * 0.22) * 0.029)
    const scale = opening / 0.36 + sin(time * 0.34) * 0.05
    const side = front => {
      ctx.save()
      ctx.scale(1, scale)
      ctx.beginPath()
      ctx.rect(-r*3,front ? 0 : -r*1.35,r*6,r*1.35)
      ctx.clip()
      ctx.drawImage(ring,-r*3,-r*1.35,r*6,r*2.7)
      ctx.restore()
    }
    side(false)
    ctx.save()
    ctx.rotate(0.65 + spin + time * 0.038)
    ctx.drawImage(planet,-r*1.75,-r*1.75,r*3.5,r*3.5)
    ctx.restore()
    ctx.setTransform(dpr,0,0,dpr,0,0)
    drawTide()
    ctx.translate(cx,cy)
    ctx.rotate(tilt + sin(time * 0.22) * 0.029)
    side(true)
    ctx.globalCompositeOperation = 'lighter'
    for (const p of dust) {
      const angle = p.a + time * p.speed + spin
      let x = cos(angle) * p.d, y = sin(angle) * p.d * scale * 0.36 + p.dy
      if (sin(angle) < 0 && x*x+y*y < r*r) continue
      if (pointer && !drag) {
        const dx = x - pointer.x, dy = y - pointer.y
        const force = Math.max(0, 1 - (dx*dx + dy*dy) / 7000)
        x += dx * force
        y += dy * force
      }
      ctx.globalAlpha = 0.42 + 0.37 * sin(p.a * 3 + time * p.speed * 6)
      ctx.fillStyle = x < 0 ? '#70eaff' : '#bb98ff'
      if (p.star) glint(ctx,x,y,p.s)
      else ctx.fillRect(x,y,p.s,p.s)
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }

  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    if (!width || !height) return
    dpr = Math.min(devicePixelRatio || 1, 2)
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    const mobile = innerWidth <= 720
    r = Math.min(width * (mobile ? 0.184 : 0.161), height * 0.282)
    cx = width * (mobile ? 0.5 : 0.547)
    cy = height * (mobile ? 0.48 : 0.49)
    faceLayer.width = faceLayer.height = Math.min(696,Math.max(360,Math.ceil(2*r*dpr)))
    seed = 273
    stars = layer(width, height, buildStars)
    planet = layer(3.5*r,3.5*r,buildPlanet)
    ring = layer(6*r,2.7*r,buildRing)
    dust = Array.from({length: mobile ? 650 : 1550}, (_, i) => ({
      a: rand()*tau, speed: 0.13+rand()*0.32, d: (1.16+rand()*1.67)*r,
      dy: (rand()-0.5)*rand()**2*r*0.84, s: 0.52+rand()**2*1.7, star: i % 119 === 0,
    }))
    render()
  }
  function animate(now) {
    frame = 0
    if (now - last >= 32) {
      time += Math.min(90, now - last) / 1000
      last = now
      render()
    }
    schedule()
  }
  function schedule() {
    if (running && visible && !drag && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(animate)
    } else {
      cancelAnimationFrame(frame)
      frame = 0
    }
    toggle.toggleAttribute('data-hold', !running)
    toggle.setAttribute('aria-label', running ? '暂停动画' : '继续动画')
  }
  const clamp = () => {
    opening = Math.min(0.52,Math.max(0.17,opening))
    tilt = Math.min(0.59,Math.max(-0.62,tilt))
    render()
  }
  canvas.onpointerdown = e => {
    if (e.button !== 0 || drag) return
    drag = { id: e.pointerId, x:e.clientX, y:e.clientY }
    canvas.setPointerCapture(e.pointerId)
    schedule()
  }
  canvas.onpointermove = e => {
    if (drag?.id === e.pointerId) {
      tilt += (e.clientX - drag.x) * 0.004
      spin += (e.clientX - drag.x) * 0.006
      opening += (e.clientY - drag.y) * 0.002
      drag.x = e.clientX
      drag.y = e.clientY
      clamp()
    } else {
      const x = e.offsetX - cx, y = e.offsetY - cy
      pointer = { x:x*cos(tilt)+y*sin(tilt), y:y*cos(tilt)-x*sin(tilt) }
    }
  }
  canvas.onpointerleave = () => { pointer = null }
  canvas.onlostpointercapture = () => { drag = pointer = null; schedule() }
  toggle.onclick = () => { running = !running; schedule() }
  canvas.onkeydown = e => {
    if (e.key === ' ') toggle.click()
    else if (e.key === 'ArrowLeft') tilt -= 0.09
    else if (e.key === 'ArrowRight') tilt += 0.09
    else if (e.key === 'ArrowUp') opening -= 0.04
    else if (e.key === 'ArrowDown') opening += 0.04
    else return
    e.preventDefault()
    clamp()
  }
  toggle.parentElement.hidden = false
  reduced.addEventListener('change', () => { running = !reduced.matches; schedule() })
  document.addEventListener('visibilitychange',schedule)
  new ResizeObserver(() => {
    if (width !== canvas.clientWidth || height !== canvas.clientHeight) resize()
  }).observe(canvas)
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule() }).observe(canvas)
  resize()
  schedule()
})()
