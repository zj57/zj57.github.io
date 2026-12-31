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
        c.fillStyle = surfaceColor(x,y,rand())
        const size = surfaceGrain(rand(),z)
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
  // Both layers use the same screen-space grain size, including the
  // perspective increase near the limb. Bright areas add points, not size.
  function surfaceGrain(random,z) {
    return (.22+random*.93+.55*(1-z))*Math.max(.72,r/158)
  }
  const palette = ['#32adff','#54e9ff','#7ae7ff','#a2faff','#6d7eff','#a070f8','#ae99ff']
  function surfaceColor(x,y,shade) {
    return palette[Math.floor(x+y*.5 < -.02 ? shade*4 : 4+shade*3)]
  }
  // The relief is a light field only. Changing it can change a passing
  // grain's brightness, never its position, velocity, size or colour.
  const guide = new Image()
  const grid = 580
  const relief = new Float32Array(grid*grid)
  const between = (a,b) => a+(b-a)*Math.random()
  const smooth = value => {
    const v = Math.min(1,Math.max(0,value))
    return v*v*(3-2*v)
  }
  const eyes = [[11,-23,7.8],[-63,-8,6.55]]
  function sampleFace() {
    const source = document.createElement('canvas')
    const n = source.width = source.height = guide.naturalWidth
    const reader = source.getContext('2d')
    reader.drawImage(guide,0,0)
    const data = reader.getImageData(0,0,n,n).data
    source.width = source.height = 1
    let state = 78659
    const rng = () => ((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
    const add = (x,y,light,iris=false) => {
      if(!iris && eyes.some(([ex,ey,rad])=>Math.hypot(x-ex,y-ey)<rad+1)) return
      // Soft, subpixel samples keep small seams from blinking as grains cross.
      const u=2*x+grid/2, v=2*y+grid/2
      const kx=Math.round(u), ky=Math.round(v)
      if(kx<5||ky<5||kx>=grid-5||ky>=grid-5) return
      for(let j=ky-4;j<=ky+4;j++) for(let i=kx-4;i<=kx+4;i++){
        const d=(u-i)**2+(v-j)**2
        relief[j*grid+i]+=light*Math.exp(-d*(iris ? .5 : .28))
      }
    }
    // Sample the original relief more densely where brightness changes sharply.
    const step=1.72
    for(let row=-82; row<=82; row++) for(let col=-55; col<=82; col++){
      const x=(col+.5*(row&1)+.34*(rng()-.5))*step
      const y=row*step+2.5*sin(x*.048+row*.167)+.8*(rng()-.5)
      if(x*x+y*y>140*140) continue
      const i=Math.floor(n*(x/290+.5)), j=Math.floor(n*(y/290+.5))
      const k=4*(j*n+i)
      if(data[k+3]<35) continue
      const light=Math.max(0,(data[k+1]-10)/200)
      const edge=Math.max(Math.abs(data[k-11]-data[k+13]),
        Math.abs(data[k+1-12*n]-data[k+1+12*n]))/190
      const weight=Math.min(1,light*.87+edge*.79)
      if(weight<.08 && rng()>.24) continue
      const flux=(.21+weight*1.19)*data[k+3]/255
      add(x,y,flux)
      if(weight>.29 && rng()<weight+.21){
        add(x+(rng()-.5)*1.48,y+(rng()-.5)*1.48,flux*.83)
      }
    }
    // Sparse mechanical accents are sampled as discrete emitters. Coordinates
    // here follow the supplied 2048px artwork before its spherical projection.
    function seam(path,spacing=2,light=.83) {
      let left=0
      for(let i=2;i<path.length;i+=2){
        const x=path[i-2], y=path[i-1], dx=path[i]-x, dy=path[i+1]-y
        const length=Math.hypot(dx,dy)*.237
        while(left<length){
          const u=left/length
          add((x+u*dx-903)*.237,(y+u*dy-842)*.237,
            light*(1.42+.56*rng()))
          left+=spacing*.32
        }
        left-=length
      }
    }
    seam([790,655,858,633,935,618,981,617,1037,629,1071,648,1100,673,1135,727])
    seam([803,759,807,798,837,824,891,849,955,861,1025,855,1076,838,1118,796,1142,756])
    seam([850,790,870,771,895,747,919,731,940,723,958,721,976,723,999,730,1017,741,1036,754],2,.89)
    seam([854,789,886,784,923,781,950,778,979,771,1001,761,1026,752],2,.78)
    seam([874,751,909,718,942,704,976,705,1006,715,1029,731],2.33,.48)
    seam([856,800,908,797,955,790,993,780,1025,762],2.4,.47)
    seam([542,750,553,790,572,828,574,862,565,918,579,931,605,926,647,900],2.25,.66)
    seam([692,812,711,800,737,798,761,808,787,838],2.29,.65)
    seam([543,735,583,703,627,692,659,703,691,727,707,759,687,852,660,919,651,953,662,978,699,1006])
    seam([578,825,598,798,625,784,661,787,697,811,664,831,617,846,590,845],2)
    seam([971,426,910,541,890,550,855,633],2.75)
    seam([965,861,967,908,1061,952,1128,983,1278,878],2.62)
    seam([766,796,799,829,833,846],2.3,.55)
    seam([569,909,566,968,593,1059,632,1171,678,1313,716,1382,771,1402,913,1386,1053,1317,1204,1230],2.4)
    seam([680,1159,708,1146,759,1138,804,1137,905,1145],2.5,.64)
    for(const ring of [38,65,91]){
      const count=Math.floor(.237*tau*ring/1.04)
      for(let j=0;j<count;j++){
        const a=j*tau/count
        add(104+.162*ring*cos(a),-58+.237*ring*sin(a)+.06*ring*cos(a),
            1.0+rng()*.36)
      }
    }
    // Broken, widely spaced arcs. Keep the pupil and the catchlight clear.
    for(const [ex,ey,radius] of eyes){
      for(const f of [.64,.82,.99]){
        const count=Math.round(tau*radius*f/1.04)
        for(let j=0;j<count;j++){
          const a=tau*(j+.32*rng())/count+f*6
          const rr=radius*(f+.09*(rng()-.5))
          if(rng()>.10) add(ex+cos(a)*rr,ey+sin(a)*rr,2.45,true)
        }
      }
      add(ex-.25*radius,ey-.56*radius,2.45,true)
    }
    // Feather the sides of each row into the ambient latitude bands.
    for(let j=0;j<grid;j++){
      const row=j*grid
      let lo=0, hi=grid-1
      while(lo<hi && !relief[row+lo]) lo++
      while(hi>lo && !relief[row+hi]) hi--
      for(let i=lo;i<=hi;i++){
        const fade=smooth(Math.min(i-lo,hi-i)/36)
        const f=1-Math.exp(-relief[row+i]*.84)
        relief[row+i]=fade*f*f
      }
    }
  }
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
      angle: first ? -.23 : between(-.80,.45), bend:between(-.4,.4),
      sx:between(.90,1.10),sy:first ? 1.10 : between(.91,1.08),phase:between(0,tau)
    }
  }
  // One current crosses the entire hemisphere. Longitude advances evenly
  // in 3D, so the projected grains slow down near the edges of the globe.
  function buildCurrent() {
    const grains=new Float32Array(150000*6)
    let seed=4138, at=0
    const next=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    for(let row=-144;row<=144;row++){
      const count=Math.ceil(1.32*PI*sqrt(145*145-row*row))
      for(let i=0;i<count;i++){
        const y=row+.68*(next()-.5)
        const orbit=sqrt(145*145-y*y)
        const angle=(i+.65*next()+.5*(row&1))*PI/count
        grains[at++]=orbit*cos(angle)
        grains[at++]=y
        grains[at++]=orbit*sin(angle)
        grains[at++]=next()
        grains[at++]=next()
        grains[at++]=next()
      }
    }
    return grains.subarray(0,at)
  }
  const current=buildCurrent()
  function surfaceSpin() {
    return spin+time*.038
  }
  function drawTide(turn=time/30,rotation=surfaceSpin()) {
    if (!wave) nextWave(time,true)
    while(time>=wave.start+wave.duration) nextWave(wave.start+wave.duration,false)
    const u=(time-wave.start)/wave.duration, t=2*u-1
    const along=41*t+24*t*t*t
    const pitch=wave.angle+.13*sin(2.9*t)
    const ca=cos(pitch), sa=sin(pitch)
    const x=wave.x+along*(ca-wave.bend*sa)
    const y=wave.y+along*(sa+wave.bend*ca)+5*sin(3*t)
    const strength=smooth(u/.32)*smooth((1-u)/.34)
    const phase=wave.phase-1.6*time
    const gate=eyes.map(([ex])=>smooth((Math.abs(x-ex)-21)/16))
    const azimuth=turn*PI
    const c=cos(azimuth), s=sin(azimuth)
    const axis=tilt*.78+rotation, ct=cos(axis), st=sin(axis)
    const screen=145/r
    const power=Math.min(1,(r/114)**1.42)
    const width=1/(93*wave.sx), height=1/(57*wave.sy)
    ctx.save()
    ctx.translate(cx,cy)
    ctx.scale(1/screen,1/screen)
    ctx.globalCompositeOperation='lighter'
    for(let k=0;k<current.length;k+=6){
      const x0=current[k], y0=current[k+1], z0=current[k+2]
      const depth=z0*c-x0*s
      const z=Math.abs(depth)/145
      if(z<.22) continue
      const X=(x0*c+z0*s)*(depth<0 ? -1 : 1)
      const Y=y0+z*(4.6*sin(X*.045+y0*.049-turn*tau*3)+2.2*sin(X*.026-y0*.074+turn*tau*2))
      const px=X*ct-Y*st, py=X*st+Y*ct
      const radius2=px*px+py*py
      if(radius2>=141*141) continue
      const seed=current[k+5]
      // Dim grains remain in motion between reveals. The wave only
      // modulates their light, with no dark backing or outlined edges.
      let light=seed<.065 ? .18+.14*sin(X*.064+y0*.08-turn*tau*2) : 0
      const dx=px-x, dy=py-y
      const forward=dx*ca+dy*sa
      const a=forward*width
      const b=(dy*ca-dx*sa-6*sin(.046*forward+phase))*height
      const dist=a*a+b*b
      if(dist<2.6){
        const crest=strength*Math.exp(-1.93*dist)
        const gx=px*2+grid/2, gy=py*2+grid/2
        const i=gx|0, j=gy|0, fx=gx-i, fy=gy-j, idx=j*grid+i
        const top=relief[idx]*(1-fx)+relief[idx+1]*fx
        const bottom=relief[idx+grid]*(1-fx)+relief[idx+grid+1]*fx
        let glow=top*(1-fy)+bottom*fy
        for(let e=0;e<2;e++){
          const ex=px-eyes[e][0], ey=py-eyes[e][1]
          const d2=ex*ex+ey*ey
          if(d2<34*34) glow*=1-gate[e]*(1-smooth((d2-144)/1012))
        }
        light+=crest*(glow*(1.01+.4*seed)+(seed<.12 ? .078 : 0))
      }
      if(light<.012) continue
      const size=surfaceGrain(current[k+3],z)*screen
      // Interleave cool tones across the transition instead of a hard divide.
      const tint=(current[k+4]-.5)*.56
      ctx.fillStyle=surfaceColor(px/145+tint,py/145,seed)
      ctx.globalAlpha=Math.min(1,light*power)*smooth((141*141-radius2)/6700)
      ctx.fillRect(px-size/2,py-size/2,size,size)
    }
    ctx.restore()
  }
  guide.onload=()=>{
    sampleFace()
    if(width && height) render()
  }
  guide.src=new URL('./relief.webp?v=3',document.currentScript.src).href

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
    ctx.rotate(0.65 + surfaceSpin())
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
