// UC-DK-11: embers, sparks, leaning tiles. effects.js loads this file only on a strong computer
const root = document.documentElement;
const hero = document.querySelector('.hero');
const panel = document.querySelector('.hero-visual');
const random = (from, to) => from + Math.random() * (to - from);
const tiers = [{ pixels: 450000, frame: 1000 / 30, embers: 260, sparks: 320 },
  { pixels: 160000, frame: 1000 / 20, embers: 120, sparks: 160 }];
const SAMPLE = 12;
const STALL = 500;

const VERTEX = `attribute vec2 place;attribute vec3 look;uniform vec2 size;uniform float scale;varying vec2 v;
void main(){gl_Position=vec4(place/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);gl_PointSize=look.x*scale;v=look.yz;}`;
const FRAGMENT = `precision mediump float;varying vec2 v;
void main(){float d=distance(gl_PointCoord,vec2(.5))*2.;float a=(smoothstep(1.,0.,d)*.55+smoothstep(.45,.1,d)*.6)*v.x;
gl_FragColor=vec4(mix(vec3(1.,.34,.03),vec3(1.,.86,.55),v.y)*a,a*.35);}`;

// a canvas with glowing points; a point is { x, y, vx, vy, size, life, age, heat, pull }
class Sparks {
  constructor(place, name, limit, pixels) {
    this.limit = limit;
    this.points = [];
    this.pixels = pixels;
    this.painted = false;
    this.data = new Float32Array(limit * 5);
    this.canvas = document.createElement('canvas');
    this.canvas.className = name;
    this.canvas.setAttribute('aria-hidden', 'true');
    const gl = this.gl = this.canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
    if (!gl) return;
    const program = this.program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { this.remove(); this.gl = null; return; }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer = gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (const [title, count, from] of [['place', 2, 0], ['look', 3, 8]]) {
      const at = gl.getAttribLocation(program, title);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, count, gl.FLOAT, false, 20, from);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.size = gl.getUniformLocation(program, 'size');
    this.scale = gl.getUniformLocation(program, 'scale');
    place.prepend(this.canvas);
    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(this.canvas);
    this.resize();
  }
  resize() {
    const { gl, canvas } = this;
    this.width = Math.max(1, canvas.clientWidth);
    this.height = Math.max(1, canvas.clientHeight);
    const scale = Math.min(devicePixelRatio, 1.5, Math.sqrt(this.pixels / (this.width * this.height)));
    const w = Math.max(1, Math.floor(this.width * scale));
    const h = Math.max(1, Math.floor(this.height * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h; this.painted = false;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(this.size, this.width, this.height);
    gl.uniform1f(this.scale, scale);
  }
  quality(pixels, limit) {
    this.pixels = pixels;
    this.limit = limit;
    if (this.points.length > limit) this.points.splice(0, this.points.length - limit);
    this.resize();
  }
  add(point) { if (this.points.length < this.limit) this.points.push({ age: 0, pull: 0, ...point }); }
  draw(step) {
    const { gl, data } = this;
    if (!this.points.length && !this.painted) return;
    this.points = this.points.filter((point) => (point.age += step) < point.life);
    this.points.forEach((point, i) => {
      point.vy += point.pull * step;
      point.x += point.vx * step;
      point.y += point.vy * step;
      const part = point.age / point.life;
      data.set([point.x, point.y, point.size, Math.min(1, part * 8) * (1 - part), point.heat * (1 - part)], i * 5);
    });
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.painted = Boolean(this.points.length);
    if (!this.painted) return;
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, this.points.length * 5));
    gl.drawArrays(gl.POINTS, 0, this.points.length);
  }
  clear() {
    this.points = [];
    if (this.painted && this.gl && !this.gl.isContextLost()) this.gl.clear(this.gl.COLOR_BUFFER_BIT);
    this.painted = false;
  }
  remove() {
    this.resizer?.disconnect();
    if (this.gl && !this.gl.isContextLost()) {
      if (this.buffer) this.gl.deleteBuffer(this.buffer);
      if (this.program) this.gl.deleteProgram(this.program);
      this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    this.canvas.remove();
  }
}

export function start(canShow, lists) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('strong.css', import.meta.url);
  document.head.append(link);

