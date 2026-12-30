import { Component } from "react";
import { TOO_SLOW, giveUp, openGl, smooth } from "./gl";
import { PageHero } from "./PageHero";

// The bright line in the heading is the combined signal. Down the page it opens into the example models inside it, and each step
// does to them what its words say: no weight without a record, near-copies merge, trading is damped, one line crosses to execution.
// That line then becomes the timeline: solid for what is running, sparse for what is not done.
const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const PTS = 1536,
  CELL = 64,
  K = 60,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  CALM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
// which example models earn weight, and which of those are near-copies of one idea
const GROUPS = [2, 1, 4, 1, 3, 1, 2, 4, 1, 3],
  KEPT = GROUPS.reduce((a, b) => a + b),
  model = (() => {
    const r = rng(7),
      pick = Array.from({ length: KEPT }, (_, j) =>
        Math.min(K - 1, Math.floor(((j + 0.15 + 0.7 * r()) * K) / KEPT)),
      ),
      m = Array.from({ length: K }, () => ({
        a: 60 + 70 * r(),
        b: r() * 6.28,
        c: 0.6 + 0.8 * r(),
        g: -1,
      }));
    let j = 0;
    GROUPS.forEach((n, g) => {
      for (let i = 0; i < n; i++, j++)
        Object.assign(m[pick[j]], { g, i, n, j, first: pick[j - i] });
    });
    return m;
  })();
