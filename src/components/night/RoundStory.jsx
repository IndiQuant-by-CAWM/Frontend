import { Component } from "react";
import { TOO_SLOW, giveUp, openGl, smooth } from "./gl";
import { PageHero } from "./PageHero";

// One round as a river of threads. Each thread is one example name; its place across the river is its rank.
// Down the page is time: arrival, your order, 20 sessions, the market's order, then one score.
const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2831853 * r());
const N = 500,
  R = 240,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  CALM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const ranks = (v) => {
  const o = Array.from(v, (_, i) => i).sort((a, b) => v[b] - v[a]),
    r = [];
  o.forEach((n, i) => {
    r[n] = i;
  });
  return r;
};
// the platform's own CORR: gaussian ranks, tails weighted by a power of 1.5, then a plain correlation with the outcome
const inv = (p) => {
  const f = p < 0.5 ? 1 : -1,
    t = Math.sqrt(-2 * Math.log(p < 0.5 ? p : 1 - p));
  return (
    -f *
    (t -
      (2.515517 + t * (0.802853 + t * 0.010328)) /
        (1 + t * (1.432788 + t * (0.189269 + t * 0.001308))))
  );
};
const std = (v) => {
  const m = v.reduce((a, b) => a + b, 0) / v.length,
    s = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length);
  return v.map((x) => (x - m) / s);
};
const shape = (v) => {
  const r = ranks(v),
    n = v.length;
  return std(
    r.map((k) => {
      const g = inv((n - k) / (n + 1));
      return Math.sign(g) * Math.abs(g) ** 1.5;
    }),
  );
};
const mean2 = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0) / a.length;
const corr = (p, t) => mean2(shape(p), std(t));
const data = (() => {
  const r = rng(9),
    own = Array.from({ length: N }, () => gauss(r)),
    ret = own.map((x) => 0.03 * x + gauss(r)),
    you = ranks(own),
    mkt = ranks(ret),
    open = ranks(own.map(() => r())),
    score = corr(own, ret);
  const a = new Float32Array(N * 12),
    ids = [];
  for (let i = 0; i < N; i++) {
    a.set(
      [
        (open[i] + 0.5) / N - 0.5,
        (you[i] + 0.5) / N - 0.5,
        (mkt[i] + 0.5) / N - 0.5,
        r(),
        gauss(r),
        gauss(r),
        gauss(r),
        gauss(r),
        gauss(r),
        gauss(r),
        r() * 6.28,
        r() * 6.28,
      ],
      i * 12,
    );
    ids.push("n_" + String(1000 + Math.floor(r() * 9000)));
  }
  // the record: scores 20 sessions long overlap, so neighbours are alike and evidence builds slowly
  const q = rng(55),
    e = Array.from({ length: R + 20 }, () => gauss(q)),
    s = Array.from({ length: R }, (_, i) =>
      i ? 0.03 + (0.0447 * e.slice(i, i + 20).reduce((x, y) => x + y, 0)) / Math.sqrt(20) : score,
    ),
    m = [];
  let sum = 0;
  s.forEach((x, i) => {
    sum += x;
    m.push(sum / (i + 1));
  });
  const se = (n) => 0.0447 / Math.sqrt(Math.max(1, n / 20));
  let clear = R;
  while (clear > 1 && m[clear - 2] > 2 * se(clear - 1)) clear--;
  return { a, you, mkt, ids, score, s, m, clear };
})();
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
const GH = 1.75; // brightness of the ribbon
const lim = (x) => x / Math.pow(1 + Math.pow(Math.abs(x) / 0.54, 6), 1 / 6);
const RV = `
uniform vec3 P[24]; uniform float Ya, Yb, Yc, F, T;
vec2 river(float y){ vec2 r = P[0].yz; for (int i=0;i<23;i++) if (y > P[i].x) { float t = clamp((y-P[i].x)/max(P[i+1].x-P[i].x,1.),0.,1.); r = mix(P[i].yz, P[i+1].yz, t*t*(3.-2.*t)); } return r; }`;
const HASH = `uvec3 pcg(uvec3 v){ v = v*1664525u+1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v>>16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v; }
vec3 rnd(uint a, uint b, uint c){ return vec3(pcg(uvec3(a,b,c)))/4294967295.; }`;
const VR = `#version 300 es
precision highp float; layout(location=0) in vec4 a; layout(location=1) in vec4 z; layout(location=2) in vec4 z2; out vec3 col; out float soft;
uniform vec2 res; uniform float top, q, gain, sel, yEnd, calm;${RV}${HASH}
// The page heading's ribbon is woven from these same threads. hv: its height on the page; J: where it starts to come apart, over what length, and how unevenly.
uniform mat4 vp; uniform float hv, Th, turn, gainH, focus, nar; uniform vec3 J;
vec4 ribbon(float s, float y){ float ny = 1.-2.*y/hv, v = -ny*.37, w = (s-.5)*8.8; vec3 p; vec4 Y = vec4(vp[0][1],vp[1][1],vp[2][1],vp[3][1]), W = vec4(vp[0][3],vp[1][3],vp[2][3],vp[3][3]);
  for (int i=0;i<5;i++){ float th = v*4.6+.5+Th*.045+turn; p = vec3(cos(th)*w+.7*sin(v*5.+Th*.1), 0., sin(th)*w); vec4 f = vec4(p.x,0.,p.z,1.); p.y = (ny*dot(W,f)-dot(Y,f))/(Y.y-ny*W.y); v = p.y/17.; }
  return vp*vec4(p,1.); }
vec3 woven(float s){ vec3 cold = vec3(.38,.80,.68), gold = vec3(1.,.66,.20), ember = vec3(.10,.42,.35); return smoothstep(1.,.93,s)*mix(ember*1.1, mix(cold,gold,smoothstep(.45,.95,s)), smoothstep(0.,.6,s))*(1.+.9*smoothstep(.75,1.,s)); }
vec3 ramp(float t){ vec3 g = vec3(1.,.62,.16), w = vec3(.80,.92,.84), e = vec3(.10,.62,.50); return t < .5 ? mix(g, w, smoothstep(.0,.5,t)) : mix(w, e, smoothstep(.5,1.,t)); }
void main(){
  vec3 h = rnd(uint(gl_VertexID), uint(gl_InstanceID), 7u), k3 = rnd(uint(gl_VertexID), uint(gl_InstanceID), 19u);
  float L = res.y*1.12, t0 = top-.06*res.y, y = t0 + mod(h.x*L + T*16.*(.5+a.w) - t0, L), id = float(gl_InstanceID);
  float you = a.y, r = a.x*.92 + .11*sin(y/171.+z2.z) + .08*sin(y/97.+z2.w) + .045*sin(y/53.+z2.z*2.) + .02*sin(T*.4+z2.w), k = smoothstep(Yc+a.w*190., Yc+a.w*190.+270., y);
  r = mix(r, you, k); float u = clamp((y-Ya)/(Yb-Ya),0.,1.), pu = 3.14159*u;
  float walk = mix(you, a.z, u) + .145*(sin(pu)*z.x + sin(2.*pu)*z.y/2. + sin(3.*pu)*z.z/3. + sin(5.*pu)*z.w/5. + sin(8.*pu)*z2.x/8. + sin(13.*pu)*z2.y/13.), hap = y > Ya ? 1.-smoothstep(F-20., F+70., y) : 0.;
  r = mix(r, walk, hap); r = r/pow(1.+pow(abs(r)/.54,6.),1./6.);
  vec2 v = river(y); float mine = 1.-step(.5, abs(id-sel)), on = step(-.5, sel);
  float x = (v.x + v.y*r)*res.x + (h.y-.5)*1.1, from = J.x + a.w*J.z, free = smoothstep(from, from+J.y, y);
  gl_Position = vec4(x/res.x*2.-1., 1.-(y-top)/res.y*2., 0., 1.);
  float big = pow(h.z, 7.), size = (1.15 + 2.2*big + mine*1.3)*q; soft = 0.;
  float thick = .20 + 2.6*pow(a.w, 7.), fold = .62 + .55*sin(r*8.+y*.0052+sin(y*.0031)*2.+T*.12);
  vec3 c = mix(vec3(.30,.56,.48)*(.75+.5*a.w), ramp(you+.5), k);
  float keep = 1.-smoothstep(.05,.13,abs(a.z-a.y)), done = smoothstep(Yb-10.,Yb+90.,y)*hap;
  c *= mix(1., mix(.42, 2.1, keep), done);
  c *= mix(1., .34, k*(1.-hap)*step(Ya,y)); // your order, still waiting for the market
  float day = fract(u*20.), tick = (u > 0. && u < 1.) ? exp(-pow(min(day,1.-day)*(Yb-Ya)/20./1.6,2.)) : 0.;
  c *= 1. + 1.5*tick*hap + 3.*exp(-pow((y-Ya)/3.,2.)) + 2.4*exp(-pow((y-Yb)/3.,2.))*hap + (F < Yb ? 3.*exp(-pow((y-F)/26.,2.))*hap : 0.);
  float beat = pow(.5+.5*sin(y*.011-T*.9+z2.z), 14.);
  float tight = clamp(v.y/.6, .012, 1.); c = mix(c, vec3(1.,.74,.36), smoothstep(.12,.0,v.y)*step(Yb,y)); if (v.y > .5) tight = 1.;
  c *= (thick*fold + .5*beat*thick)*mix(1., mix(.30, 9., mine), on)*tight;
  vec3 light = c*gain*(1.+3.*big)*(.6+.8*k3.x)*1.9*q*q;
  if (free < 1.) { // still in the ribbon: the thread keeps its place in the weave until it works loose
    float s = a.x+.5 + (h.y-.5)/499.; vec4 g = ribbon(s, y); float d = max(g.w,.05), px = min(hv, res.x*1.1)*q, sh = clamp(px*.01215*(.75+.5*h.z)/d + .5 + .012*abs(d-focus)/d*px, 1.2, px*.036);
    vec2 e = vec2(g.x/g.w, 1.-2.*y/hv)*.5; e.x *= min(res.x/hv,1.8)*.75; float vg = 1.-smoothstep(.25,1.05,length(e));
    vec3 cloth = woven(s)*gainH*(.81+.19*sin(k3.x*40.+T*(1.+k3.y*2.)))*(1.+7.*step(.992,k3.z)*pow(.5+.5*sin(T*1.1+k3.x*60.),16.))*mix(.45+.55*vg, 1., free)*mix(1., mix(.3, 1., smoothstep(.06,.36,y/hv)), nar); // on phones the menu sits above
    x = mix((g.x/g.w*.5+.5)*res.x, x, free); size = mix(sh, size, free); light = mix(cloth, light, free); gl_Position.x = x/res.x*2.-1.; }
  gl_PointSize = size; col = light/(size*size); if (y > yEnd) gl_Position = vec4(2.,2.,2.,1.);
}`;
const VC = `#version 300 es
precision highp float; out vec3 col; out float soft; uniform sampler2D rec; uniform vec2 res; uniform vec4 box; uniform float top, q, gain, T, shown; ${HASH}
float Y(float v){ return box.y + box.w*(1.-(v+.075)/.18); }
void main(){
  int i = gl_VertexID; vec3 h = rnd(uint(i),3u,5u), k = rnd(uint(i),11u,2u); soft = 0.; float n, v, size, lum; vec3 c, gold = vec3(1.,.62,.18), pale = vec3(.55,.80,.70);
  if (i < 1) { n = float(i); v = texelFetch(rec, ivec2(i,0), 0).r; size = i == 0 ? 9. : 2.2; lum = i == 0 ? 26. : 1.5; c = i == 0 ? vec3(1.,.8,.45) : vec3(.9,1.,.95); soft = i == 0 ? 0. : .6; }
  else { n = fract(h.x + T*.0025*(.5+k.z))*${R - 1}.; int f = int(floor(n)); float m = mix(texelFetch(rec, ivec2(f,1),0).r, texelFetch(rec, ivec2(min(f+1,${R - 1}),1),0).r, fract(n)), se = .0447/sqrt(max(1.,n/20.));
    float core = step(.86, k.x), g = sqrt(-2.*log(max(h.y,1e-5)))*cos(6.2831853*h.z); v = m + se*g*mix(1.,.05,core); size = 1.2+1.4*pow(k.y,6.); float sure = smoothstep(1.3,2.3,m/se);
    c = mix(pale, gold, sure); lum = mix(.42,1.5,core)*(.4+1.2*k.z)*(.75+.7*sure); }
  float x = box.x + (res.x*1.03-box.x)*n/${R - 1}., y = Y(v); float ahead = smoothstep(shown, shown-90., x), head = exp(-pow((x-shown)/40.,2.));
  c *= lum*(ahead*(1.+2.*head))*gain; gl_PointSize = size*q; col = c; gl_Position = vec4(x/res.x*2.-1., 1.-(y-top)/res.y*2., 0., 1.);
}`;
const FSP = `#version 300 es
precision highp float; in vec3 col; in float soft; out vec4 o; void main(){ vec2 p = gl_PointCoord*2.-1.; float d = dot(p,p); if (d > 1.) discard; o = vec4(col*mix(exp(-d*2.2)*1.5, smoothstep(1.,.6,d), soft), 1.); }`;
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
void main(){ vec3 c = texture(t,v).rgb + texture(b,v).rgb*.11; c = c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c = pow(clamp(c,0.,1.), vec3(1./2.2)); c = max(c-.02,0.); float a = clamp(max(c.r,max(c.g,c.b)),0.,1.); c += (h(gl_FragCoord.xy+fract(T)*61.)-.5)*.02*min(1.,a*6.); o = vec4(clamp(c,0.,1.)*1., a); }`;
class Loom {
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
    this.pr = this.prog(VR, FSP);
    this.pc = this.prog(VC, FSP);
    this.down = this.prog(QUAD, DOWN);
    this.up = this.prog(QUAD, UP);
    this.fin = this.prog(QUAD, LAST);
    this.va = g.createVertexArray();
    g.bindVertexArray(this.va);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, data.a, g.STATIC_DRAW);
    for (let i = 0; i < 3; i++) {
      g.enableVertexAttribArray(i);
      g.vertexAttribPointer(i, 4, g.FLOAT, false, 48, i * 16);
      g.vertexAttribDivisor(i, 1);
    }
    this.no = g.createVertexArray();
    g.bindVertexArray(this.no);
    this.rec = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, this.rec);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    g.texImage2D(
      g.TEXTURE_2D,
      0,
      g.R32F,
      R,
      2,
      0,
      g.RED,
      g.FLOAT,
      Float32Array.from([...data.s, ...data.m]),
    );
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
  }
  // draws the part of the river from `top` down, w x h css pixels
  draw(top, w, h, T, S, F, shown, sel, loose = 0.8, ptr = [0, 0]) {
    const g = this.g;
    if (this.dead) {
      this.wake();
      return false;
    }
    if (!w || !h) return false;
    const q =
        Math.min(
          Math.max(devicePixelRatio || 1, 1.5),
          Math.sqrt((w < 800 ? 2.6e6 : 8.3e6) / (w * h)),
        ) * [1, 0.8, 0.62][this.level],
      X = Math.round(w * q),
      Yp = Math.round(h * q);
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
    g.bindFramebuffer(g.FRAMEBUFFER, this.rt[0].f);
    g.viewport(0, 0, X, Yp);
    g.clearColor(0, 0, 0, 1);
    g.clear(g.COLOR_BUFFER_BIT);
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE);
    const G = Math.round(
        h *
          (w < 800 ? 0.2 : 0.42) *
          [1, 0.7, 0.5][this.level] *
          (1 + (w < 800 ? 2.6 : 1.5) * (1 - ss(0, S.hv, top))),
      ), // the ribbon is a cloth, so it takes finer grain than the loose threads
      amp = this.half ? 1 : 0.5;
    if (top < S.yEnd && top + h > 0) {
      const u = this.pr.u;
      g.useProgram(this.pr.p);
      g.bindVertexArray(this.va);
      g.uniform3fv(u["P[0]"], S.P);
      for (const k of ["Ya", "Yb", "Yc", "yEnd"]) g.uniform1f(u[k], S[k]);
      g.uniform1f(u.F, F);
      g.uniform1f(u.T, T);
      g.uniform2f(u.res, w, h);
      g.uniform1f(u.top, top);
      g.uniform1f(u.q, q);
      g.uniform1f(u.sel, sel);
      const C = S.cam,
        sway = CALM() ? 0 : 1,
        Th = T - 10,
        e = [
          C.e[0] + (ptr[0] * 0.9 + Math.sin(Th * 0.11) * 0.5) * sway,
          C.e[1] + (ptr[1] * 0.5 + Math.sin(Th * 0.083) * 0.22) * sway,
          C.e[2],
        ];
      g.uniformMatrix4fv(u.vp, false, viewProj(e, [0, 0.2, 0], C.v, w / S.hv, C.s[0], C.s[1]));
      g.uniform1f(u.hv, S.hv);
      g.uniform1f(u.Th, Th);
      g.uniform1f(u.focus, C.f);
      g.uniform1f(u.nar, C.n);
      g.uniform1f(u.turn, loose * S.turn * sway);
      g.uniform3f(u.J, mix(S.J[0], S.J[1], loose), S.J[2], S.J[3]);
      g.uniform1f(
        u.gainH,
        (amp * GH * ((S.hv * 1.6) / 1100) ** 1.1 * (q / 1.6) ** 2 * h * 0.42) / G,
      );
      g.uniform1f(u.gain, amp * 0.46 * ((h * 0.42) / G) * (w / 1280) * (w < 800 ? 1.5 : 1));
      g.drawArraysInstanced(g.POINTS, 0, G, N);
    }
    if (top + h > S.box[1] - 60) {
      const u = this.pc.u;
      g.useProgram(this.pc.p);
      g.bindVertexArray(this.no);
      g.activeTexture(g.TEXTURE0);
      g.bindTexture(g.TEXTURE_2D, this.rec);
      g.uniform1i(u.rec, 0);
      g.uniform2f(u.res, w, h);
      g.uniform4fv(u.box, S.box);
      g.uniform1f(u.top, top);
      g.uniform1f(u.q, q);
      g.uniform1f(u.T, T);
      g.uniform1f(u.shown, shown);
      const M = Math.round((w < 800 ? 42000 : 120000) * [1, 0.7, 0.5][this.level]);
      g.uniform1f(u.gain, (amp * 0.3 * ((w * S.box[3]) / 563200) * 120000) / M);
      g.drawArrays(g.POINTS, 0, M);
    }
    g.bindVertexArray(this.no);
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
export class RoundStory extends Component {
  constructor(props) {
    super(props);
    this.state = { still: false };
    this.c = [];
    this.t = [];
    this.l = [];
    this.sel = -1;
    this.T = 30;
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
    this.loom.free();
    cancelAnimationFrame(this.raf);
    this.io.disconnect();
    this.ro.disconnect();
    removeEventListener("resize", this.rs);
    removeEventListener("pointermove", this.mv);
    document.removeEventListener("scroll", this.poke, { capture: true });
  }
  start() {
    this.mode = this.state.still;
    this.loom?.free();
    this.shownW = 0;
    if (!this.state.still) this.b.querySelectorAll("canvas[data-tile]").forEach((x) => x.remove());
    this.loom = new Loom(this.state.still ? document.createElement("canvas") : this.cv);
  }
  wake() {
    if (this.on && !this.raf && !this.gone) this.raf = requestAnimationFrame(this.tick);
  }
  // the river bends around the words: beside them on wide screens, a thin stream at the edge on narrow ones
  lay() {
    const s = this.s;
    if (!s) return;
    const W = (this.W = s.clientWidth),
      tp = this.c.map((e) => e.offsetTop + e.parentElement.offsetTop),
      H = this.c.map((e) => e.offsetHeight);
    if (!W) return;
    const cb = this.ch,
      by = tp[4] + cb.offsetTop,
      bh = cb.offsetHeight,
      x0 = W > 900 ? Math.max(40, W / 2 - 640) + 16 : 30,
      Yv = (v) => by + bh * (1 - (v + 0.075) / 0.18),
      y0 = Yv(data.score),
      P = [],
      Hh = tp[0],
      hv = W > 900 ? Hh : Hh * 0.66,
      nar = clamp((1.15 - W / hv) / 0.35),
      low = Hh < 520 && W > Hh,
      cm = (a, b) => mix(a, b, nar);
    const cam = {
      n: nar,
      e: [cm(5, 7.2), cm(2.5, 6), cm(15, 20)],
      v: cm(0.78, 0.95),
      f: cm(14.5, 21),
      s: low ? [0.45, 0] : [cm(0.36, 0), cm(0, -0.36)],
    };
    const clear = (e) => {
        const r = Math.min(0.63, (e.offsetLeft - 34) / W);
        return [(r - 0.03) / 2, r + 0.03];
      },
      a1 = clear(this.t[1]),
      a3 = clear(this.t[3]);
    if (W > 900)
      P.push(
        [Hh * 0.8, 0.69, 0.37],
        [tp[0] + 380, 0.73, 0.64],
        [tp[1] - 270, 0.73, 0.64],
        [tp[1] + 160, ...a1],
        [tp[2] - 60, ...a1],
        [tp[2] + 300, 0.72, 0.62],
        [tp[3] - 170, 0.72, 0.62],
        [tp[3] + 200, ...a3],
        [tp[3] + 520, ...a3],
        [y0 - 150, x0 / W, 0.012],
        [y0, x0 / W, 0],
      );
    else {
      P.push([0, 0.955, 0.05]);
      tp.slice(0, 4).forEach((t, i) => {
        const a = t + 20,
          z = t + this.t[i].offsetTop + this.t[i].offsetHeight + 6;
        if (i !== 2) P.push([a, 0.945, 0.06], [z, 0.945, 0.06]);
        else P.push([a - 20, 0.5, 0.9], [a + 60, 0.945, 0.06], [z, 0.945, 0.06]);
        P.push([z + 100, 0.5, 0.9]);
        P.push([t + H[i] - (i === 1 || i === 2 ? 4 : 70), 0.5, 0.9]);
      });
      P.push(
        [tp[4] + this.t[4].offsetTop - 4, 0.945, 0.06],
        [tp[4] + this.t[4].offsetTop + this.t[4].offsetHeight - 30, 0.945, 0.06],
        [y0 - 40, x0 / W, 0.012],
        [y0, x0 / W, 0],
      );
    }
    while (P.length < 24) P.push([P[P.length - 1][0] + 1, x0 / W, 0]);
    this.S = {
      hv,
      cam,
      J: W > 900 ? [Hh * 1.02, Hh * 0.56, 430, 170] : [hv * 0.74, hv * 0.56, 140, 36],
      turn: -0.5,
      Hh,
      P: Float32Array.from(P.slice(0, 24).flat()),
      pts: P,
      Ya: tp[2],
      Yb: tp[3],
      Yc: W > 900 ? tp[1] + 40 : tp[1] + this.t[1].offsetTop + this.t[1].offsetHeight - 40,
      yEnd: y0,
      box: [x0, by, W, bh],
    };
    const at = (e, x, y) => {
        if (e) {
          e.style.left = x === null ? "" : x + "px";
          if (y !== undefined) e.style.top = y + "px";
        }
      },
      rv = (y) => this.river(y),
      A = rv(tp[2]),
      B = rv(tp[3]),
      L = this.l,
      edge = (r, k) => clamp((r[0] + k * r[1]) * W, 24, W - 24);
    at(L[0], edge(A, -0.5) + 4);
    L[1].style.right = W > 900 ? "var(--m)" : "";
    if (W > 900) L[1].style.left = "auto";
    else {
      L[1].style.left = "50%";
      L[1].style.transform = "translate(-50%, 34px)";
    }
    if (W > 900) L[1].style.transform = "";
    L[2].style.left = "auto";
    L[2].style.right = W - edge(A, 0.5) + 4 + "px";
    at(L[3], edge(B, -0.5) + 4);
    this.zr.style.top = Yv(0) - by + "px";
    this.kn.style.left = x0 + ((W * 1.03 - x0) * (data.clear - 1)) / (R - 1) + "px";
    this.kn.style.height = Yv(0) - by + "px";
    this.kn.style.bottom = "auto";
  }
  river(y) {
    const P = this.S.pts;
    let r = [P[0][1], P[0][2]];
    for (let i = 0; i < 23 && i + 1 < P.length; i++)
      if (y > P[i][0]) {
        const t = ss(P[i][0], Math.max(P[i + 1][0], P[i][0] + 1), y);
        r = [mix(P[i][1], P[i + 1][1], t), mix(P[i][2], P[i + 1][2], t)];
      }
    return r;
  }
  // the same path the graphics card draws, for finding the thread under the pointer
  off(i, y, F) {
    const a = data.a,
      o = i * 12,
      S = this.S,
      you = a[o + 1],
      z = o + 4,
      pu = Math.PI * clamp((y - S.Ya) / (S.Yb - S.Ya));
    let r =
      a[o] * 0.92 +
      0.11 * Math.sin(y / 171 + a[o + 10]) +
      0.08 * Math.sin(y / 97 + a[o + 11]) +
      0.045 * Math.sin(y / 53 + a[o + 10] * 2) +
      0.02 * Math.sin(this.T * 0.4 + a[o + 11]);
    r = mix(r, you, ss(S.Yc + a[o + 3] * 190, S.Yc + a[o + 3] * 190 + 270, y));
    if (y > S.Ya)
      r = mix(
        r,
        mix(you, a[o + 2], pu / Math.PI) +
          0.145 *
            (Math.sin(pu) * a[z] +
              (Math.sin(2 * pu) * a[z + 1]) / 2 +
              (Math.sin(3 * pu) * a[z + 2]) / 3 +
              (Math.sin(5 * pu) * a[z + 3]) / 5 +
              (Math.sin(8 * pu) * a[z + 4]) / 8 +
              (Math.sin(13 * pu) * a[z + 5]) / 13),
        1 - ss(F - 20, F + 70, y),
      );
    return lim(r);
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
      S = this.S,
      rv = this.river(y),
      F = this.F ?? 1e6;
    let best = -1,
      far = 14;
    const v = [];
    if (y > S.J[0] + S.J[2] + S.J[3] && y < S.yEnd - 140 && rv[1] > 0.2)
      for (let i = 0; i < N; i++) {
        v[i] = this.off(i, y, F);
        const d = Math.abs((rv[0] + rv[1] * v[i]) * this.W - x);
        if (d < far) {
          far = d;
          best = i;
        }
      }
    this.sel = best;
    const t = this.tp;
    if (best < 0) {
      t.style.visibility = "hidden";
      return;
    }
    const you = data.you[best] + 1,
      now = Math.min(y, F);
    let s = "Not ranked yet";
    if (y > S.Yc + 300) s = "You ranked it " + you + " of " + N;
    if (y > S.Ya && y <= F + 20) {
      const p = v.reduce((n, q) => n + (q < v[best] ? 1 : 0), 1),
        d = Math.min(20, Math.max(1, Math.ceil(((now - S.Ya) / (S.Yb - S.Ya)) * 20)));
      s =
        "You ranked it " +
        you +
        ". " +
        (d < 20
          ? "After session " + d + " it is " + p
          : "The market ranked it " + (data.mkt[best] + 1));
    }
    const key = best + s;
    if (key !== this.key) {
      this.key = key;
      t.textContent = "";
      const n = document.createElement("b");
      n.textContent = data.ids[best];
      t.append(n, s);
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
      this.F = 1e6;
      const H = this.s.clientHeight,
        n = Math.ceil(H / 1000),
        h = H / n,
        box = [];
      for (let i = 0; i < n; i++) {
        if (!this.loom.draw(i * h - 60, W, h + 120, this.T, S, 1e6, 1e6, -1)) return this.wake();
        const c = document.createElement("canvas"),
          o = this.loom.cv;
        c.width = o.width;
        const k = o.height / (h + 120);
        c.height = Math.round(h * k);
        c.getContext("2d").drawImage(o, 0, -60 * k);
        c.dataset.tile = i;
        c.style.cssText = "top:" + i * h + "px;height:" + h + "px";
        box.push(c);
      }
      this.b.querySelectorAll("canvas[data-tile]").forEach((x) => x.remove());
      this.b.append(...box);
      this.shownW = W;
      this.loom.free();
      this.loom = {
        free() {},
        pace() {},
        draw: () => {
          this.loom = new Loom(document.createElement("canvas"));
          return false;
        },
      };
      this.words(1e6);
      return;
    }
    const gap = (now - (this.last || now)) / 1000,
      calm = CALM();
    this.last = now;
    if (!calm && !this.loom.dead) this.loom.pace(gap);
    if (!calm) this.T += Math.min(0.05, gap);
    const b = this.s.getBoundingClientRect(),
      vh = innerHeight,
      top = clamp(-b.top, 0, this.s.clientHeight - vh),
      F = (this.F = -b.top + vh * 0.7),
      by = S.box[1],
      seen = S.box[0] + (W * 1.1 - S.box[0]) * clamp((-b.top + vh * 0.82 - S.yEnd) / (vh * 0.42));
    const at = 1 - Math.exp(-Math.min(0.05, gap) * 2.5);
    if (!calm) this.ptr = this.ptr.map((v, i) => v + (this.goal[i] - v) * at);
    const loose = calm ? 0.8 : ss(0, S.Hh * 0.8, -b.top);
    this.loom.draw(top, W, vh, this.T, S, F, seen, this.sel, loose, this.ptr);
    this.words(F);
    this.kn.style.opacity = seen > parseFloat(this.kn.style.left) ? 1 : 0;
    if (this.at) {
      this.at[1] = (this.at[3] - b.top) * this.at[4];
      this.find();
    }
    if (!calm || this.loom.dead) this.wake();
  };
  words(F) {
    const S = this.S,
      d = clamp((F - S.Ya) / (S.Yb - S.Ya)),
      k = Math.min(20, Math.floor(d * 20.01)),
      e = this.day,
      lo = this.t[2].offsetTop + this.t[2].offsetHeight + (this.W > 900 ? 90 : 50),
      hi = S.Yb - S.Ya - e.offsetHeight - (this.W > 900 ? 150 : 76);
    this.dn.textContent = k;
    e.style.top = clamp(F - S.Ya - e.offsetHeight * 0.8, lo, Math.max(lo, hi)) + "px";
  }
  ref(k, i) {
    return (this.fns[k + i] ??= (e) => {
      if (e) this[k][i] = e;
    });
  }
  renderVals() {
    const still = this.state.still,
      one = (k) =>
        (this.fns[k] ??= (e) => {
          if (e) this[k] = e;
        }),
      o = {
        still,
        live: !still,
        bcls: "rvb" + (still ? " still" : ""),
        score: "+" + data.score.toFixed(2),
        sec: one("s"),
        list: one("ul"),
        bg: one("b"),
        cv: one("cv"),
        ch: one("ch"),
        zr: one("zr"),
        kn: one("kn"),
        tip: one("tp"),
        day: one("day"),
        dn: one("dn"),
        over: this.over,
        out: this.out,
        chart:
          "Example record: the average score over " +
          R +
          " rounds. Its uncertainty narrows until it is clear of zero at round " +
          data.clear +
          ".",
      };
    for (let i = 0; i < 5; i++) {
      o["c" + i] = this.ref("c", i);
      o["t" + i] = this.ref("t", i);
      if (i < 4) o["l" + i] = this.ref("l", i);
    }
    return o;
  }
  render() {
    const v = this.renderVals();
    return (
      <div className="q nt rvq">
        <section
          className="rv"
          ref={v.sec}
          aria-label="One round, start to finish"
          onPointerMove={v.over}
          onPointerDown={v.over}
          onPointerLeave={v.out}
        >
          <div className={v.bcls} ref={v.bg} aria-hidden="true">
            <canvas ref={v.cv}></canvas>
          </div>
          <PageHero
            scene="bare"
            title="Same rules for every model."
            body="Scoring is mechanical. No one at IndiQuant decides a score."
            cta1Text="Become a contributor"
          />
          <ol className="rvs" ref={v.list}>
            <li ref={v.c0}>
              <div className="rvt" ref={v.t0}>
                <h2>A round opens.</h2>
                <p>About 500 NSE names, every session. No tickers, no companies, no dates.</p>
              </div>
            </li>
            <li ref={v.c1}>
              <div className="rvt r" ref={v.t1}>
                <h2>You put them in order.</h2>
                <p>Any model, any method. Only the order is read.</p>
              </div>
            </li>
            <li className="long" ref={v.c2}>
              <div className="rvl" style={{ top: "0" }}>
                <span ref={v.l0}>Your best</span>
                <span ref={v.l1}>09:00 IST, closed</span>
                <span ref={v.l2}>Your worst</span>
              </div>
              <div className="rvt" ref={v.t2}>
                <h2>The market takes 20 sessions to answer.</h2>
                <p>Every name moves. Nothing can be changed.</p>
              </div>
              <p className="rvd num" ref={v.day} aria-hidden="true">
                <span ref={v.dn}>20</span>
                <small>of 20 sessions</small>
              </p>
            </li>
            <li ref={v.c3}>
              <div className="rvl" style={{ top: "0" }}>
                <span ref={v.l3}>The market’s order</span>
              </div>
              <div className="rvt r" ref={v.t3}>
                <h2>The two orders become one number.</h2>
                <b className="rvn num">{v.score}</b>
                <p>
                  CORR, in this example. A perfect match is 1, noise is 0, and a good round sits
                  just above it.
                </p>
              </div>
            </li>
            <li className="last" ref={v.c4}>
              <div className="rvt r" ref={v.t4} style={{ top: "40px" }}>
                <h2>One round proves little. A&nbsp;record does.</h2>
                <p>The light narrows as rounds add up. Weight starts once it clears zero.</p>
              </div>
              <div className="rvc" ref={v.ch} role="img" aria-label={v.chart}>
                <div className="rvz" ref={v.zr}>
                  <span>Zero is noise</span>
                </div>
                <div className="rvk" ref={v.kn}>
                  <span>Clear of noise</span>
                </div>
              </div>
            </li>
          </ol>
          <div className="rvh num" ref={v.tip} aria-hidden="true"></div>
        </section>
      </div>
    );
  }
}
