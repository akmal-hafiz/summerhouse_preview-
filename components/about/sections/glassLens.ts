/*
 * A small piece of glass that bends whatever is painted beneath it.
 * Adapted from FluidGlass by React Bits, (c) 2026 David Haz, MIT + Commons Clause: https://reactbits.dev
 * Changed: the glass is a small canvas that travels, and it bends a picture of our own section.
 */
export type GlassFrame = {
  /** Centre of the glass, in px from the top left of the painted section. */
  x: number; y: number;
  radius: number; scale: number; presence: number;
  stretch: number; dirX: number; dirY: number; tiltX: number; tiltY: number;
};

const VERTEX = `#version 300 es
const vec2 c[3] = vec2[3](vec2(-1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() { gl_Position = vec4(c[gl_VertexID], 0.0, 1.0); }`;

/* Everything is measured in radii of the glass, which sits at the origin above the page. */
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uHalf;      // half the canvas, in radii
uniform float uPixel;    // one canvas pixel, in radii
uniform mat3 uInverse;
uniform float uMin;
uniform float uPresence;
uniform float uRadius;   // px
uniform int uFine;       // looks per pixel, each way: a small glass needs more than one
uniform vec2 uCenter;    // px, from the top left of the picture
uniform vec2 uSize;      // px
uniform sampler2D uPage;
out vec4 fragColor;
const float LIFT = 0.42;
const float IOR = 1.5;
const vec2 SUN = vec2(-0.42, 0.55);

// Nearly flat in the middle and round at the shoulder: words stay readable, the rim does the bending.
float shape(vec3 p) {
  vec2 e = vec2(length(p.xy) - 0.74, abs(p.z) - 0.05);
  float slab = length(max(e, 0.0)) + min(max(e.x, e.y), 0.0) - 0.24;
  float dome = length(vec3(p.xy, abs(p.z) + 2.30)) - 2.59;
  float h = clamp(0.5 + 0.5 * (dome - slab) / 0.16, 0.0, 1.0);
  return mix(slab, dome, h) + 0.16 * h * (1.0 - h);
}
float map(vec3 p) { return shape(uInverse * p) * uMin; }
vec3 normalAt(vec3 p) {
  vec2 k = vec2(1.0, -1.0) * 0.004;
  return normalize(k.xyy * map(p + k.xyy) + k.yyx * map(p + k.yyx) + k.yxy * map(p + k.yxy) + k.xxx * map(p + k.xxx));
}
vec3 page(vec2 at, vec2 gx, vec2 gy) {
  vec2 s = vec2(uRadius, -uRadius) / uSize;
  return textureGrad(uPage, uCenter / uSize + at * s, gx * s, gy * s).rgb;
}
// A studio: a bright window up and to the left, a thin light on the right, a grey floor.
vec3 studio(vec3 d) {
  vec3 room = mix(vec3(0.34, 0.35, 0.36), vec3(0.97), smoothstep(-0.55, 0.75, d.y * 0.8 - d.x * 0.35));
  float key = smoothstep(0.34, 0.16, length((d.xy - vec2(-0.50, 0.60)) * vec2(1.0, 1.5)));
  float strip = smoothstep(0.10, 0.03, abs(d.x - 0.80)) * smoothstep(0.6, 0.1, abs(d.y + 0.15));
  return room + vec3(3.2) * key + vec3(1.4) * strip;
}
// Glass throws a dark ring with light gathered inside it.
float shade(vec2 at) {
  float d = length(at + SUN * LIFT * 0.62);
  float ring = smoothstep(1.42, 0.84, d);
  return ring * mix(0.03, 0.15, smoothstep(0.3, 0.98, d));
}