const HASH = `uvec3 pcg(uvec3 v){ v = v*1664525u+1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v>>16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v; }
vec3 rnd(uint a, uint b, uint c){ return vec3(pcg(uvec3(a,b,c)))/4294967295.; }`;
const VT = `#version 300 es
precision highp float; precision highp int; layout(location=0) in ivec2 a; out vec3 col; out float soft; uniform sampler2D path; uniform vec2 res; uniform float top, q, gain, sel, F, T, shift, lens[${K}]; uniform vec2 held; ${HASH}
void main(){
  int k = a.x; float len = lens[k]; vec3 h = rnd(uint(gl_VertexID), uint(a.y+4096), uint(k)), k3 = rnd(uint(gl_VertexID), uint(a.y+4096), uint(k+900)), k4 = rnd(uint(gl_VertexID), uint(a.y+4096), uint(k+1800));
  float t = (float(a.y)+h.x)*${CELL}. + T*18., f = clamp(t/len,0.,1.)*${PTS - 1}.; int i = int(f), j = min(i+1,${PTS - 1});
  vec4 P = mix(texelFetch(path, ivec2(i,k*2),0), texelFetch(path, ivec2(j,k*2),0), fract(f)), Q = mix(texelFetch(path, ivec2(i,k*2+1),0), texelFetch(path, ivec2(j,k*2+1),0), fract(f));
  float g = sqrt(-2.*log(max(h.z,1e-5))), an = 6.2831853*k3.y; vec2 xy = P.xy + vec2(cos(an),sin(an))*(g*P.z*step(.45,k4.x)+.6);
  xy.x -= shift*(1.-smoothstep(held.x, held.y, P.y));
  float big = pow(k3.x,7.), mine = 1.-step(.5, abs(float(k)-sel)), on = step(-.5, sel), size = (1.2+1.8*big+mine*.8)*q; soft = 0.;
  vec3 gold = mix(vec3(1.,.55,.12), vec3(1.,.82,.45), k3.z), pale = vec3(.60,.86,.77); float beat = pow(.5+.5*sin(t*.013-T*1.1+float(k)*2.4), 12.);
  vec3 c = mix(pale*.75, gold, Q.x)*P.w*(1.+.5*beat)*mix(1., mix(.35, 5., mine), on);
  c *= mix(.30, 1., smoothstep(F+50., F-130., xy.y))*(1.+1.2*exp(-pow((xy.y-F)/40.,2.)));
  gl_PointSize = size; col = c*gain*(.6+.8*k4.z)*(1.+3.*big)*q*q/(size*size); gl_Position = vec4(xy.x/res.x*2.-1., 1.-(xy.y-top)/res.y*2., 0., 1.); if (t > len || t < 0. || k4.y > Q.y) gl_Position = vec4(2.,2.,2.,1.);
}`;
// the quiet field behind the heading
const VD = `#version 300 es
precision highp float; out vec3 col; out float soft; uniform vec2 res; uniform float top, q, gain, T, hv; ${HASH}
void main(){ vec3 r = rnd(uint(gl_VertexID),1u,2u), r2 = rnd(uint(gl_VertexID),4u,8u); vec2 p = vec2(fract(r.x+T*.0012*(r2.x-.5)), r.y); float near = pow(r2.y,9.), size = (1.1+1.1*r.z+9.*near)*q;
  float lit = .30+.9*exp(-dot((p-vec2(.70,.34))*vec2(1.9,2.6),(p-vec2(.70,.34))*vec2(1.9,2.6))) ; lit *= smoothstep(1.,.68,p.y)*(.75+.25*sin(T*.5+r2.z*40.));
  soft = near; gl_PointSize = size; col = vec3(.10,.42,.35)*gain*lit*q*q/(size*size)*(1.+3.*near); gl_Position = vec4(p.x*2.-1., 1.-(p.y*hv-top)/res.y*2., 0., 1.); }`;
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
  // draws the part of the page from `top` down, w x h css pixels. F: how far down the page the light has come. shift: how far the heading's line is slid left
  draw(top, w, h, T, S, F, sel, shift = 0) {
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
    const use = (p) => {
      g.useProgram(p.p);
      const u = p.u;
      g.uniform2f(u.res, w, h);
      g.uniform1f(u.top, top);
      g.uniform1f(u.q, q);
      g.uniform1f(u.T, T);
      return u;
    };
    if (top < S.Hh) {
      const u = use(this.pd),
        M = Math.round(S.Hh * w * 0.11 * cut);
      g.uniform1f(u.hv, S.Hh);
      g.uniform1f(u.gain, (hf * 0.16) / cut);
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
        const y = S.tex[o + i * 4 + 1],
          x = S.tex[o + i * 4] - shift * (1 - ss(S.held[0], S.held[1], y));
        if (y > lo && y < hi && x > -60 && x < w + 60) {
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
      g.uniform2f(u.held, ...S.held);
      g.uniform1f(u.shift, shift);
      g.uniform1f(u.sel, sel);
      g.uniform1f(u.F, F);
      g.uniform1f(u.gain, ((hf * 1.5) / rho) * (small ? 1.2 : 1));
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
export class SignalPath extends Component {
  constructor(props) {
    super(props);
    this.state = { still: false };
    this.sel = -1;
    this.T = 20;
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
    if (!s || !this.ol) return;
    const W = (this.W = s.clientWidth),
      h1 = s.querySelector(".ph h1"),
      lede = s.querySelector(".ph .lede");
    if (!W || !h1 || !lede) return;
    const box = s.getBoundingClientRect(),
      z = W / box.width || 1,
      y = (e) => (e.getBoundingClientRect().top - box.top) * z,
      x = (e) => (e.getBoundingClientRect().left - box.left) * z,
      end = (e) => (e.getBoundingClientRect().bottom - box.top) * z,
      big = W > 900;
    const Hh = y(this.a),
      Y = [...this.ol.children].map(y),
      y6 = end(this.ol),
      ms = [...this.ms.children],
      mY = ms.map(y),
      textL = x(this.ol),
      m = big ? Math.max(40, W / 2 - 640) : 18,
      // The line thins at four points; only the first two carry a milestone.
      mX = [0, 0.34, 0.6, 0.8].map((f, i) => (ms[i] ? x(ms[i]) : m + (W - 2 * m) * f)),
      xa = big ? m + 4 : 18,
      xb = big ? textL - 76 : textL - 22,
      xc = (xa + xb) / 2,
      wd = xb - xa,
      unit = big ? 1 : 0.3;
    const mid = (end(h1) + y(lede)) / 2,
      drop = Hh * (big ? 0.075 : 0.05),
      beam = (X) => mid + drop * (ss(-0.25 * W, 1.05 * W, X) - 0.5),
      r0 = big ? 130 : 44,
      rule = big ? mY[0] - 44 : end(this.ms) + 70,
      xg = big ? m + 3 : xc,
      r1 = big ? 70 : 30,
      rowH = Y[1] - Y[0],
      at = (i, f) => Y[i] + rowH * f;
    const tex = new Float32Array(PTS * K * 8),
      lens = new Float32Array(K),
      top0 = beam(xc + r0),
      turn = top0 + r0;
    // where strand k is across the column at height v
    const spot = (k, v) => {
      const M = model[k],
        u = (k + 0.5) / K - 0.5,
        sway = unit * (3.2 * Math.sin(v / M.a + M.b) + 1.2 * Math.sin((v / 31) * M.c + M.b * 2));
      let X =
        xc +
        u * mix(8 * (big ? 1 : 0.8), wd, ss(turn, Y[0] + 30, v)) +
        sway * ss(Y[0] - 160, Y[0] + 30, v);
      if (M.g < 0)
        return mix(X, -140, ss(at(1, 0.08 + 0.22 * (u + 0.5)), at(1, 0.72 + 0.24 * (u + 0.5)), v));
      const L = model[M.first],
        mid = xc + ((M.g + 0.5) / GROUPS.length - 0.5) * wd * 0.92,
        own = unit * (3.2 * Math.sin(v / L.a + L.b) + 1.2 * Math.sin(v / 47 + L.b)),
        side = M.i - (M.n - 1) / 2;
      X = mix(
        X,
        mid + own + side * 7 * unit + unit * 2 * Math.sin(v / 40 + M.b),
        ss(at(1, 0.1), at(1, 0.95), v),
      );
      X = mix(X, mid + own + side * 0.8, ss(at(2, 0.06), at(2, 0.6), v));
      return mix(X, xg + (M.j - KEPT / 2) * -0.14, ss(at(2, 0.55), at(3, 0.98), v));
    };
    for (let k = 0; k < K; k++) {
      const M = model[k],
        kept = M.g >= 0,
        u = (k + 0.5) / K - 0.5,
        off = u * 8 * (big ? 1 : 0.8),
        P = [],
        add = (X, V, halo, lum, gold, keep = 1) => P.push([X, V, halo, lum, gold, keep]); // x, y, noise, brightness, gold, share of grains
      const hero = [big ? 1.7 : 1.3, 0.62, 0.95],
        thin = big ? 1 : 0.34;
      for (let X = W * 1.5 + 160; X > xc + r0; X -= 10) add(X, beam(X) + off, ...hero);
      for (let j = 1; j <= 24; j++) {
        const a = ((j / 24) * Math.PI) / 2,
          R = r0 - off;
        add(xc + r0 - R * Math.sin(a), top0 + r0 - R * Math.cos(a), ...hero);
      }
      const cross = rule - r1;
      for (let v = turn + 6; v < cross; v += 6) {
        const open = ss(turn, Y[0] - 20, v),
          w = ss(at(1, 0.1), at(1, 0.7), v),
          join = ss(at(2, 0.7), at(3, 0.9), v),
          X = spot(k, v);
        if (X < -120) break;
        const f = big
          ? 1
          : [...mY].reduce((a, t, i) => mix(a, [1, 0.7, 0.28, 0.14][i], ss(t - 40, t + 40, v)), 1);
        add(
          X,
          v,
          mix(hero[0], 0.7, open),
          kept
            ? mix(mix(mix(hero[1], 0.36, open), 0.8, w) * mix(1, thin, open), 0.24, join)
            : mix(mix(hero[1], 0.36, open), 0.17, w) * mix(1, thin, open),
          mix(mix(0.95, 0.25, open), kept ? 1 : 0, w),
          f,
        );
      }
      if (kept) {
        const o1 = (M.j - KEPT / 2) * -0.14,
          R = r1 - o1;
        for (let j = 1; j <= 20; j++) {
          const a = ((j / 20) * Math.PI) / 2;
          add(xg + r1 - R * Math.cos(a), cross + R * Math.sin(a), 0.6, 0.24, 1, big ? 1 : 0.14);
        }
        for (let X = xg + r1 + 10; X < W + 80; X += 10) {
          const f = big
              ? mix(
                  mix(
                    mix(1, 0.5, ss(mX[1] - 110, mX[1] + 60, X)),
                    0.15,
                    ss(mX[2] - 90, mX[2] + 40, X),
                  ),
                  0.06,
                  ss(mX[3] - 80, mX[3] + 60, X),
                )
              : 0.12,
            loose = big ? ss(mX[1] - 80, W, X) : 0.3;
          add(X, cross + R, 0.6 + 2.6 * loose, 0.24, 1, f);
        }
      }
      const L = [0];
      for (let j = 1; j < P.length; j++)
        L.push(L[j - 1] + Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]));
      const len = (lens[k] = L[L.length - 1]),
        o = k * 8 * PTS;
      let j = 0;
      for (let n = 0; n < PTS; n++) {
        const d = (n / (PTS - 1)) * len;
        while (j < L.length - 2 && L[j + 1] < d) j++;
        const f = (d - L[j]) / (L[j + 1] - L[j] || 1),
          a = P[j],
          b = P[j + 1],
          v = (q) => mix(a[q], b[q], f);
        tex.set([v(0), v(1), v(2), v(3)], o + n * 4);
        tex.set([v(4), v(5), 0, 0], o + PTS * 4 + n * 4);
      }
    }
    this.S = {
      tex,
      lens,
      Hh,
      big,
      held: big
        ? [Math.max(turn, false ? 0 : innerHeight - 40), Math.max(turn, innerHeight) + 420]
        : [Hh - 60, Y[0] - 40],
      slide: xc + r0 + 60,
      spot,
      Y,
      rowH,
      W,
      wd,
      right: xb + 30,
    };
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
      far = 11;
    if (y > S.Y[0] && y < S.Y[2] + S.rowH * 0.72 && x < S.right)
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
    const M = model[best],
      step = y < S.Y[1] ? 0 : y < S.Y[2] ? 1 : 2,
      key = best + "." + step;
    if (key !== this.key) {
      this.key = key;
      t.textContent = "";
      const b = document.createElement("b");
      b.textContent = "Example model " + (best + 1);
      t.append(
        b,
        !step
          ? "Not scored yet"
          : M.g < 0
            ? "No weight yet"
            : step === 1 || M.n < 2
              ? "Earns weight"
              : "One of " + M.n + " near-copies, counted about once",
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
        if (!this.film.draw(i * h - 60, W, h + 120, this.T, S, 1e6, -1, S.big ? 0 : S.slide))
          return this.wake();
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
    if (!calm) this.T += dt;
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
      !S.big ? S.slide : calm ? 0 : S.slide * (1 - ss(0, S.Hh * 0.7, -b.top)),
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
      bcls: "ivb" + (still ? " still" : ""),
      sec: one("s"),
      bg: one("bk"),
      cv: one("cv"),
      a: one("a"),
      ol: one("ol"),
      ms: one("ms"),
      tip: one("tp"),
      over: this.over,
      out: this.out,
    };
  }
  render() {
    const v = this.renderVals();
    return (
      <div className="q nt ivq">
        <section
          className="iv"
          ref={v.sec}
          aria-label="From a prediction to the book"
          onPointerMove={v.over}
          onPointerDown={v.over}
          onPointerLeave={v.out}
        >
          <div className={v.bcls} ref={v.bg} aria-hidden="true">
            <canvas ref={v.cv}></canvas>
          </div>
          <PageHero
            scene="barebeam"
            title="A signal aggregator for Indian equities."
            body="We combine independent models into one signal and evaluate it on paper. No client capital is managed."
            cta1Text="Talk to us"
            cta1Href="mailto:investors@indiquantresearch.in"
          />
          <div className="ivs" ref={v.a}>
            <h2>From a prediction to the book.</h2>
            <ol ref={v.ol}>
              <li>
                <h3>Many models</h3>
                <p>Everyone predicts the same coded names, every session.</p>
              </li>
              <li>
                <h3>Scored first</h3>
                <p>No weight until a record is about two standard errors above zero.</p>
              </li>
              <li>
                <h3>Copies discounted</h3>
                <p>Near-duplicates of one idea count about once.</p>
              </li>
              <li>
                <h3>Costs included</h3>
                <p>The optimiser prices Indian trading costs and caps every name.</p>
              </li>
              <li>
                <h3>Kept apart</h3>
                <p>Execution runs in its own environment. No contributor can place a trade.</p>
              </li>
            </ol>
          </div>
          <div className="ivt">
            <h2>Where it stands.</h2>
            <ol className="ivm" ref={v.ms}>
              <li>
                <b>Now</b>
                <h3>The full pipeline, built</h3>
                <p>Core rounds, scoring, the combined signal and a paper book.</p>
              </li>
              <li>
                <b>Next</b>
                <h3>Paper evaluation of the signal</h3>
                <p>Tracked on paper, with no capital at risk.</p>
              </li>
            </ol>
          </div>
          <div className="ivo">
            <h2>Two companies.</h2>
            <dl>
              <div>
                <dt>
                  <h3>IndiQuant Inc.</h3>
                </dt>
                <dd>Newark, Delaware. Runs the research platform and the contributor agreement.</dd>
              </div>
              <div>
                <dt>
                  <h3>Indiquant Private Limited</h3>
                </dt>
                <dd>Navi Mumbai. The India office.</dd>
              </div>
            </dl>
          </div>
          <div className="ivh num" ref={v.tip} aria-hidden="true"></div>
        </section>
      </div>
    );
  }
}
