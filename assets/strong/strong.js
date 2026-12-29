// UC-DK-11: embers, sparks, leaning tiles. effects.js loads this file only on a strong computer
const root = document.documentElement;
const hero = document.querySelector('.hero');
const panel = document.querySelector('.hero-visual');
const random = (from, to) => from + Math.random() * (to - from);

const VERTEX = `attribute vec2 place;attribute vec3 look;uniform vec2 size;uniform float scale;varying vec2 v;
void main(){gl_Position=vec4(place/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);gl_PointSize=look.x*scale;v=look.yz;}`;
const FRAGMENT = `precision mediump float;varying vec2 v;
void main(){float d=distance(gl_PointCoord,vec2(.5))*2.;float a=(smoothstep(1.,0.,d)*.55+smoothstep(.45,.1,d)*.6)*v.x;
gl_FragColor=vec4(mix(vec3(1.,.34,.03),vec3(1.,.86,.55),v.y)*a,a*.35);}`;

// a canvas with glowing points; a point is { x, y, vx, vy, size, life, age, heat, pull }
class Sparks {
  constructor(place, name, limit) {
    this.limit = limit;
    this.points = [];
    this.data = new Float32Array(limit * 5);
    this.canvas = document.createElement('canvas');
    this.canvas.className = name;
    this.canvas.setAttribute('aria-hidden', 'true');
    const gl = this.gl = this.canvas.getContext('webgl', { antialias: false });
    if (!gl) return;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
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
  }
  resize() {
    const { gl, canvas } = this;
    const scale = Math.min(devicePixelRatio, 1.5);
    this.width = canvas.clientWidth;
    this.height = canvas.clientHeight;
    canvas.width = Math.round(this.width * scale);
    canvas.height = Math.round(this.height * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(this.size, this.width, this.height);
    gl.uniform1f(this.scale, scale);
  }
  add(point) { if (this.points.length < this.limit) this.points.push({ age: 0, pull: 0, ...point }); }
  draw(step) {
    const { gl, data } = this;
    this.points = this.points.filter((point) => (point.age += step) < point.life);
    this.points.forEach((point, i) => {
      point.vy += point.pull * step;
      point.x += point.vx * step;
      point.y += point.vy * step;
      const part = point.age / point.life;
      data.set([point.x, point.y, point.size, Math.min(1, part * 8) * (1 - part), point.heat * (1 - part)], i * 5);
    });
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (!this.points.length) return;
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, this.points.length * 5));
    gl.drawArrays(gl.POINTS, 0, this.points.length);
  }
  remove() {
    this.resizer?.disconnect();
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    this.canvas.remove();
  }
}

export function start(canShow, lists) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('strong.css', import.meta.url);
  document.head.append(link);

  const embers = new Sparks(hero, 'embers', 260);
  const sparks = new Sparks(document.body, 'sparks', 320);
  const ends = new AbortController();
  const listen = (target, type, act) => target.addEventListener(type, act, { passive: true, signal: ends.signal });
  let on = false;
  let request = 0;
  let last = 0;
  let heroSeen = false;
  let pointer = null;
  let times = [];

  const quit = () => {
    on = false;
    ends.abort();
    watcher.disconnect();
    cancelAnimationFrame(request);
    root.classList.remove('is-strong');
    embers.remove();
    sparks.remove();
  };
  // too slow with the effects: this tab goes on without them
  const tooSlow = (time) => {
    times.push(time);
    if (times.length < 120) return false;
    const middle = times.sort((a, b) => a - b)[60];
    times = [];
    if (middle <= 25) return false;
    try { sessionStorage.setItem('portfolio-strong', 'off'); } catch { /* measured again on the next page */ }
    quit();
    return true;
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
  const draw = (now) => {
    request = 0;
    if (!on) return;
    if (last && tooSlow(now - last)) return;
    const step = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    if (heroSeen) { feedEmbers(step); embers.draw(step); }
    sparks.draw(step);
    if (heroSeen || sparks.points.length) request = requestAnimationFrame(draw);
    else last = 0;
  };
  const wake = () => { if (on && !request) { last = 0; request = requestAnimationFrame(draw); } };
  listen(document, 'visibilitychange', () => { last = 0; times = []; });

  let from = null;
  listen(window, 'pointermove', (event) => {
    if (!on || event.pointerType !== 'mouse') return;
    pointer = event;
    const { clientX: x, clientY: y } = event;
    const way = from ? Math.hypot(x - from.x, y - from.y) : 0;
    if (from && way < 9) return;
    for (let i = 0; i < Math.min(6, way / 12); i += 1) {
      const part = Math.random();
      sparks.add({
        x: from.x + (x - from.x) * part, y: from.y + (y - from.y) * part, vx: random(-16, 16), vy: random(-22, 14),
        size: random(4, 10), life: random(0.4, 1), heat: random(0.3, 1), pull: 40,
      });
    }
    from = { x, y };
    if (heroSeen) turnPanel(x, y);
    wake();
  });
  listen(window, 'pointerdown', (event) => {
    if (!on || event.pointerType !== 'mouse') return;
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
      if (!on || event.pointerType !== 'mouse') return;
      const box = tile.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
      const y = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
      tile.style.setProperty('--turn-y', (x * 2 - 1).toFixed(3));
      tile.style.setProperty('--turn-x', (y * 2 - 1).toFixed(3));
    });
    listen(tile, 'pointerleave', () => { for (const name of ['--turn-x', '--turn-y']) tile.style.removeProperty(name); });
  }

  const watcher = new IntersectionObserver(([entry]) => { heroSeen = entry.isIntersecting; wake(); });
  const update = () => {
    if (root.classList.contains('is-light')) { quit(); return; }
    on = canShow() && Boolean(embers.gl && sparks.gl);
    root.classList.toggle('is-strong', on);
    if (on) { wake(); return; }
    sparks.points = [];
  };
  for (const { canvas } of [embers, sparks]) listen(canvas, 'webglcontextlost', () => { if (on) quit(); });
  listen(document, 'motionchange', update);
  for (const list of lists) listen(list, 'change', update);
  update();
  watcher.observe(hero);
}