  let embers = null;
  let sparks = null;
  const ends = new AbortController();
  const listen = (target, type, act) => target.addEventListener(type, act, { passive: true, signal: ends.signal });
  let on = false;
  let ended = false;
  let away = false;
  let request = 0;
  let watchdog = 0;
  let lastFrame = 0;
  let lastDraw = 0;
  let lastActive = 0;
  let heroSeen = false;
  let pointer = null;
  let pending = null;
  let pendingTile = null;
  let from = null;
  let times = [];
  let tier = 0;

  const hasWork = () => heroSeen || sparks?.points.length || sparks?.painted || pending || pendingTile;
  const reset = () => {
    cancelAnimationFrame(request);
    clearInterval(watchdog);
    request = watchdog = lastFrame = lastDraw = 0;
    times = [];
  };
  const pause = () => {
    reset();
    pending = pendingTile = pointer = from = null;
    embers?.clear();
    sparks?.clear();
  };
  const remove = () => {
    on = false;
    pause();
    root.classList.remove('is-strong');
    for (const tile of [panel, ...document.querySelectorAll('.tile')]) {
      tile.style.removeProperty('--turn-x'); tile.style.removeProperty('--turn-y');
    }
    const layers = [embers, sparks];
    embers = sparks = null;
    for (const layer of layers) layer?.remove();
  };
  const quit = () => {
    ended = true;
    ends.abort();
    watcher.disconnect();
    remove();
  };
  const downgrade = () => {
    if (tier + 1 >= tiers.length) {
      try { sessionStorage.setItem('portfolio-strong', 'off'); } catch { /* measured again on the next page */ }
      quit();
      return;
    }
    tier += 1;
    const quality = tiers[tier];
    embers.quality(quality.pixels, quality.embers);
    sparks.quality(quality.pixels, quality.sparks);
    times = [];
    lastDraw = lastFrame = 0;
    lastActive = performance.now();
  };

  function feedEmbers(step) {
    const { width, height, points } = embers;
    if (Math.random() < step * 48) {
      embers.add({
        // most of them rise on the right, behind the panel
        x: width * (1 - Math.random() ** 1.7), y: height * random(0.55, 1.02), vx: random(-8, 8), vy: random(-46, -16),
        size: random(4, 12) * (Math.random() < 0.1 ? 2 : 1), life: random(4, 8), heat: random(0.2, 1),
      });
    }
    const box = pointer && embers.canvas.getBoundingClientRect();
    for (const point of points) {
      point.vx += Math.sin(point.age * 1.7 + point.size) * 9 * step;
      if (!box) continue;
      const x = point.x - (pointer.clientX - box.left);
      const y = point.y - (pointer.clientY - box.top);
      const far = Math.hypot(x, y) || 1;
      if (far > 150) continue;
      point.vx += x / far * (150 - far) * 2.4 * step;
      point.vy += y / far * (150 - far) * 2.4 * step;
    }
  }
  function feedPointer() {
    if (!pending) return;
    const { clientX: x, clientY: y } = pending;
    pending = null;
    const way = from ? Math.hypot(x - from.x, y - from.y) : 0;
    if (!from || way >= 9) {
      for (let i = 0; i < Math.min(6, way / 12); i += 1) {
        const part = Math.random();
        sparks.add({
          x: from.x + (x - from.x) * part, y: from.y + (y - from.y) * part, vx: random(-16, 16), vy: random(-22, 14),
          size: random(4, 10), life: random(0.4, 1), heat: random(0.3, 1), pull: 40,
        });
      }
      from = { x, y };
    }
    if (heroSeen) turnPanel(x, y);
  }
  const draw = (now) => {
    request = 0;
    if (!canShow()) { remove(); return; }
    if (!on || document.hidden || away) { pause(); return; }
    lastActive = performance.now();
    if (lastFrame && now > lastFrame) {
      const gap = now - lastFrame;
      times.push(gap);
      if (gap > 125 || (times.length >= SAMPLE && times.filter((ms) => ms > 34).length >= 3)) downgrade();
      else if (times.length >= SAMPLE) times.shift();
    }
    if (!on) return;
    lastFrame = now;
    if (!lastDraw || now - lastDraw >= tiers[tier].frame) {
      const step = lastDraw ? Math.min(0.1, (now - lastDraw) / 1000) : tiers[tier].frame / 1000;
      lastDraw = now;
      feedPointer();
      if (pendingTile) {
        const { tile, x, y } = pendingTile;
        pendingTile = null;
        const box = tile.getBoundingClientRect();
        tile.style.setProperty('--turn-y', (Math.min(1, Math.max(0, (x - box.left) / box.width)) * 2 - 1).toFixed(3));
        tile.style.setProperty('--turn-x', (Math.min(1, Math.max(0, (y - box.top) / box.height)) * 2 - 1).toFixed(3));
      }
      if (heroSeen) { feedEmbers(step); embers.draw(step); }
      sparks.draw(step);
    }
    if (hasWork()) request = requestAnimationFrame(draw);
    else reset();
  };
  const wake = () => {
    if (!on || request || document.hidden || away || !hasWork()) return;
    lastActive = performance.now();
    request = requestAnimationFrame(draw);
    watchdog = setInterval(() => {
      if (!canShow()) { remove(); return; }
      if (document.hidden || away) { pause(); return; }
      if (performance.now() - lastActive > STALL) downgrade();
    }, STALL);
  };
  listen(document, 'visibilitychange', () => { if (document.hidden) pause(); else wake(); });
  listen(window, 'pagehide', () => { away = true; pause(); });
  listen(window, 'pageshow', () => { away = false; wake(); });