vec4 look(vec2 w) {
  float soft = shade(w) * uPresence;
  vec4 outside = vec4(vec3(0.10, 0.11, 0.11) * soft, soft);

  vec3 rd = vec3(0.0, 0.0, -1.0);
  vec3 p = vec3(w, 1.3);
  bool hit = false, close = dot(w, w) < 2.3;
  for (int i = 0; i < 96 && close; i++) {
    float d = map(p);
    if (d < 0.3 * uPixel) { hit = true; break; }
    p.z -= d * 0.92;
    if (p.z < -1.3) break;
  }
  vec3 n = hit ? normalAt(p) : vec3(0.0, 0.0, 1.0);
  vec3 inside = refract(rd, n, 1.0 / IOR);
  vec3 q = p + inside * 0.004;
  if (hit) for (int i = 0; i < 48; i++) {
    float d = map(q);
    if (d > -0.0008) break;
    q += inside * max(-d * 0.92, 0.0012);
  }
  vec3 n2 = hit ? normalAt(q) : vec3(0.0, 0.0, -1.0);
  vec3 land[3];
  for (int c = 0; c < 3; c++) {
    vec3 o = refract(inside, -n2, IOR + (float(c) - 1.0) * 0.012);
    if (dot(o, o) == 0.0) o = reflect(inside, -n2);
    if (o.z > -0.22) o = normalize(vec3(o.xy, -0.22));
    land[c] = vec3(q.xy + o.xy * ((q.z + LIFT) / -o.z), 1.0);
  }
  vec2 gx = dFdx(land[1].xy), gy = dFdy(land[1].xy);
  float worst = max(length(gx), length(gy));
  if (worst > 0.25) { gx *= 0.25 / worst; gy *= 0.25 / worst; }
  // Where a pixel would gather a whole stretch of page, show its average instead of stray scraps.
  float smear = smoothstep(0.06, 0.2, worst);
  if (!hit) return outside;

  float facing = clamp(n.z, 0.0, 1.0);
  // A small glass has too few pixels in its rim to show the page there without scattering it into dots.
  if (uFine > 1) smear = max(smear, smoothstep(0.86, 0.66, facing));
  vec3 seen = vec3(
    page(land[0].xy, gx, gy).r,
    page(land[1].xy, gx, gy).g,
    page(land[2].xy, gx, gy).b);
  seen = mix(seen, page(vec2(0.0), vec2(60.0 / uRadius, 0.0), vec2(0.0, 60.0 / uRadius)), smear);
  seen *= 1.0 - shade(land[1].xy) * 0.35;

  vec3 bounce = reflect(rd, n);
  float fresnel = 0.04 + 0.96 * pow(1.0 - facing, 4.0);
  vec3 color = mix(seen, studio(bounce), clamp(fresnel, 0.0, 1.0));
  // Light from the window, seen on the far inner wall as well.
  float around = dot(normalize(n.xy + 1e-5), normalize(SUN));
  float wall = smoothstep(0.93, 0.55, facing);
  color += wall * (0.34 * pow(max(around, 0.0), 3.0) + 0.2 * pow(max(-around, 0.0), 5.0));
  color -= wall * 0.16 * (1.0 - abs(around));
  // A thin dark line holds the edge on a pale page.
  color -= 0.30 * smoothstep(0.58, 0.32, facing) * (1.0 - 0.55 * max(around, 0.0));
  color = clamp(color, 0.0, 1.0);

  float cover = smoothstep(0.06, max(0.2, sqrt(14.0 * uPixel)), facing);
  return mix(outside, vec4(color, 1.0), uPresence * cover);
}
void main() {
  vec4 sum = vec4(0.0);
  for (int i = 0; i < uFine * uFine; i++) {
    vec2 within = (vec2(i % uFine, i / uFine) + 0.5) / float(uFine);
    sum += look((floor(gl_FragCoord.xy) + within) * uPixel - uHalf);
  }
  fragColor = sum / float(uFine * uFine);
}`;

export function createGlass(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  const vao = gl.createVertexArray();
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const at: Record<string, WebGLUniformLocation | null> = {};
  let state: "waiting" | "ready" | "failed" = "waiting";
  let size = [1, 1];

  return {
    ready() {
      if (state !== "waiting") return state === "ready";
      if (gl.isContextLost()) return false;
      if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return false;
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { state = "failed"; return false; }
      for (const name of ["uHalf", "uPixel", "uInverse", "uMin", "uPresence", "uRadius", "uFine", "uCenter", "uSize", "uPage"]) at[name] = gl.getUniformLocation(program, name);
      state = "ready";
      return true;
    },
    failed: () => state === "failed" || gl.isContextLost(),
    setPage(picture: HTMLCanvasElement, width: number, height: number) {
      size = [width, height];
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    patch(piece: HTMLCanvasElement, x: number, y: number) {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, piece);
    },
    settle() { gl.generateMipmap(gl.TEXTURE_2D); },
    draw(f: GlassFrame, css = canvas.clientWidth, fine = 1) {
      const unit = f.radius * Math.max(f.scale, 0.01);
      const long = Math.max(f.stretch, 0.3), wide = 1 / Math.sqrt(long);
      // Undo the stretch along the direction of travel, then the tilt.
      const ux = f.dirX, uy = -f.dirY, k = 1 / long - 1 / wide;
      const cx = Math.cos(f.tiltX), sx = Math.sin(f.tiltX), cy = Math.cos(f.tiltY), sy = Math.sin(f.tiltY);
      const S = [[1 / wide + k * ux * ux, k * ux * uy, 0], [k * ux * uy, 1 / wide + k * uy * uy, 0], [0, 0, 1]];
      const R = [[cy, sx * sy, -cx * sy], [0, cx, sx], [sy, -sx * cy, cx * cy]];
      const inverse = new Float32Array(9);
      for (let col = 0; col < 3; col++) for (let row = 0; row < 3; row++) inverse[col * 3 + row] = R[row][0] * S[0][col] + R[row][1] * S[1][col] + R[row][2] * S[2][col];
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform2f(at.uHalf, css / 2 / unit, css / 2 / unit);
      gl.uniform1f(at.uPixel, css / canvas.width / unit);
      gl.uniformMatrix3fv(at.uInverse, false, inverse);
      gl.uniform1f(at.uMin, Math.min(long, wide));
      gl.uniform1f(at.uPresence, f.presence);
      gl.uniform1f(at.uRadius, unit);
      gl.uniform1i(at.uFine, fine);
      gl.uniform2f(at.uCenter, f.x, f.y);
      gl.uniform2f(at.uSize, size[0], size[1]);
      gl.uniform1i(at.uPage, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}

/** A photograph from another site would lock the picture, and the glass with it. */
export const sameOrigin = (src: string, origin: string) => new URL(src, origin).origin === origin;

/** One "+" in its circle, as it looks right now. */
function drawMark(ctx: CanvasRenderingContext2D, el: HTMLElement, x: number, y: number) {
  const s = getComputedStyle(el);
  ctx.beginPath();
  ctx.arc(x, y, el.offsetWidth / 2 - 0.5, 0, Math.PI * 2);
  ctx.fillStyle = s.backgroundColor;
  ctx.fill();
  ctx.strokeStyle = s.borderLeftColor;
  ctx.stroke();
  ctx.strokeStyle = s.color;
  ctx.beginPath();
  ctx.moveTo(x - 4.1, y); ctx.lineTo(x + 4.1, y); ctx.moveTo(x, y - 4.1); ctx.lineTo(x, y + 4.1);
  ctx.stroke();
}

/** Repaints only the marks, into the picture the glass already holds. */
export function paintMarks(section: HTMLElement, ratio: number, patch: (piece: HTMLCanvasElement, x: number, y: number) => void) {
  const box = section.getBoundingClientRect();
  section.querySelectorAll<HTMLElement>("[data-mark]").forEach((el) => {
    const r = el.getBoundingClientRect(), left = Math.floor((r.left - box.left - 1) * ratio), top = Math.floor((r.top - box.top - 1) * ratio);
    const piece = document.createElement("canvas");
    piece.width = piece.height = Math.ceil((r.width + 2) * ratio) + 1;
    // Kept in ordinary memory: a trip through the graphics card and back would cost more than the drawing.
    const ctx = piece.getContext("2d", { willReadFrequently: true })!;
    ctx.fillStyle = getComputedStyle(section).backgroundColor;
    ctx.fillRect(0, 0, piece.width, piece.height);
    ctx.scale(ratio, ratio);
    drawMark(ctx, el, r.left - box.left + r.width / 2 - left / ratio, r.top - box.top + r.height / 2 - top / ratio);
    patch(piece, left, top);
  });
}

/** Paints the section's own words, rules, marks and photograph, exactly where the browser put them. */
export function paintSection(section: HTMLElement, ratio: number) {
  const box = section.getBoundingClientRect();
  const picture = document.createElement("canvas");
  picture.width = Math.round(box.width * ratio);
  picture.height = Math.round(box.height * ratio);
  const ctx = picture.getContext("2d", { willReadFrequently: true })!;
  ctx.scale(ratio, ratio);
  ctx.fillStyle = getComputedStyle(section).backgroundColor;
  ctx.fillRect(0, 0, box.width, box.height);

  section.querySelectorAll<HTMLImageElement>("[data-glass-photo] > [data-glass-layer] img").forEach((img) => {
    if (!img.complete || !img.naturalWidth || !sameOrigin(img.currentSrc, location.origin)) return;
    const holder = img.closest<HTMLElement>("[data-glass-photo]")!, fw = holder.offsetWidth, fh = holder.offsetHeight, f = holder.getBoundingClientRect(), [px, py] = getComputedStyle(img).objectPosition.split(" ").map(parseFloat);
    const fit = Math.max(fw / img.naturalWidth, fh / img.naturalHeight), w = img.naturalWidth * fit, h = img.naturalHeight * fit;
    const turn = new DOMMatrix(getComputedStyle(holder).transform), open = getComputedStyle(img.closest("[data-glass-layer]")!).clipPath.match(/circle\(([\d.]+)px at ([\d.]+)px ([\d.]+)px/)?.map(Number);
    ctx.save();
    ctx.translate(f.left - box.left + f.width / 2, f.top - box.top + f.height / 2);
    ctx.rotate(Math.atan2(turn.b, turn.a));
    ctx.translate(-fw / 2, -fh / 2);
    ctx.beginPath();
    ctx.roundRect(0, 0, fw, fh, 4);
    ctx.clip();
    if (open) { ctx.beginPath(); ctx.arc(open[2], open[3], open[1], 0, Math.PI * 2); ctx.clip(); }
    ctx.drawImage(img, (fw - w) * px / 100, (fh - h) * py / 100, w, h);
    ctx.restore();
  });
  section.querySelectorAll<HTMLElement>("[data-glass-rule]").forEach((el) => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    ctx.fillStyle = s.borderLeftColor;
    ctx.fillRect(r.left - box.left, r.top - box.top, parseFloat(s.borderLeftWidth), r.height);
  });
  section.querySelectorAll<HTMLElement>("[data-mark]").forEach((el) => {
    const r = el.getBoundingClientRect();
    drawMark(ctx, el, r.left - box.left + r.width / 2, r.top - box.top + r.height / 2);
  });

  const words = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (words.nextNode()) {
    const node = words.currentNode as Text, parent = node.parentElement!;
    const s = getComputedStyle(parent);
    ctx.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    ctx.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing;
    ctx.fillStyle = s.color;
    const ascent = ctx.measureText("H").fontBoundingBoxAscent;
    for (const word of node.data.matchAll(/\S+/g)) {
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const r = range.getBoundingClientRect();
      ctx.fillText(word[0], r.left - box.left, r.top - box.top + ascent);
    }
  }
  return { picture, width: box.width, height: box.height };
}
