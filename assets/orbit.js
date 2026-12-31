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
  // A fixed mechanical shell is lit by one breaking wave at a time.
  const shell = new Image()
  const layer2d = () => document.createElement('canvas')
  const plate = layer2d(), brush = layer2d(), shade = layer2d()
  const field = plate.getContext('2d')
  const between = (a,b) => a + (b-a)*Math.random()
  const smooth = value => {
    const v = Math.min(1,Math.max(0,value))
    return v*v*(3-2*v)
  }
  const ions = Array.from({length:520}, () => ({
    x: Math.random(), edge: Math.random() < .5 ? -1 : 1, speed: between(.13,.37),
    spread: Math.random()**2, phase: between(0,tau), size: between(.26,1.34),
    color: ['#5cfdff','#4bceff','#9984ff','#edffff'][Math.floor(Math.random()*4)]
  }))
  // The footprint has a crest and a thin, feathered wake. It never exposes the whole helmet.
  function makeBrush() {
    const width=brush.width=480, height=brush.height=320
    const c=brush.getContext('2d'), pixels=c.createImageData(width,height)
    for(let j=0;j<height;j++) for(let i=0;i<width;i++){
      const x=i/2-120, y=j/2-80
      const fall=y-6*sin(.05*x)-2.2*sin(.11*x)
      const span=57+5*cos(x*.071)+3*sin(.17*x)
      const q=sqrt((x/102)**2 + (fall/span)**2)
      const edge=sqrt((x/119)**2 + (fall/72)**2)
      const k=4*(j*width+i)
      pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=255
      const alpha=.86*(1-smooth((q-.35)/.62))+.14*(1-smooth((edge-.48)/.49))
      // Break up the foam without flickering from frame to frame.
      const grain=sin(i*57.71+j*2.37)*43758.5453
      pixels.data[k+3]=Math.round(255*(alpha+1.1*alpha*(1-alpha)*(grain-Math.floor(grain)-.5)))
    }
    c.putImageData(pixels,0,0)
    shade.width=shade.height=144
    const s=shade.getContext('2d')
    const shadow=s.createRadialGradient(72,72,0,72,72,72)
    shadow.addColorStop(0,'#000')
    shadow.addColorStop(.38,'#000')
    shadow.addColorStop(1,'transparent')
    s.fillStyle=shadow
    s.fillRect(0,0,144,144)
  }
  // Positions in the 290-unit planet projection. The two sockets are at
  // different heights because the face is turned towards the left.
  const eyes = [[11,-23],[-63,-8]]
  const plates = [[24,-76],[51,12],[-22,77],[95,-53],[-47,25]]
  let wave, nextEye=0, wasOptic=false, lastTarget=-1
  const remaining=[]
  function nextWave(start,first) {
    const optic=first || !wasOptic
    let x,y
    if(optic){
      x=eyes[nextEye][0]+(nextEye ? -2 : 10)
      y=eyes[nextEye][1]
      nextEye=1-nextEye
    } else {
      if(!remaining.length) remaining.push(...plates.keys())
      let i
      do { i=Math.floor(Math.random()*remaining.length) } while(remaining[i]===lastTarget)
      lastTarget=remaining.splice(i,1)[0]
      x=plates[lastTarget][0]
      y=plates[lastTarget][1]
    }
    wasOptic=optic
    const duration=between(2.7,3.5)
    wave={
      start:first ? start-duration*.50 : start, duration,
      x:x+between(-3,3),y:y+between(-3,3),
      angle: first ? -.23 : between(-.86,.86), bend:between(-.4,.4),
      direction:first ? -1 : (Math.random()<.5 ? -1 : 1),
      sx:between(.90,1.10),sy:first ? 1.10 : between(.91,1.08),phase:between(0,tau)
    }
  }
  function drawTide() {
    if (!shell.naturalWidth || !plate.width) return
    if (!wave) nextWave(time,true)
    while(time>=wave.start+wave.duration) nextWave(wave.start+wave.duration,false)
    const u=(time-wave.start)/wave.duration, t=2*u-1
    const along=wave.direction*(61*t+51*t*t*t)
    const pitch=wave.angle+.16*sin(2.9*t)
    const x=wave.x+along*(cos(pitch)-wave.bend*sin(pitch))
    const y=wave.y+along*(sin(pitch)+wave.bend*cos(pitch))+6*sin(4*t)
    const strength=smooth(u/.21)*smooth((1-u)/.21)
    const breadth=wave.sx*(1-.45*smooth((49-Math.abs(x+26))/40)*smooth((72-Math.abs(y+16))/44))
    const w=plate.width
    field.setTransform(1,0,0,1,0,0)
    field.clearRect(0,0,w,w)
    field.globalCompositeOperation='source-over'
    field.drawImage(shell,0,0,w,w)
    // Fade the trailing socket before the leading one appears. The two
    // transitions do not overlap, even for a wave travelling vertically.
    field.globalCompositeOperation='destination-out'
    for(const [ex,ey] of eyes){
      field.globalAlpha=smooth((Math.abs(x-ex)-25)/12)
      const s=w/290
      if(field.globalAlpha) field.drawImage(shade,w/2+(ex-36)*s,w/2+(ey-36)*s,72*s,72*s)
    }
    field.globalAlpha=1
    field.translate(w/2,w/2)
    field.scale(w/290,w/290)
    field.translate(x,y)
    field.rotate(pitch)
    field.scale(breadth,wave.sy)
    field.globalCompositeOperation='destination-in'
    field.drawImage(brush,-120,-80,240,160)
    ctx.save()
    ctx.translate(cx,cy)
    ctx.scale(r/145,r/145)
    ctx.rotate(tilt*.07+.014*sin(.61*time))
    ctx.beginPath()
    ctx.arc(0,0,141,0,tau)
    ctx.clip()
    ctx.globalAlpha=strength
    ctx.drawImage(plate,-145,-145,290,290)
    ctx.globalCompositeOperation='lighter'
    ctx.translate(x,y)
    ctx.rotate(pitch)
    const phase=wave.phase-time*wave.direction*1.65
    const xcos=cos(pitch), ysin=sin(pitch)
    const strand=ctx.createLinearGradient(-116,0,116,0)
    strand.addColorStop(0,'#3982ff00')
    strand.addColorStop(.3,'#69eaff')
    strand.addColorStop(.55,'#b9faff')
    strand.addColorStop(.75,'#917dff')
    strand.addColorStop(1,'#9a65ff00')
    ctx.strokeStyle=strand
    for(let k=0;k<4;k++){
      const sign=k%2 ? -1 : 1
      ctx.lineWidth=k<2 ? 1.28 : .66
      ctx.globalAlpha=strength*(k<2 ? .60 : .36)
      ctx.beginPath()
      for(let j=-116;j<=116;j+=2){
        const y0=sign*(34+(k>1 ? 6:0))*wave.sy + 8.4*sin(.047*j+phase+k*.18)+4.5*sin(.09*j+phase*.7)
        if(j===-116)ctx.moveTo(j,y0)
        else ctx.lineTo(j,y0)
      }
      ctx.stroke()
    }
    // Fast grains trace the two ridges while slower charged particles drift behind.
    for(const p of ions){
      const b=((p.x+time*p.speed*wave.direction)%1+1)%1
      const dx=(b*2-1)*127
      const lift=sin(PI*b)
      const dy=p.edge*(32+16*p.spread)*wave.sy+
        8.4*sin(.047*dx+phase+p.spread)+4.5*sin(.09*dx+phase*.7)+p.spread*8*sin(p.phase+time)
      const d=p.size*(.96+.32*sin(4*time+p.phase))
      ctx.globalAlpha=strength*lift*(.86-.48*p.spread)*smooth((142-sqrt((x+dx*xcos-dy*ysin)**2+(y+dx*ysin+dy*xcos)**2))/20)
      ctx.fillStyle=p.color
      ctx.fillRect(dx,dy,2.04*d,d)
    }
    ctx.restore()
  }
  makeBrush()
  shell.onload=()=>{if(width && height) render()}
  shell.src=new URL('./relief.webp?v=3',document.currentScript.src).href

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
    plate.width = plate.height = Math.min(696,Math.max(360,Math.ceil(2*r*dpr)))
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