  listen(window, 'pointermove', (event) => {
    if (!on || document.hidden || away || event.pointerType !== 'mouse') return;
    pointer = pending = { clientX: event.clientX, clientY: event.clientY };
    wake();
  });
  listen(window, 'pointerdown', (event) => {
    if (!on || document.hidden || away || event.pointerType !== 'mouse') return;
    for (let i = 0; i < 34; i += 1) {
      const angle = random(0, Math.PI * 2);
      const speed = random(60, 300);
      sparks.add({
        x: event.clientX, y: event.clientY, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 60,
        size: random(4, 11), life: random(0.35, 0.9), heat: random(0.5, 1), pull: 520,
      });
    }
    wake();
  });

  const turnPanel = (x, y) => {
    panel.style.setProperty('--turn-y', ((x / innerWidth - 0.5) * 2).toFixed(3));
    panel.style.setProperty('--turn-x', ((y / innerHeight - 0.5) * 2).toFixed(3));
  };
  for (const tile of document.querySelectorAll('.tile')) {
    listen(tile, 'pointermove', (event) => {
      if (!on || document.hidden || away || event.pointerType !== 'mouse') return;
      pendingTile = { tile, x: event.clientX, y: event.clientY };
      wake();
    });
    listen(tile, 'pointerleave', () => {
      if (pendingTile?.tile === tile) pendingTile = null;
      for (const name of ['--turn-x', '--turn-y']) tile.style.removeProperty(name);
    });
  }

  const watcher = new IntersectionObserver(([entry]) => {
    heroSeen = entry.isIntersecting;
    if (!heroSeen) embers?.clear();
    wake();
  });
  const update = () => {
    if (ended) return;
    if (root.classList.contains('is-light')) { quit(); return; }
    if (!canShow()) { remove(); return; }
    if (!embers || !sparks) {
      const quality = tiers[tier];
      try {
        embers = new Sparks(hero, 'embers', quality.embers, quality.pixels);
        sparks = new Sparks(document.body, 'sparks', quality.sparks, quality.pixels);
      } catch { quit(); return; }
      if (!embers.gl || !sparks.gl) { quit(); return; }
      for (const { canvas } of [embers, sparks]) canvas.addEventListener('webglcontextlost', () => {
        if (embers?.canvas === canvas || sparks?.canvas === canvas) quit();
      }, { once: true });
    }
    on = true;
    root.classList.add('is-strong');
    wake();
  };
  listen(document, 'motionchange', update);
  for (const list of lists) listen(list, 'change', update);
  watcher.observe(hero);
  update();
}
