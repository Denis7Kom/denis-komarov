// UC-DK-05: slow warm light behind the first screen (WebGL). Without WebGL the CSS gradient stays
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const wide = matchMedia('(min-width: 1000px)');
const hero = document.querySelector('.hero');
const FRAME = 1000 / 30;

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

function start() {
  const canvas = document.createElement('canvas');
  canvas.className = 'hero-light';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const size = gl.getUniformLocation(program, 'size');
  const time = gl.getUniformLocation(program, 'time');
  hero.prepend(canvas);

  let visible = false;
  let request = 0;
  let last = 0;
  const draw = (now) => {
    request = requestAnimationFrame(draw);
    if (now - last < FRAME) return;
    last = now;
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform1f(time, now / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  // a third of the size is enough for soft light and costs nine times less
  const resize = () => {
    canvas.width = Math.ceil(hero.clientWidth / 3);
    canvas.height = Math.ceil(hero.clientHeight / 3);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const update = () => {
    const on = wide.matches && !reduced.matches && !root.classList.contains('motion-off') && !root.classList.contains('is-light');
    canvas.classList.toggle('is-on', on);
    cancelAnimationFrame(request);
    if (on && visible) { resize(); request = requestAnimationFrame(draw); }
  };
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(hero);
  new ResizeObserver(update).observe(hero);
  canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(request); canvas.remove(); });
  wide.addEventListener('change', update);
  reduced.addEventListener('change', update);
  document.addEventListener('motionchange', update);
}
if (wide.matches && !reduced.matches && !root.classList.contains('is-light')) start();
