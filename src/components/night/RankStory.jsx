import { Component } from "react";
import { TOO_SLOW, giveUp, openGl, smooth } from "./gl";
import { css } from "./css";
import { PageHero } from "./PageHero";

// Each strand of the heading is one example model. Down the page is its record, round by round: the strands
// wander while the record is short, hold steady as it grows, and gather into the one line the board hangs from.
const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2831853 * r());
const PTS = 1536,
  CELL = 64,
  ROUNDS = 100,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  CALM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const HELD = Array.from({ length: 500 }, (_, k) => {
    const x = Math.sin(k * 91.7) * 4375.85;
    return x - Math.floor(x) >= 0.9 ? k / 499 : -1;
  }).filter((s) => s >= 0),
  K = HELD.length; // the strands that hold in the heading
// simulated records: a true score per model plus 20-session overlapping noise, ranked at every round on the whole record so far
const data = (() => {
  const r = rng(21),
    runs = HELD.map(() => {
      const mu = 0.022 + 0.022 * gauss(r),
        e = Array.from({ length: ROUNDS + 20 }, () => gauss(r)),
        m = [];
      let sum = 0;
      for (let n = 0; n < ROUNDS; n++) {
        sum += mu + (0.0447 * e.slice(n, n + 20).reduce((x, y) => x + y, 0)) / Math.sqrt(20);
        m.push(sum / (n + 1));
      }
      return m;
    });
  const at = Array.from({ length: ROUNDS }, (_, n) => {
      const o = runs.map((_, k) => k).sort((a, b) => runs[b][n] - runs[a][n]),
        p = [];
      o.forEach((k, i) => {
        p[k] = i;
      });
      return p;
    }),
    se = 0.0447 / Math.sqrt(ROUNDS / 20);
  const soft = runs.map((m) =>
    m.map((_, n) => {
      let a = 0,
        b = 0;
      for (let j = -12; j <= 12; j++)
        if (m[n + j] !== undefined) {
          const w = Math.exp((-j * j) / 50);
          a += w * m[n + j];
          b += w;
        }
      return a / b;
    }),
  );
  return { at, soft, rank: at[ROUNDS - 1], t: runs.map((m) => m[ROUNDS - 1] / se) };
})();
// a model's running mean score at round n (from 0), as a place across the chart from -.5 to .5
const place = (k, n) => {
  const m = data.soft[k],
    i = Math.min(ROUNDS - 2, Math.floor(n));
  return 0.5 * Math.tanh((mix(m[i], m[i + 1], n - i) - 0.024) / 0.072);
};
const HASH = `uvec3 pcg(uvec3 v){ v = v*1664525u+1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v>>16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v; }
vec3 rnd(uint a, uint b, uint c){ return vec3(pcg(uvec3(a,b,c)))/4294967295.; }`;
const HELIX = `uniform mat4 vp; uniform float hv, Th, turn;
vec3 helix(float s, float v){ float th = v*4.6+.5+Th*.045+turn, w = (s-.5)*8.8; return vec3(cos(th)*w+.7*sin(v*5.+Th*.1), v*17., sin(th)*w); }`;
const VT = `#version 300 es
precision highp float; precision highp int; layout(location=0) in ivec2 a; out vec3 col; out float soft; uniform sampler2D path; uniform vec2 res; uniform float top, q, gain, gainH, sel, F, T, focus, nar, lens[${K}], held[${K}]; uniform vec3 J, rows; ${HASH}
${HELIX}
vec4 ribbon(float s, float y){ float ny = 1.-2.*y/hv, v = -ny*.35; vec4 Y = vec4(vp[0][1],vp[1][1],vp[2][1],vp[3][1]), W = vec4(vp[0][3],vp[1][3],vp[2][3],vp[3][3]); vec3 p;
  for (int i=0;i<6;i++){ p = helix(s, v); vec4 f = vec4(p.x,0.,p.z,1.); v = (ny*dot(W,f)-dot(Y,f))/(Y.y-ny*W.y)/17.; } return vp*vec4(helix(s,v),1.); }
void main(){
  int k = a.x; float len = lens[k]; vec3 h = rnd(uint(gl_VertexID), uint(a.y+4096), uint(k)), k3 = rnd(uint(gl_VertexID), uint(a.y+4096), uint(k+900)), k4 = rnd(uint(gl_VertexID), uint(a.y+4096), uint(k+1800));
  float t = (float(a.y)+h.x)*${CELL}. + T*18., f = clamp(t/len,0.,1.)*${PTS - 1}.; int i = int(f), j = min(i+1,${PTS - 1});
  vec4 P = mix(texelFetch(path, ivec2(i,k*2),0), texelFetch(path, ivec2(j,k*2),0), fract(f)), Q = mix(texelFetch(path, ivec2(i,k*2+1),0), texelFetch(path, ivec2(j,k*2+1),0), fract(f));
  float g = sqrt(-2.*log(max(h.z,1e-5))), an = 6.2831853*k3.y; vec2 xy = P.xy + vec2(cos(an),sin(an))*g*P.z*step(.45,k4.x) + vec2(cos(an),sin(an))*.7;
  float big = pow(k3.x,7.), mine = 1.-step(.5, abs(float(k)-sel)), on = step(-.5, sel), size = (1.2+1.8*big+mine*.8)*q; soft = 0.;
  vec3 gold = mix(vec3(1.,.55,.12), vec3(1.,.82,.45), k3.z), pale = vec3(.60,.86,.77); float beat = pow(.5+.5*sin(t*.013-T*1.1+float(k)*2.4), 12.);
  vec3 c = mix(pale*.75, gold, Q.x)*P.w*(1.+.5*beat)*mix(1., mix(.30, 5., mine), on);
  c *= mix(.30, 1., smoothstep(F+50., F-130., xy.y))*(1.+1.6*exp(-pow((xy.y-F)/40.,2.)));
  vec3 light = c*gain*(.6+.8*k4.z)*(1.+3.*big)*q*q; float y = P.y, from = J.x+J.z*fract(held[k]*37.), free = smoothstep(from, from+J.y, y);
  if (free < 1.) { vec4 e = ribbon(held[k], y); float d = max(e.w,.05), px = min(hv,res.x*1.1)*q, sh = clamp(px*.01215*(.75+.5*k3.x)/d + .5 + .014*abs(d-focus)/d*px, 1.2, px*.036), few = step(k4.y,.15);
    vec3 cloth = vec3(1.,.66,.20)*3.4*gainH*few*(.81+.19*sin(k3.x*40.+T*(1.+k3.y*2.)))*(1.+7.*step(.992,k3.z)*pow(.5+.5*sin(T*1.1+k3.x*60.),16.))*mix(1., mix(.25,1.,smoothstep(.06,.36,y/hv)), nar);
    vec2 en = vec2((e.x/e.w*.5+.5)*res.x, y) + (h.yz-.5)*.012*px/q; xy = mix(en, xy, free); size = mix(sh, size, free); light = mix(cloth, light, free); soft = smoothstep(3.,9.,size/q*1.6)*(1.-free); }
  gl_PointSize = size; col = light/(size*size); gl_Position = vec4(xy.x/res.x*2.-1., 1.-(xy.y-top)/res.y*2., 0., 1.); if (t > len || t < 0.) gl_Position = vec4(2.,2.,2.,1.);
}`;
// the models that do not hold, running out of the heading like sand
const VD = `#version 300 es
precision highp float; out vec3 col; out float soft; uniform vec2 res; uniform float top, q, gain, T, focus; ${HASH}
${HELIX}
void main(){ vec3 r = rnd(uint(gl_VertexID),1u,2u), r2 = rnd(uint(gl_VertexID),4u,8u); float pour = fract(T*.035+r2.x), px = min(hv,res.x*1.1)*q;
  vec4 g = vp*vec4(helix(r2.y, r2.z*2.-1.) + vec3((r.z-.5)*(1.+3.*pour), 4.-20.*pour*pour, (r.x-.5)*(1.+3.*pour)), 1.); float d = max(g.w,.05), size = clamp(px*.01215*(.75+.5*r.y)/d + .5 + .014*abs(d-focus)/d*px, 1.2, px*.036);
  float Y = (.5-.5*g.y/g.w)*hv; gl_PointSize = size; soft = smoothstep(3.,9.,size); col = vec3(.10,.42,.35)*.16*gain/(size*size)*smoothstep(hv*1.15, hv*.7, Y); gl_Position = vec4(g.x/g.w, 1.-(Y-top)/res.y*2., 0., 1.); if (g.w < .3) gl_Position = vec4(2.,2.,2.,1.); }`;
