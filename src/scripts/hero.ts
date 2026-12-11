// Hero background: a drafting grid crossed by moving ledger lines, lit by a violet field that follows the cursor.
// Plain WebGL, one full-screen triangle, no libraries. Pauses when off screen; renders one still frame for reduced motion.
const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `
precision mediump float;
uniform vec2 uRes; uniform vec2 uMouse; uniform float uTime; uniform float uDpr;
float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float line(float d, float w){ return smoothstep(w, 0.0, abs(d)); }
void main(){
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / uRes;
  vec2 m = uMouse / uRes;
  float aspect = uRes.x / uRes.y;
  vec2 q = vec2(uv.x * aspect, uv.y);
  vec2 mq = vec2(m.x * aspect, m.y);

  // bend the grid gently towards the cursor
  vec2 d = q - mq;
  float r = length(d);
  q -= d * 0.09 * exp(-r * r * 7.0);

  float cell = 0.085;
  vec2 g = q / cell;
  vec2 f = fract(g) - 0.5;
  float px = uDpr / uRes.y / cell;
  float minor = max(line(f.x, px * 1.1), line(f.y, px * 1.1));
  vec2 g5 = q / (cell * 5.0);
  vec2 f5 = fract(g5) - 0.5;
  float major = max(line(f5.x, px * 0.35), line(f5.y, px * 0.35));

  // ledger lines: horizontal rules that slide and pulse like entries being posted
  float rows = 34.0;
  float rowId = floor(uv.y * rows);
  float rowF = fract(uv.y * rows) - 0.5;
  float speed = 0.02 + hash(vec2(rowId, 1.0)) * 0.05;
  float seg = fract(uv.x * 1.3 - uTime * speed + hash(vec2(rowId, 7.0)));
  float dash = smoothstep(0.0, 0.02, seg) * smoothstep(0.42, 0.38, seg);
  float ledger = line(rowF, 0.06) * dash * step(0.62, hash(vec2(rowId, 3.0)));

  // light
  float glow = exp(-r * r * 4.0);
  float ambient = 0.35 + 0.65 * smoothstep(0.0, 1.0, uv.y);
  vec3 violet = vec3(0.49, 0.36, 1.0);
  vec3 col = vec3(0.027, 0.024, 0.039);
  col += vec3(0.9, 0.88, 1.0) * minor * 0.05 * ambient;
  col += violet * major * 0.22 * ambient;
  col += violet * ledger * (0.18 + 0.6 * glow);
  col += violet * minor * glow * 0.55;
  col += violet * glow * 0.10;
  // vignette
  col *= 1.0 - 0.55 * pow(length(uv - 0.5) * 1.25, 2.0);
  gl_FragColor = vec4(col, 1.0);
}`;

export function startHero(canvas: HTMLCanvasElement, still: boolean): () => void {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) { canvas.style.display = 'none'; return () => {}; }
  const sh = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.style.display = 'none'; return () => {}; }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, 'uRes'), uMouse = gl.getUniformLocation(prog, 'uMouse');
  const uTime = gl.getUniformLocation(prog, 'uTime'), uDpr = gl.getUniformLocation(prog, 'uDpr');

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let w = 0, h = 0;
  const mouse = { x: 0, y: 0 }, target = { x: 0, y: 0 };
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    w = Math.max(1, Math.floor(r.width * dpr)); h = Math.max(1, Math.floor(r.height * dpr));
    canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h);
    if (!mouse.x) { mouse.x = target.x = w * 0.68; mouse.y = target.y = h * 0.62; }
  };
  resize();

  let raf = 0, visible = true, t0 = performance.now();
  const draw = (now: number) => {
    mouse.x += (target.x - mouse.x) * 0.06; mouse.y += (target.y - mouse.y) * 0.06;
    gl.uniform2f(uRes, w, h); gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.uniform1f(uTime, still ? 12.0 : (now - t0) / 1000); gl.uniform1f(uDpr, dpr);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = (now: number) => { draw(now); if (visible && !still) raf = requestAnimationFrame(loop); };

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    target.x = (e.clientX - r.left) * dpr; target.y = (r.height - (e.clientY - r.top)) * dpr;
  };
  // on touch screens, drift the light slowly instead of following a finger
  let drift = 0;
  const driftTimer = window.matchMedia('(hover: none)').matches && !still
    ? window.setInterval(() => { drift += 0.02; target.x = w * (0.5 + 0.3 * Math.sin(drift)); target.y = h * (0.6 + 0.15 * Math.cos(drift * 1.3)); }, 50)
    : 0;
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    cancelAnimationFrame(raf);
    if (visible && !still) raf = requestAnimationFrame(loop);
  });
  io.observe(canvas);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('resize', resize);
  raf = requestAnimationFrame(loop);
  if (still) requestAnimationFrame(draw);

  return () => {
    cancelAnimationFrame(raf); io.disconnect(); clearInterval(driftTimer);
    window.removeEventListener('pointermove', onMove); window.removeEventListener('resize', resize);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}
