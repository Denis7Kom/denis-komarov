// UC-DK-05: bounded warm light behind the first screen. The existing CSS gradient is always present.
const root = document.documentElement;
const hero = document.querySelector('.hero');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 1000px)');
const mouse = matchMedia('(hover: hover) and (pointer: fine)');
const plain = matchMedia('(forced-colors: active), (prefers-contrast: more), (prefers-reduced-transparency: reduce)');
const tiers = [{ pixels: 72000, frame: 1000 / 20 }, { pixels: 24000, frame: 1000 / 12 }];
const SAMPLE = 12;
const STALL = 500;

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAGMENT = `precision mediump float;uniform vec2 size;uniform float time;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float cloud(vec2 p){return .5*noise(p)+.3*noise(p*2.1+7.)+.2*noise(p*4.3+3.);}
void main(){vec2 uv=gl_FragCoord.xy/size;vec2 p=uv*vec2(size.x/size.y,1.)*1.7;
float n=cloud(p+vec2(time*.05,cloud(p-time*.04)*1.6));
float spot=smoothstep(.95,.05,distance(uv,vec2(.78,.55)));
float edge=smoothstep(0.,.25,uv.y)*smoothstep(1.,.8,uv.y);
float a=smoothstep(.42,.85,n)*spot*edge*.5;
gl_FragColor=vec4(mix(vec3(1.,.36,.02),vec3(1.,.72,.32),n)*a,a);}`;


let layer = null;
let visible = false;
let away = false;
let failed = false;
let tier = 0;
let request = 0;
let watchdog = 0;
let lastDraw = -Infinity;
let lastFrame = 0;
let lastActive = 0;
let samples = [];

const eligible = () => wide.matches && mouse.matches && !plain.matches && !reduced.matches
  && !root.classList.contains('motion-off') && !root.classList.contains('is-light');
const active = () => visible && !document.hidden && !away && eligible() && !failed;

function stop() {
  cancelAnimationFrame(request);
  clearInterval(watchdog);
  request = watchdog = 0;
  lastDraw = -Infinity;
  lastFrame = 0;
  samples = [];
  layer?.canvas.classList.remove('is-on');
}

function dispose() {
  stop();
  if (!layer) return;
  const { canvas, gl, program, buffer } = layer;
  layer = null;
  canvas.remove();
  if (!gl.isContextLost()) {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

function fallback() {
  failed = true;
  dispose();
}

function create() {
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-light';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  if (!gl) return false;
  const program = gl.createProgram();
  const shaders = [];
  let buffer;
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      if (!shader) throw Error('shader');
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error('shader');
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('program');
    gl.useProgram(program);
    buffer = gl.createBuffer();
    if (!buffer) throw Error('buffer');
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'p');
    if (at < 0) throw Error('position');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    layer = { canvas, gl, program, buffer, size: gl.getUniformLocation(program, 'size'), time: gl.getUniformLocation(program, 'time') };
    canvas.addEventListener('webglcontextlost', () => { if (layer?.canvas === canvas) fallback(); }, { once: true });
    hero.prepend(canvas);
    return true;
  } catch {
    if (buffer) gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return false;
  } finally {
    for (const shader of shaders) gl.deleteShader(shader);
  }
}

function resize() {
  if (!layer) return;
  const { canvas, gl } = layer;
  const width = Math.max(1, hero.clientWidth);
  const height = Math.max(1, hero.clientHeight);
  // No DPR multiplier: the soft atmospheric texture does not need sharp pixels.
  const scale = Math.min(1 / 3, Math.sqrt(tiers[tier].pixels / (width * height)));
  const w = Math.max(1, Math.floor(width * scale));
  const h = Math.max(1, Math.floor(height * scale));
  if (canvas.width === w && canvas.height === h) return;
  canvas.width = w;
  canvas.height = h;
  gl.viewport(0, 0, w, h);
}

function downgrade() {
  if (tier + 1 >= tiers.length) { fallback(); return; }
  tier += 1;
  lastFrame = 0;
  lastDraw = -Infinity;
  lastActive = performance.now();
  samples = [];
  resize();
}

function draw(now) {
  request = 0;
  if (!eligible()) { dispose(); return; }
  if (!active() || !layer) { stop(); return; }
  lastActive = performance.now();
  if (lastFrame && now > lastFrame) {
    const gap = now - lastFrame;
    samples.push(gap);
    // Do not wait for a slow median: a single severe stall or repeated tails are enough.
    if (gap > 125 || (samples.length >= SAMPLE && samples.filter((ms) => ms > 34).length >= 3)) downgrade();
    else if (samples.length >= SAMPLE) samples.shift();
  }
  if (!layer) return;
  lastFrame = now;
  if (now - lastDraw >= tiers[tier].frame) {
    lastDraw = now;
    const { canvas, gl, size, time } = layer;
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform1f(time, now / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.classList.add('is-on');
  }
  request = requestAnimationFrame(draw);
}

function update() {
  if (!eligible()) { dispose(); return; }
  if (!active()) { stop(); return; }
  if (!layer) {
    try { if (!create()) { fallback(); return; } }
    catch { fallback(); return; }
  }
  resize();
  if (request) return;
  lastActive = performance.now();
  request = requestAnimationFrame(draw);
  watchdog = setInterval(() => {
    if (!eligible()) { dispose(); return; }
    if (!active()) { stop(); return; }
    if (performance.now() - lastActive > STALL) downgrade();
  }, STALL);
}

if (hero) {
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(hero);
  new ResizeObserver(() => { if (active()) resize(); }).observe(hero);
  for (const list of [wide, mouse, reduced, plain]) list.addEventListener('change', update);
  document.addEventListener('motionchange', update);
  document.addEventListener('visibilitychange', update);
  window.addEventListener('pagehide', () => { away = true; stop(); });
  window.addEventListener('pageshow', () => { away = false; update(); });
}
