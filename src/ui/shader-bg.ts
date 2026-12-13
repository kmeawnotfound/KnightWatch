type Rgb = [number, number, number];

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG = `
precision mediump float;
varying vec2 v_uv;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform float u_time;
uniform float u_energy;
uniform float u_light;
uniform vec3 u_bg;
uniform vec3 u_primary;
uniform vec3 u_secondary;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
  vec2 uv = (v_uv - 0.5) * aspect;
  vec2 mouse = (u_mouse - 0.5) * aspect;

  float t = u_time * (0.065 + u_energy * 0.045);

  // Subtle domain-warped field
  vec2 q = vec2(
    fbm(uv * 2.1 + vec2(t * 0.7, -t * 0.4)),
    fbm(uv * 2.1 + vec2(-t * 0.5, t * 0.6) + vec2(4.2, 1.7))
  );
  float field = fbm(uv * 2.6 + q * 1.45 + vec2(0.0, t * 0.25));

  // Mouse-reactive gravitational lens + specular glow
  float dist = length(uv - mouse);
  float mouseGlow = exp(-dist * 2.8);
  vec2 warpedUv = uv + (uv - mouse) * (-0.045 * exp(-dist * 3.5));

  // Subtle architectural chessboard harmonics & contour rings
  vec2 gridUv = warpedUv * 7.5 + q * 0.32;
  vec2 gridLine = abs(fract(gridUv - 0.5) - 0.5) / fwidth(gridUv);
  float lattice = 1.0 - min(min(gridLine.x, gridLine.y), 1.0);
  float checker = smoothstep(0.0, 0.08, sin(gridUv.x * 3.14159) * sin(gridUv.y * 3.14159));

  // Topographic iso-contours
  float contour = abs(fract(field * 6.5) - 0.5) / 0.5;
  float contourLine = 1.0 - smoothstep(0.0, 0.065, contour);

  vec3 col = u_bg;
  float strength = mix(0.085, 0.145, u_energy);
  float lightAtten = mix(1.0, 0.48, u_light);

  // Ambient flow glow
  col = mix(col, u_primary, smoothstep(0.32, 0.88, field) * strength * lightAtten);
  col = mix(col, u_secondary, smoothstep(0.45, 0.92, q.x) * (strength * 0.75) * lightAtten);

  // Checkerboard whisper + crisp lattice near pointer
  col += (u_primary - u_bg) * checker * (0.012 + mouseGlow * 0.028) * lightAtten;
  col += (u_primary - u_bg) * lattice * (0.018 + mouseGlow * 0.065) * lightAtten;

  // Contour lines + cursor aura
  col += (u_secondary - u_bg) * contourLine * (0.028 + mouseGlow * 0.055) * lightAtten;
  col += (u_primary - u_bg) * mouseGlow * 0.085 * lightAtten;

  // Vignette to preserve edge contrast
  float vig = smoothstep(1.35, 0.32, length(uv));
  col = mix(u_bg, col, vig);

  gl_FragColor = vec4(col, 1.0);
}
`;

interface ShaderTarget {
  bg: Rgb;
  primary: Rgb;
  secondary: Rgb;
  energy: number;
  light: number;
}

const current: ShaderTarget = {
  bg: [0.027, 0.035, 0.051],
  primary: [0.902, 0.722, 0.361],
  secondary: [0.176, 0.831, 0.749],
  energy: 0.25,
  light: 0,
};

const target: ShaderTarget = {
  bg: [...current.bg],
  primary: [...current.primary],
  secondary: [...current.secondary],
  energy: current.energy,
  light: current.light,
};

function hexToRgb01(hex: string): Rgb {
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0.5, 0.5, 0.5];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(out: Rgb, dst: Rgb, t: number): void {
  out[0] = lerp(out[0], dst[0], t);
  out[1] = lerp(out[1], dst[1], t);
  out[2] = lerp(out[2], dst[2], t);
}

export function setShaderTheme(bgHex: string, primaryHex: string, secondaryHex: string, isLight: boolean): void {
  target.bg = hexToRgb01(bgHex);
  target.primary = hexToRgb01(primaryHex);
  target.secondary = hexToRgb01(secondaryHex);
  target.light = isLight ? 1 : 0;
}

export function setShaderEnergy(level01: number): void {
  target.energy = Math.max(0.08, Math.min(1, level01));
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function initShaderBackground(): void {
  const canvas = document.getElementById("shader-canvas") as HTMLCanvasElement | null;
  if (!canvas) return;

  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    powerPreference: "low-power",
  });
  if (!gl) return;
  gl.getExtension("OES_standard_derivatives");

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;

  const program = gl.createProgram();
  if (!program) return;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

  gl.useProgram(program);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const posLoc = gl.getAttribLocation(program, "a_pos");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const uRes = gl.getUniformLocation(program, "u_res");
  const uMouse = gl.getUniformLocation(program, "u_mouse");
  const uTime = gl.getUniformLocation(program, "u_time");
  const uEnergy = gl.getUniformLocation(program, "u_energy");
  const uLight = gl.getUniformLocation(program, "u_light");
  const uBg = gl.getUniformLocation(program, "u_bg");
  const uPrimary = gl.getUniformLocation(program, "u_primary");
  const uSecondary = gl.getUniformLocation(program, "u_secondary");

  let mouseX = 0.5;
  let mouseY = 0.5;
  let targetMouseX = 0.5;
  let targetMouseY = 0.5;

  window.addEventListener(
    "pointermove",
    (e) => {
      targetMouseX = e.clientX / Math.max(window.innerWidth, 1);
      targetMouseY = 1 - e.clientY / Math.max(window.innerHeight, 1);
    },
    { passive: true },
  );

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.floor(window.innerWidth * dpr));
    const h = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  };
  resize();
  window.addEventListener("resize", resize, { passive: true });

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const start = performance.now();

  const frame = (now: number) => {
    if (!document.hidden) {
      mouseX = lerp(mouseX, targetMouseX, 0.06);
      mouseY = lerp(mouseY, targetMouseY, 0.06);
      lerpRgb(current.bg, target.bg, 0.08);
      lerpRgb(current.primary, target.primary, 0.08);
      lerpRgb(current.secondary, target.secondary, 0.08);
      current.energy = lerp(current.energy, target.energy, 0.06);
      current.light = lerp(current.light, target.light, 0.08);

      const elapsed = reducedMotion ? 1.5 : (now - start) / 1000;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, mouseX, mouseY);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uEnergy, current.energy);
      gl.uniform1f(uLight, current.light);
      gl.uniform3fv(uBg, current.bg);
      gl.uniform3fv(uPrimary, current.primary);
      gl.uniform3fv(uSecondary, current.secondary);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    window.requestAnimationFrame(frame);
  };

  window.requestAnimationFrame(frame);
}