const FSP = `#version 300 es
precision highp float; in vec3 col; in float soft; out vec4 o; void main(){ vec2 p = gl_PointCoord*2.-1.; float d = dot(p,p); if (d > 1.) discard; o = vec4(col*mix(exp(-d*2.6)*1.6, smoothstep(1.,.78,d)*(.75+.5*d), soft), 1.); }`;
const QUAD = `#version 300 es
out vec2 v; void main(){ v = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(v*2.-1.,0.,1.); }`;
const DOWN = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D t; uniform vec2 s; out vec4 o;
void main(){ vec3 c = texture(t,v).rgb*4.; c += texture(t,v+s*vec2(-1.,-1.)).rgb+texture(t,v+s*vec2(1.,-1.)).rgb+texture(t,v+s*vec2(-1.,1.)).rgb+texture(t,v+s).rgb; o = vec4(min(c/8., vec3(40.)),1.); }`;
const UP = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D t; uniform vec2 s; out vec4 o;
void main(){ vec3 c = vec3(0.); c += (texture(t,v+s*vec2(-2.,0.)).rgb+texture(t,v+s*vec2(2.,0.)).rgb+texture(t,v+s*vec2(0.,2.)).rgb+texture(t,v+s*vec2(0.,-2.)).rgb); c += 2.*(texture(t,v+s*vec2(-1.,1.)).rgb+texture(t,v+s).rgb+texture(t,v+s*vec2(1.,-1.)).rgb+texture(t,v-s).rgb); o = vec4(c/12.,1.); }`;
const LAST = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D t, b; uniform float T; out vec4 o; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec3 c = texture(t,v).rgb + texture(b,v).rgb*.10; c = c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c = pow(clamp(c,0.,1.), vec3(1./2.2)); c = max(c-.02,0.); float a = clamp(max(c.r,max(c.g,c.b)),0.,1.); c += (h(gl_FragCoord.xy+fract(T)*61.)-.5)*.02*min(1.,a*6.); o = vec4(clamp(c,0.,1.), a); }`;
const sub = (a, b) => a.map((x, i) => x - b[i]),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ],
  unit = (a) => {
    const l = Math.hypot(...a);
    return a.map((x) => x / l);
  };
function viewProj(e, t, fov, asp, sx, sy) {
  const f = 1 / Math.tan(fov / 2),
    z = unit(sub(e, t)),
    x = unit(cross([0, 1, 0], z)),
    y = cross(z, x),
    n = 0.002,
    r = 160;
  const V = [
      x[0],
      y[0],
      z[0],
      0,
      x[1],
      y[1],
      z[1],
      0,
      x[2],
      y[2],
      z[2],
      0,
      -dot(x, e),
      -dot(y, e),
      -dot(z, e),
      1,
    ],
    P = [
      f / asp,
      0,
      0,
      0,
      0,
      f,
      0,
      0,
      -sx,
      -sy,
      (r + n) / (n - r),
      -1,
      0,
      0,
      (2 * r * n) / (n - r),
      0,
    ],
    o = [];
  for (let c = 0; c < 4; c++)
    for (let i = 0; i < 4; i++)
      o[c * 4 + i] =
        P[i] * V[c * 4] +
        P[4 + i] * V[c * 4 + 1] +
        P[8 + i] * V[c * 4 + 2] +
        P[12 + i] * V[c * 4 + 3];
  return o;
}
class Strands {
  constructor(cv) {
    this.cv = cv;
    this.level = 0;
    this.slow = 0;
    this.open();
  }
  // the browser can refuse or take back the graphics context, so ask again until there is one
  open() {
    const cv = this.cv;
    this.g = openGl(cv, {
      antialias: false,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    this.tried = performance.now();
    this.make();
    if (this.heard === cv) return;
    this.heard = cv;
    cv.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.dead = true;
      this.tried = performance.now();
    });
    cv.addEventListener("webglcontextrestored", () => this.make());
  }
  make() {
    const g = this.g;
    this.size = "";
    this.rt = [];
    this.dead = !g || g.isContextLost();
    if (!this.dead)
      try {
        this.setup();
      } catch (e) {
        if (!g.isContextLost()) console.error(e);
        this.dead = true;
      }
  }
  wake() {
    if (!this.shut && performance.now() - this.tried > 1500 && !this.g) this.open();
  }
  free() {
    this.shut = true;
    this.g?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  prog(v, f, tf) {
    const g = this.g,
      p = g.createProgram(),
      sh = (t, s) => {
        const o = g.createShader(t);
        g.shaderSource(o, s);
        g.compileShader(o);
        if (!g.getShaderParameter(o, g.COMPILE_STATUS)) console.error(g.getShaderInfoLog(o));
        g.attachShader(p, o);
      };
    sh(g.VERTEX_SHADER, v);
    sh(g.FRAGMENT_SHADER, f);
    if (tf) g.transformFeedbackVaryings(p, [tf], g.INTERLEAVED_ATTRIBS);
    g.linkProgram(p);
    const u = {};
    for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) {
      const n = g.getActiveUniform(p, i).name;
      u[n] = g.getUniformLocation(p, n);
    }
    return { p, u };
  }
  target(w, h, plain) {
    const g = this.g,
      t = g.createTexture(),
      f = g.createFramebuffer();
    g.bindTexture(g.TEXTURE_2D, t);
    if (this.half && !plain)
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.HALF_FLOAT, null);
    else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    for (const [k, v] of [
      [g.TEXTURE_MIN_FILTER, g.LINEAR],
      [g.TEXTURE_MAG_FILTER, g.LINEAR],
      [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE],
      [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE],
    ])
      g.texParameteri(g.TEXTURE_2D, k, v);
    g.bindFramebuffer(g.FRAMEBUFFER, f);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  }
  setup() {
    const g = this.g;
    this.half = !!(
      g.getExtension("EXT_color_buffer_float") || g.getExtension("EXT_color_buffer_half_float")
    );
    this.pt = this.prog(VT, FSP);
    this.pd = this.prog(VD, FSP);
    this.down = this.prog(QUAD, DOWN);
    this.up = this.prog(QUAD, UP);
    this.fin = this.prog(QUAD, LAST);
    this.no = g.createVertexArray();
    this.va = g.createVertexArray();
    g.bindVertexArray(this.va);
    this.ib = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, this.ib);
    g.enableVertexAttribArray(0);
    g.vertexAttribIPointer(0, 2, g.INT, 0, 0);
    g.vertexAttribDivisor(0, 1);
    g.bindVertexArray(this.no);
    this.path = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, this.path);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, PTS, K * 2, 0, g.RGBA, g.FLOAT, null);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
    this.sent = null;
  }
  // draws the part of the page from `top` down, w x h css pixels. F: how far down the page the light has come
  draw(top, w, h, T, S, F, sel, loose = 0.8, ptr = [0, 0]) {
    const g = this.g;
    if (this.dead) {
      this.wake();
      return false;
    }
    if (!w || !h) return false;
    const small = w < 800,
      q =
        Math.min(
          Math.max(devicePixelRatio || 1, 1.5),
          Math.sqrt((small ? 2.6e6 : 8.3e6) / (w * h)),
        ) * [1, 0.8, 0.62][this.level],
      X = Math.round(w * q),
      Yp = Math.round(h * q),
      cut = [1, 0.7, 0.5][this.level],
      hf = this.half ? 1 : 0.5;
    if (this.size !== X + "x" + Yp) {
      this.size = X + "x" + Yp;
      this.cv.width = X;
      this.cv.height = Yp;
      for (const o of this.rt) {
        g.deleteTexture(o.t);
        g.deleteFramebuffer(o.f);
      }
      this.rt = [this.target(X, Yp)];
      for (let i = 1; i < 6; i++)
        this.rt.push(this.target(Math.max(2, X >> i), Math.max(2, Yp >> i)));
    }
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, this.path);
    if (this.sent !== S.tex) {
      this.sent = S.tex;
      g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, PTS, K * 2, g.RGBA, g.FLOAT, S.tex);
    }
    g.bindFramebuffer(g.FRAMEBUFFER, this.rt[0].f);
    g.viewport(0, 0, X, Yp);
    g.clearColor(0, 0, 0, 1);
    g.clear(g.COLOR_BUFFER_BIT);
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE);
    const C = S.cam,
      sway = CALM() ? 0 : 1,
      e = [
        C.e[0] + (ptr[0] * 0.9 + Math.sin(T * 0.11) * 0.5) * sway,
        C.e[1] + (ptr[1] * 0.5 + Math.sin(T * 0.083) * 0.22) * sway,
        C.e[2],
      ],
      vp = viewProj(e, [0, -0.4, 0], C.v, w / S.hv, C.s[0], C.s[1]),
      base = hf * 0.3 * 1.177 * 1.25 * 5.5 * ((S.hv * 1.6) / 1100) ** 1.1 * (q / 1.6) ** 2;
    const use = (p) => {
      g.useProgram(p.p);
      const u = p.u;
      g.uniform2f(u.res, w, h);
      g.uniform1f(u.top, top);
      g.uniform1f(u.q, q);
      g.uniform1f(u.T, T);
      g.uniform1f(u.Th, T);
      g.uniform1f(u.turn, loose * -0.35 * sway);
      g.uniform1f(u.hv, S.hv);
      g.uniform1f(u.focus, C.f);
      g.uniformMatrix4fv(u.vp, false, vp);
      return u;
    };
    if (top < S.hv * 1.2) {
      const u = use(this.pd),
        M = Math.round((small ? 90000 : 230000) * cut);
      g.uniform1f(u.gain, (base * 230000) / M);
      g.bindVertexArray(this.no);
      g.drawArrays(g.POINTS, 0, M);
    }
    const at = [],
      slip = T * 18,
      lo = top - 60,
      hi = top + h + 60;
    for (let k = 0; k < K; k++) {
      const len = S.lens[k],
        o = k * 2 * PTS * 4;
      let last = -1e9;
      for (let i = 0; i < PTS; i += 4) {
        const x = S.tex[o + i * 4],
          y = S.tex[o + i * 4 + 1];
        if (y > lo && y < hi && ((x > -40 && x < w + 40) || y < S.Hh * 1.6)) {
          const c = Math.floor(((i / (PTS - 1)) * len - slip) / CELL);
          for (let z = Math.max(last + 1, c - 1); z <= c + 1; z++) {
            at.push(k, z);
            last = z;
          }
        }
      }
    }
    if (at.length) {
      const u = use(this.pt),
        rho = (small ? 2.2 : 3.4) * cut,
        n = at.length / 2;
      g.uniform1i(u.path, 0);
      g.uniform1fv(u["lens[0]"], S.lens);
      g.uniform1fv(u["held[0]"], HELD);
      g.uniform3f(u.J, ...S.J);
      g.uniform1f(u.nar, C.n);
      g.uniform1f(u.sel, sel);
      g.uniform1f(u.F, F);
      g.uniform1f(u.gain, ((hf * 1.5) / rho) * (small ? 1.2 : 1));
      g.uniform1f(u.gainH, ((base * 0.5) / (rho * 0.15)) * 0.95);
      g.bindVertexArray(this.va);
      g.bindBuffer(g.ARRAY_BUFFER, this.ib);
      g.bufferData(g.ARRAY_BUFFER, new Int32Array(at), g.DYNAMIC_DRAW);
      g.drawArraysInstanced(g.POINTS, 0, Math.round(rho * CELL), n);
      g.bindVertexArray(this.no);
    }
    const pass = (pr, s, d, x, y) => {
        g.useProgram(pr.p);
        g.bindFramebuffer(g.FRAMEBUFFER, d.f);
        g.viewport(0, 0, d.w, d.h);
        g.activeTexture(g.TEXTURE0);
        g.bindTexture(g.TEXTURE_2D, s.t);
        g.uniform1i(pr.u.t, 0);
        g.uniform2f(pr.u.s, x, y);
        g.drawArrays(g.TRIANGLES, 0, 3);
      },
      rt = this.rt;
    g.disable(g.BLEND);
    for (let i = 1; i < 6; i++) pass(this.down, rt[i - 1], rt[i], 1 / rt[i - 1].w, 1 / rt[i - 1].h);
    g.enable(g.BLEND);
    for (let i = 5; i > 1; i--) pass(this.up, rt[i], rt[i - 1], 0.5 / rt[i].w, 0.5 / rt[i].h);
    g.disable(g.BLEND);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.viewport(0, 0, X, Yp);
    g.useProgram(this.fin.p);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, rt[0].t);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(g.TEXTURE_2D, rt[1].t);
    g.uniform1i(this.fin.u.t, 0);
    g.uniform1i(this.fin.u.b, 1);
    g.uniform1f(this.fin.u.T, T);
    g.drawArrays(g.TRIANGLES, 0, 3);
    return !g.isContextLost();
  }
  pace(dt) {
    this.crawl = smooth(this.crawl, dt);
    if (this.crawl > TOO_SLOW) {
      if (this.level > 1) return giveUp(this);
      this.level = 2;
      this.crawl = 0;
      return;
    }
    if (dt > 0.1 || this.level > 1) return;
    this.slow = this.slow * 0.94 + dt * 0.06;
    this.w8 = (this.w8 || 0) + 1;
    if (this.w8 > 60 && this.slow > 0.026) {
      this.level++;
      this.w8 = 0;
      this.slow = 0;
    }
  }
}
export class RankStory extends Component {
  constructor(props) {
    super(props);
    this.state = { still: false };
    this.sel = -1;
    this.T = 20;
    this.ptr = [0, 0];
    this.goal = [0, 0];
    this.fns = {};
  }
  componentDidMount() {
    this.start();
    this.poke = () => this.wake();
    this.rs = () => {
      const still = false;
      if (still !== this.state.still) this.setState({ still });
      this.lay();
      this.shownW = 0;
      this.wake();
    };
    this.mv = (e) => {
      this.goal = [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
    };
    addEventListener("pointermove", this.mv, { passive: true });
    addEventListener("resize", this.rs);
    document.addEventListener("scroll", this.poke, { passive: true, capture: true });
    this.ro = new ResizeObserver(this.rs);
    this.ro.observe(this.s);
    this.io = new IntersectionObserver((e) => {
      this.on = e[e.length - 1].isIntersecting;
      this.wake();
    });
    this.io.observe(this.s);
    this.lay();
    document.fonts?.ready.then(() => this.lay());
  }
  componentDidUpdate() {
    if (this.mode !== this.state.still) {
      this.start();
      this.lay();
      this.wake();
    }
  }
  componentWillUnmount() {
    this.gone = 1;
    this.film.free();
    cancelAnimationFrame(this.raf);
    this.io.disconnect();
    this.ro.disconnect();
    removeEventListener("resize", this.rs);
    removeEventListener("pointermove", this.mv);
    document.removeEventListener("scroll", this.poke, { capture: true });
  }
  start() {
    this.mode = this.state.still;
    this.film?.free();
    this.shownW = 0;
    if (!this.state.still) this.bk.querySelectorAll("canvas[data-tile]").forEach((x) => x.remove());
    this.film = new Strands(this.state.still ? document.createElement("canvas") : this.cv);
  }
  wake() {
    if (this.on && !this.raf && !this.gone) this.raf = requestAnimationFrame(this.tick);
  }
  lay() {
    const s = this.s;
    if (!s || !this.tb) return;
    const W = (this.W = s.clientWidth);
    if (!W) return;
    const box = s.getBoundingClientRect(),
      z = W / box.width || 1,
      y = (e) => (e.getBoundingClientRect().top - box.top) * z,
      end = (e) => (e.getBoundingClientRect().bottom - box.top) * z,
      big = W > 900;
    const Hh = y(this.a),
      hv = big ? Hh : Hh * 0.66,
      nar = clamp((1.15 - W / hv) / 0.35),
      low = Hh < 520 && W > Hh,
      cm = (a, b) => mix(a, b, nar),
      cam = {
        n: nar,
        e: [cm(-8, -9.4), cm(1.5, 1.7), cm(13, 21)],
        v: cm(0.74, 0.95),
        f: cm(14.5, 22.5),
        s: low ? [0.45, 0] : [cm(0.36, 0), cm(0, -0.42)],
      };
    const ya = Hh,
      yb = y(this.b),
      yc = big ? yb + this.b.clientHeight : y(this.t1) - 90,
      rule = end(this.tb.tHead) - 1,
      y1 = big ? ya + 150 : end(this.t0) + 90;
    // the chart: [y, centre, width] as shares of the page width
    const B = big
      ? [
          [-90, 0.69, 0.37],
          [Hh * 0.85, 0.69, 0.38],
          [y1 + 60, 0.705, 0.5],
          [yc, 0.705, 0.5],
        ]
      : [
          [-90, 0.955, 0.05],
          [end(this.t0), 0.945, 0.05],
          [y1 + 40, 0.5, 0.9],
          [yc, 0.5, 0.9],
        ];
    const band = (Y) => {
      let r = [B[0][1], B[0][2]];
      for (let i = 0; i + 1 < B.length; i++)
        if (Y > B[i][0]) {
          const t = ss(B[i][0], B[i + 1][0], Y);
          r = [mix(B[i][1], B[i + 1][1], t), mix(B[i][2], B[i + 1][2], t)];
        }
      return r;
    };
    const round = (Y) =>
        Y < yb
          ? 19 * clamp((Y - y1) / (yb - y1)) ** 1.5
          : 19 + (ROUNDS - 20) * clamp((Y - yb) / (yc - yb)),
      spot = (k, Y) => {
        const [c, w] = band(Y);
        return (c + w * place(k, round(Y))) * W;
      };
    const edge = big ? W - Math.max(40, W / 2 - 640) : W - 22,
      rad = big ? 90 : 34,
      gap = big ? 0.15 : 0.1,
      turn = rule - rad,
      close = big ? Math.min(turn - 20, yc + 360) : y(this.t1) - 4;
    const tex = new Float32Array(PTS * K * 8),
      lens = new Float32Array(K);
    for (let k = 0; k < K; k++) {
      const i = data.rank[k],
        P = [],
        add = (X, Y, halo, lum, gold) => P.push([X, Y, halo, lum, gold]),
        sure = data.t[k] > 2 ? 1 : 0,
        R = rad - i * gap,
        cx = edge - rad; // x, y, noise, brightness, gold
      for (let Y = -90; Y < turn; Y += 8) {
        const on = ss(yb - 30, yb + 30, Y),
          shut = ss(yc, close, Y),
          wide = clamp(band(Y)[1] / 0.4, 0.1, 1),
          open = ss(y1 - 160, y1 + 60, Y);
        add(
          mix(spot(k, Y), cx + R, shut),
          Y,
          mix(0.75, 0.35, shut),
          mix(mix(mix(0.62, 0.42, open), sure ? 1.15 : 0.27, on) * wide, sure ? 0.16 : 0.06, shut),
          mix(0.45, sure, on),
        );
      }
      for (let j = 0; j <= 24; j++) {
        const a = ((j / 24) * Math.PI) / 2;
        add(cx + R * Math.cos(a), turn + R * Math.sin(a), 0.3, sure ? 0.16 : 0.06, sure);
      }
      for (let X = cx - 10; X > -80; X -= 10)
        add(
          X,
          rule + mix(R - rad, (R - rad) * 0.12, ss(cx, cx - W * 0.35, X)),
          0.25,
          sure ? 0.15 : 0.05,
          sure,
        );
      const L = [0];
      for (let j = 1; j < P.length; j++)
        L.push(L[j - 1] + Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]));
      const len = (lens[k] = L[L.length - 1]),
        o = k * 8 * PTS;
      let j = 0;
      for (let m = 0; m < PTS; m++) {
        const d = (m / (PTS - 1)) * len;
        while (j < L.length - 2 && L[j + 1] < d) j++;
        const f = (d - L[j]) / (L[j + 1] - L[j] || 1),
          a = P[j],
          b = P[j + 1],
          v = (q) => mix(a[q], b[q], f);
        tex.set([v(0), v(1), v(2), v(3)], o + m * 4);
        tex.set([v(4), 0, i, 0], o + PTS * 4 + m * 4);
      }
    }
    this.S = {
      tex,
      lens,
      hv,
      Hh,
      cam,
      J: big ? [Hh * 0.74, Hh * 0.5, Hh * 0.12] : [hv * 0.74, hv * 0.5, 40],
      y1,
      yc,
      spot,
      round,
      W,
    };
    if (!big) {
      this.l1.parentNode.style.display = "none";
    } else this.l1.parentNode.style.display = "";
  }
  over = (e) => {
    if (!this.S) return;
    const b = this.s.getBoundingClientRect(),
      k = this.s.clientWidth / b.width || 1;
    this.at = [(e.clientX - b.left) * k, (e.clientY - b.top) * k, e.clientX, e.clientY, k];
    this.find();
    this.wake();
  };
  out = () => {
    this.at = null;
    this.sel = -1;
    this.tp.style.visibility = "hidden";
    this.wake();
  };
  find() {
    const [x, y, cx, cy] = this.at,
      S = this.S;
    let best = -1,
      far = 13;
    if (y > S.y1 && y < S.yc && x > S.W * (S.W > 900 ? 0.4 : 0))
      for (let k = 0; k < K; k++) {
        const d = Math.abs(S.spot(k, y) - x);
        if (d < far) {
          far = d;
          best = k;
        }
      }
    this.sel = best;
    const t = this.tp;
    if (best < 0) {
      t.style.visibility = "hidden";
      return;
    }
    const n = Math.round(S.round(y)) + 1,
      key = best + "." + n;
    if (key !== this.key) {
      this.key = key;
      t.textContent = "";
      const b = document.createElement("b");
      b.textContent = "Simulated model " + (best + 1);
      t.append(
        b,
        "Round " + n + ": " + (n < 20 ? "not ranked yet" : "rank " + (data.at[n - 1][best] + 1)),
      );
    }
    const w = t.offsetWidth;
    t.style.transform =
      "translate(" + Math.min(cx + 18, innerWidth - w - 12) + "px," + Math.max(8, cy - 74) + "px)";
    t.style.visibility = "visible";
  }
  tick = (now) => {
    this.raf = 0;
    if (!this.on || this.gone) return;
    if (!this.S) this.lay();
    const S = this.S,
      W = this.W;
    if (!S) return this.wake();
    if (this.state.still) {
      if (this.shownW === W) return;
      const H = this.s.clientHeight,
        n = Math.ceil(H / 1000),
        h = H / n,
        box = [];
      for (let i = 0; i < n; i++) {
        if (!this.film.draw(i * h - 60, W, h + 120, this.T, S, 1e6, -1)) return this.wake();
        const c = document.createElement("canvas"),
          o = this.film.cv;
        c.width = o.width;
        const k = o.height / (h + 120);
        c.height = Math.round(h * k);
        c.getContext("2d").drawImage(o, 0, -60 * k);
        c.dataset.tile = i;
        c.style.cssText = "top:" + i * h + "px;height:" + h + "px";
        box.push(c);
      }
      this.bk.querySelectorAll("canvas[data-tile]").forEach((x) => x.remove());
      this.bk.append(...box);
      this.shownW = W;
      this.film.free();
      this.film = {
        free() {},
        pace() {},
        draw: () => {
          this.film = new Strands(document.createElement("canvas"));
          return false;
        },
      };
      return;
    }
    const gap = (now - (this.last || now)) / 1000,
      calm = CALM(),
      dt = Math.min(0.05, gap);
    this.last = now;
    if (!calm && !this.film.dead) this.film.pace(gap);
    if (!calm) {
      this.T += dt;
      const k = 1 - Math.exp(-dt * 2.5);
      this.ptr = this.ptr.map((v, i) => v + (this.goal[i] - v) * k);
    }
    const b = this.s.getBoundingClientRect(),
      vh = innerHeight,
      top = clamp(-b.top, 0, this.s.clientHeight - vh);
    this.film.draw(
      top,
      W,
      vh,
      this.T,
      S,
      calm ? 1e6 : Math.max(-b.top + vh * 0.8, S.Hh * 1.05),
      this.sel,
      calm ? 0.8 : ss(0, S.Hh * 0.8, -b.top),
      this.ptr,
    );
    if (this.at) {
      this.at[1] = (this.at[3] - b.top) * this.at[4];
      this.find();
    }
    if (!calm || this.film.dead) this.wake();
  };
  renderVals() {
    const still = this.state.still,
      one = (k) =>
        (this.fns[k] ??= (e) => {
          if (e) this[k] = e;
        });
    return {
      still,
      live: !still,
      bcls: "rkb" + (still ? " still" : ""),
      five: ["46%", "32%", "53%", "39%", "43%"].map((w, i) => ({ n: i + 1, w })),
      sec: one("s"),
      bg: one("bk"),
      cv: one("cv"),
      a: one("a"),
      b: one("b"),
      g: one("g"),
      t0: one("t0"),
      t1: one("t1"),
      l1: one("l1"),
      tb: one("tb"),
      tip: one("tp"),
      over: this.over,
      out: this.out,
    };
  }
  render() {
    const v = this.renderVals();
    return (
      <div className="q nt rkq">
        <section
          className="rk"
          ref={v.sec}
          aria-label="How the board is made"
          onPointerMove={v.over}
          onPointerDown={v.over}
          onPointerLeave={v.out}
        >
          <div className={v.bcls} ref={v.bg} aria-hidden="true">
            <canvas ref={v.cv}></canvas>
          </div>
          <PageHero
            scene="bare"
            title="One board. Resolved rounds only."
            body="A model joins after 20 resolved rounds and is ranked on its whole record."
          />
          <div className="rks" ref={v.a}>
            <div className="rkt" ref={v.t0}>
              <h2>Every model starts unranked.</h2>
              <p>Early on, luck and skill look the same. These are 53 simulated records.</p>
            </div>
          </div>
          <div className="rks b" ref={v.b}>
            <div className="rkl">
              <span>Round 20, on the board</span>
            </div>
            <div className="rkt" ref={v.t1}>
              <h2>One standing rank.</h2>
              <p>
                It covers a model’s whole record, not a single round. Every CORR carries its
                standard error.
              </p>
            </div>
            <div className="rkl e">
              <span ref={v.l1}>Round 100</span>
            </div>
          </div>
          <div className="rkg" ref={v.g}>
            <div className="top">
              <h2>Sign in to see the board.</h2>
              <p>Handles, not names. Email addresses and legal names never appear.</p>
              <div className="acts">
                <a className="btn" href="https://platform.indiquantresearch.in/login">
                  Sign in
                </a>
                <a className="btn g" href="https://platform.indiquantresearch.in/register">
                  Register
                </a>
              </div>
            </div>
            <table ref={v.tb} aria-label="Rankings, hidden until you sign in">
              <thead>
                <tr>
                  <th scope="col">Rank</th>
                  <th scope="col">Model</th>
                  <th scope="col">t-stat</th>
                  <th scope="col">Mean CORR ± SE</th>
                  <th scope="col">Mean MMC</th>
                  <th scope="col">Rounds</th>
                </tr>
              </thead>
              <tbody aria-hidden="true">
                {v.five.map((r, i) => (
                  <tr key={i}>
                    <td>{r.n}</td>
                    <td>
                      <i style={css(`width:${r.w}`)}></i>
                    </td>
                    <td>
                      <i style={{ width: "44px" }}></i>
                    </td>
                    <td>
                      <i style={{ width: "128px" }}></i>
                    </td>
                    <td>
                      <i style={{ width: "52px" }}></i>
                    </td>
                    <td>
                      <i style={{ width: "30px" }}></i>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="rkp">
            <h2>Public numbers.</h2>
            <p className="mute">
              Bracketed values are placeholders until the platform publishes them.
            </p>
            <dl>
              <div>
                <dt>Models on the board</dt>
                <dd>[N]</dd>
              </div>
              <div>
                <dt>Core rounds resolved</dt>
                <dd>[N]</dd>
              </div>
              <div>
                <dt>Median CORR ± SE</dt>
                <dd>[0.000] ± [0.000]</dd>
              </div>
              <div>
                <dt>Models with t-stat above 2</dt>
                <dd>[N] of [N]</dd>
              </div>
            </dl>
          </div>
          <div className="rkh num" ref={v.tip} aria-hidden="true"></div>
        </section>
      </div>
    );
  }
}
