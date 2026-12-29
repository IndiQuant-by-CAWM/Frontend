import { Component } from "react";
import { TOO_SLOW, giveUp, openGl, smooth } from "./gl";
import { PageHero } from "./PageHero";

// The heading's cloth is a contributor's model. It is drawn into one thread, its predictions, and that thread runs the whole page:
// it opens into one value per name, splits into named models, meets a round, is scored, earns weight, and joins the others.
const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2831853 * r());
const N = 500,
  PTS = 1024,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  CALM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const SHOWN = [
  ["n_0930", 0.88],
  ["n_0412", 0.71],
  ["n_0268", 0.13],
  ["n_0177", -0.2],
];
const data = (() => {
  const r = rng(7),
    v = [],
    ids = [];
  for (let i = 0; i < N; i++) {
    v.push(i < 4 ? SHOWN[i][1] : clamp(gauss(r) * 0.43, -0.98, 0.98));
    ids.push(i < 4 ? SHOWN[i][0] : "n_" + String(1000 + Math.floor(r() * 9000)));
  }
  const rk = [];
  v.map((_, i) => i)
    .sort((a, b) => v[b] - v[a])
    .forEach((n, i) => {
      rk[n] = i;
    });
  const a = new Float32Array(N * 4);
  v.forEach((x, i) => a.set([x, (rk[i] + 0.5) / N, r(), r()], i * 4));
  return { v, ids, a };
})();
const fmt = (v) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(2);
const HASH = `uvec3 pcg(uvec3 v){ v = v*1664525u+1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v>>16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v; }
vec3 rnd(uint a, uint b, uint c){ return vec3(pcg(uvec3(a,b,c)))/4294967295.; }`;
// The same cloth as the page headings use, placed on the page instead of on its own canvas.
const VCLOTH = `#version 300 es
precision highp float; out vec3 col; out float soft; uniform mat4 vp; uniform float T, q, gain, under, top; uniform vec2 res, box, join; uniform vec3 lens; uniform float hv; ${HASH}
vec3 cloth(float s, float u){
  float x = (s-.5)*30.; vec3 q = vec3(x, -5.6+8.6*sin(u*2.15)+x*.16, 4.-11.*u*u); float f = .27, m = 2.1;
  for (int i=0;i<5;i++){ q += m*sin(q.yzx*f + vec3(0.,1.7,3.1) + float(i)*1.3 + T*(.10+.03*float(i))); f *= 1.72; m *= .56; }
  return q*vec3(1.,.95,.8) + vec3(1.2,.1,-.6);
}
void main(){
  vec3 h = rnd(uint(gl_VertexID),1u,2u), r3 = rnd(uint(gl_VertexID),5u,9u); vec4 r = vec4(r3, rnd(uint(gl_VertexID),3u,4u).x); float px = min(hv, res.x*1.1)*q;
  float v = h.x, run = fract(h.y + T*.005); vec3 c = cloth(.5+(run-.5)*1.5, v); float t = clamp((box.x-c.x)/box.y,0.,1.), k = pow(smoothstep(0.,1.,t), 1.25);
  float tw = c.x*1.1 + v*18.85 - T*.35, rad = .035 + .02*sin(c.x*.8+v*18.85) + .05*r.x*r.x*r.x; vec3 p = vec3(c.x, c.y*under*k + cos(tw)*rad, c.z*k + sin(tw)*rad);
  p += (r.xyz-.5)*.05*k; vec4 g = vp*vec4(p,1.); float d = max(g.w,.05), coc = lens.y*abs(d-lens.x)/d*px, size = clamp(px*.00135*(9./d)*(.75+.5*r.y) + .5 + coc*k, 1.2, px*.036); gl_PointSize = size; soft = smoothstep(3.,9.,size);
  vec2 n = g.xy/g.w; float X = (n.x*.5+.5)*res.x, Y = (.5-.5*n.y)*hv; gl_Position = vec4(n.x, 1.-(Y-top)/res.y*2., 0., 1.);
  vec3 white = vec3(.86,1.,.95), gold = vec3(1.,.66,.20), ember = vec3(.10,.42,.35), silk = mix(mix(ember, white, smoothstep(.15,.95,r.w*r.w+.25*sin(p.x*.5+c.y))), gold, smoothstep(.5,1.,.5+.5*sin(v*10.+run*5.+.6))*.62);
  float beat = pow(.5+.5*sin(p.x*1.6-T*1.3), 12.); vec3 line = mix(vec3(1.,.55,.12), vec3(1.,.86,.55), r.z)*(1.+1.9*beat);
  vec2 e = n*.5; e.x *= min(res.x/hv,1.8)*.75; float vg = .45+.55*(1.-smoothstep(.25,1.05,length(e)));
  col = mix(line*.13, silk*4.6*mix(.30,1.,smoothstep(.0,.5,k)), smoothstep(0.,.25,k))*vg*gain*smoothstep(1.,.80,v)*(1.+7.*step(.992,r.z)*pow(.5+.5*sin(T*1.1+r.x*60.),16.)*k)*(5.5/(size*size));
  col *= 1.-smoothstep(join.x, join.y, X); // the page's own thread takes over along the straight run
  col *= mix(1., smoothstep(hv*1.18, hv*.92, Y), step(res.x, 900.))*mix(1., smoothstep(hv*1.03, hv*.78, Y), step(900.5, res.x)); if (g.w < .16 || X > join.y) gl_Position = vec4(2.,2.,2.,1.);
}`;
// One long path down the page. Grains live in short cells along it, so any stretch can be drawn alone and nothing flickers when the page moves.
const PATH = `uniform sampler2D path, names; uniform float len, T; uniform vec2 fan; uniform float S[7]; uniform vec3 end; uniform vec4 amp; ${HASH}
vec4 at(float t){ float f = clamp(t/len,0.,1.)*${PTS - 1}.; int i = int(f); return mix(texelFetch(path, ivec2(i,0),0), texelFetch(path, ivec2(min(i+1,${PTS - 1}),0),0), fract(f)); }
float ridge(float o, float x, float k){ return sin(o*2.1 + .75*sin(x*.0043-T*.12) + .55*sin(o*3.+x*.0061+T*.09)) * (.78+.22*sin(x*.0037+1.)) + .012*sin(x*.03+k*40.); }`;
const VT = `#version 300 es
precision highp float; out vec3 col; out float soft; uniform vec2 res, join; uniform float top, q, gain, sel, F, cell; uniform int cell0; ${PATH}
float walk(float m, float x){ return sin(x*2.1+m*2.4)*.42 + sin(x*5.3+m*4.1)*.25 + sin(x*11.7+m*1.7)*.13 + sin(x*23.+m*5.)*.06; }
void main(){
  int c = cell0 + gl_InstanceID; vec3 h = rnd(uint(gl_VertexID), uint(c+4096), 7u), k3 = rnd(uint(gl_VertexID), uint(c+4096), 19u); float t = (float(c)+h.x)*cell + T*22.;
  // the labelled lines and the one under the pointer get extra grain
  int id = int(h.y*499.99); if (k3.x > .93) id = int(k3.x*9999.)%4; if (sel > -.5 && k3.x < .06) id = int(sel); 
  vec4 nm = texelFetch(names, ivec2(id,0),0); vec4 P = at(t); vec2 n = vec2(-P.w, P.z);
  float A = amp.x, m = float(id%3)-1., lead = 1.-step(.5,abs(m)), g = sqrt(-2.*log(max(h.z,1e-5)))*cos(6.2831853*k3.y);
  float st = t + (nm.z-.5)*70.; // threads part and gather unevenly
  float slack = amp.z*.75*nm.z, f = smoothstep(fan.x+slack*.5, fan.x+amp.z*.75+slack, t)*(1.-smoothstep(fan.y-amp.z*.7-slack, fan.y-slack*.5, t)); f = f*f*(3.-2.*f);
  float two = smoothstep(S[1]-40., S[1]+130., t), veil = smoothstep(S[2]-60., S[2]+110., st)*(1.-smoothstep(S[3]-120., S[3]+20., st)), comb = smoothstep(S[3]-110., S[3]+20., st)*(1.-smoothstep(S[4]-90., S[4]+50., st));
  float sc = smoothstep(S[4]-50., S[4]+90., t), earn = smoothstep(S[5]-90., S[5]+150., t), home = smoothstep(S[6]-60., S[6]+180., t), last = smoothstep(end.x, end.y, st);
  float tw = t*.0136 + nm.w*18.85 - T*.35, off = cos(tw)*(2.6 + 1.6*sin(t*.01+nm.w*18.85) + 5.*k3.x*k3.x*k3.x)*(1.-f)*(1.-veil)*(1.-comb*.7);
  float x = (t-S[4])/(S[6]-S[4])*2.2, mo = m*.62 + sc*(1.-home)*walk(m+2., x)*.42;
  mo = mix(mo, m*.86, earn)*two*(1.-home);
  off += mo*A;
  off += veil*A*(nm.y-.5+.33*sin(t/83.+nm.w*37.)*(.4+nm.z)+.16*sin(t/41.+nm.z*50.)+.03*sin(T*.5+nm.z*40.))*1.05;
  off += comb*A*(nm.y-.5)*.50;
  float haze = step(.62, k3.z), se = mix(.24, .035, earn); off += lead*earn*(1.-home)*g*3.2; off += haze*sc*(1.-home)*g*A*se;
  off += f*(nm.x*amp.y + (k3.y-.5)*1.8); // height is the prediction
  float rib = (nm.y-.5)*3.4; vec2 xy = P.xy + n*off*(1.-last) + vec2(0., last*ridge(rib, P.x, nm.w)*end.z);
  gl_Position = vec4(xy.x/res.x*2.-1., 1.-(xy.y-top)/res.y*2., 0., 1.);
  float big = pow(k3.x, 7.), size = (1.2+1.9*big*max(max(f,veil),max(comb,last)))*q; soft = 0.;
  float beat = pow(.5+.5*sin(t*.0197-T*1.3), 12.), hot = mix(1.,3., lead*earn);
  vec3 gold = mix(vec3(1.,.55,.12), vec3(1.,.86,.55), k3.z), pale = vec3(.62,.86,.77), teal = vec3(.10,.62,.50);
  vec3 line = gold*(1.+1.9*beat)*.13*2.;
  float mine = 1.-step(.5, abs(float(id)-sel)), on = step(-.5, sel), named = 1.-step(3.5, float(id));
  vec3 val = nm.x > 0. ? mix(pale*.8, gold, smoothstep(.05,.7,nm.x)) : mix(pale*.8, teal, smoothstep(.0,.6,-nm.x));
  val *= (.35+1.9*pow(nm.z,4.)+named*2.4)*(.75+.7*pow(.5+.5*sin(t*.012-T*.9+nm.w*30.),14.)*2.)*mix(1., mix(.35, 2.6, mine), on)*6.5;
  vec3 c3 = line; c3 = mix(c3, val, f);
  vec3 mc = m < -.5 ? pale : m > .5 ? teal*1.25 : gold; float split = two*(1.-home); c3 = mix(c3, mc*(1.+1.4*beat)*.26, split);
  c3 = mix(c3, mix(pale, teal, nm.z)*(.4+1.6*pow(nm.w,3.))*2.3, veil); c3 = mix(c3, mix(mc, vec3(1.), .12)*1.7*(.5+nm.z), comb);
  float dim = mix(1., mix(.40, hot*1.35, lead), earn*split); c3 *= dim*mix(1., mix(1., 1.25, haze), sc*split); c3 *= 1.+.9*home*(1.-last);
  c3 *= 1.+5.*exp(-pow((t-S[3]-40.)/5.,2.)); // the close
  c3 = mix(c3, mix(mix(teal,pale,.5+.5*sin(rib*2.+P.x*.004)), gold, smoothstep(.35,.95,.5+.5*sin(rib*1.3+P.x*.003+.8)))*2.6*(.6+.8*k3.y), last);
  float lit = mix(.26, 1., smoothstep(F+60., F-120., t)), head = exp(-pow((t-F)/46.,2.)); c3 *= lit*(1.+2.2*head)*mix(1., .5, f*on*(1.-mine)*0.);
  col = c3*gain*(.6+.8*k3.y)*q*q*(1.+3.*big)/(size*size)*smoothstep(join.x, join.y, mix(P.x, res.x*2., step(join.y+1., t+join.x)));
  if (t > len || t < 0.) gl_Position = vec4(2.,2.,2.,1.);
}`;
// Other contributors: threads that come in from the edge and are woven into the same cloth.
const VO = `#version 300 es
precision highp float; out vec3 col; out float soft; uniform vec2 res; uniform float top, q, gain, F, base, turn; ${PATH}
void main(){
  float id = float(gl_InstanceID); vec3 a = rnd(uint(gl_InstanceID), 3u, 1u), h = rnd(uint(gl_VertexID), uint(gl_InstanceID), 23u), k3 = rnd(uint(gl_VertexID), uint(gl_InstanceID), 29u);
  float x = mod(h.x*1.12*res.x + T*16.*(.6+a.y), 1.12*res.x) - .06*res.x, s = a.x*2.-1.;
  float yk = base + s*amp.w + 26.*sin(x*.004+a.y*30.) + 11.*sin(x*.011+a.z*30.+T*.12), w = smoothstep(turn+(a.y-.5)*.22*res.x, turn+(.36+(a.y-.5)*.22)*res.x, x), rib = s*1.7;
  float y = mix(yk, base + ridge(rib, x, a.z)*end.z, w) + (h.y-.5);
  gl_Position = vec4(x/res.x*2.-1., 1.-(y-top)/res.y*2., 0., 1.); float big = pow(k3.x,7.), size = (1.15+2.*big)*q; gl_PointSize = size; soft = 0.;
  vec3 gold = vec3(1.,.70,.28), pale = vec3(.62,.86,.77), teal = vec3(.10,.62,.50);
  vec3 c = mix(teal, pale, a.z)*(.25+1.6*pow(a.y,4.))*(.7+1.3*pow(.5+.5*sin(x*.011-T*.9+a.z*30.),14.));
  c = mix(c, mix(mix(teal,pale,.5+.5*sin(rib*2.+x*.004)), gold, smoothstep(.35,.95,.5+.5*sin(rib*1.3+x*.003+.8)))*(.7+1.2*k3.z), w);
  col = c*gain*(.6+.8*k3.y)*q*q*(1.+3.*big)/(size*size)*mix(.35, 1., F);
}`;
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
const CELL = 64;
class Spinner {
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
    this.pc = this.prog(VCLOTH, FSP);
    this.pt = this.prog(VT, FSP);
    this.po = this.prog(VO, FSP);
    this.down = this.prog(QUAD, DOWN);
    this.up = this.prog(QUAD, UP);
    this.fin = this.prog(QUAD, LAST);
    g.bindVertexArray(g.createVertexArray());
    const tex = (w, d) => {
      const t = g.createTexture();
      g.bindTexture(g.TEXTURE_2D, t);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, w, 1, 0, g.RGBA, g.FLOAT, d);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
      return t;
    };
    this.names = tex(N, data.a);
    this.path = tex(PTS, null);
    this.sent = null;
  }
  // draws the part of the page from `top` down, w x h css pixels. F: how far along the thread the light has come; seen: the same for the last cloth
  draw(top, w, h, T, S, F, seen, sel) {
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
    if (this.sent !== S.path) {
      this.sent = S.path;
      g.bindTexture(g.TEXTURE_2D, this.path);
      g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, PTS, 1, g.RGBA, g.FLOAT, S.path);
    }
    g.bindFramebuffer(g.FRAMEBUFFER, this.rt[0].f);
    g.viewport(0, 0, X, Yp);
    g.clearColor(0, 0, 0, 1);
    g.clear(g.COLOR_BUFFER_BIT);
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(g.TEXTURE_2D, this.names);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, this.path);
    const use = (p) => {
      g.useProgram(p.p);
      const u = p.u;
      g.uniform2f(u.res, w, h);
      g.uniform1f(u.top, top);
      g.uniform1f(u.q, q);
      g.uniform1f(u.T, T);
      if (u.path) g.uniform1i(u.path, 0);
      if (u.names) g.uniform1i(u.names, 1);
      g.uniform1f(u.len, S.len);
      g.uniform2f(u.fan, ...S.fan);
      g.uniform1fv(u["S[0]"], S.steps);
      g.uniform3f(u.end, ...S.end);
      g.uniform4f(u.amp, ...S.amp);
      g.uniform2f(u.join, ...S.join);
      return u;
    };
    const hv = S.hv,
      base = hf * 0.3 * ((hv * 1.6) / 1100) ** 1.1 * (q / 1.6) ** 2 * 5.5;
    if (top < hv * 1.2) {
      const u = use(this.pc),
        M = Math.round((small ? 260000 : 440000) * cut),
        H = 12.5 * Math.tan(0.36),
        wide = (H * w) / hv;
      g.uniformMatrix4fv(
        u.vp,
        false,
        viewProj([0, S.at[1], 12.5], [0, S.at[1], 0], 0.72, w / hv, 0, 0),
      );
      g.uniform2f(u.box, (S.at[0] * 2 - 1) * wide, w <= 900 ? wide * 1.25 : 9);
      g.uniform1f(u.under, w <= 900 ? 0.5 : 0.9);
      g.uniform1f(u.hv, hv);
      g.uniform3f(u.lens, w <= 900 ? 13 : 11, 0.012, 0);
      g.uniform1f(u.gain, (((base / 5.5) * 440000) / M) * 1.05);
      g.drawArrays(g.POINTS, 0, M);
    }
    let lo = PTS,
      hi = -1;
    for (let i = 0; i < PTS; i++) {
      const y = S.path[i * 4 + 1];
      if (y > top - 260 && y < top + h + 260) {
        if (i < lo) lo = i;
        hi = i;
      }
    }
    const near =
        ss(S.fanY - h - 420, S.fanY - h + 60, top) * (1 - ss(S.fanY - 60, S.fanY + 420, top)),
      rho = (small ? 34 : 62) * cut * (1 + 1.7 * near),
      ref = ((((hf * (small ? 1.5 : 1) * 0.3 * 5.5) / 2.56) * 126) / rho) * 0.62 * (hv / 760);
    if (hi >= 0) {
      const u = use(this.pt),
        slip = T * 22,
        c0 = Math.floor(((lo / (PTS - 1)) * S.len - slip) / CELL) - 1,
        c1 = Math.ceil(((hi / (PTS - 1)) * S.len - slip) / CELL) + 1;
      g.uniform1f(u.cell, CELL);
      g.uniform1i(u.cell0, c0);
      g.uniform1f(u.sel, sel);
      g.uniform1f(u.F, F);
      g.uniform1f(u.gain, ref);
      g.drawArraysInstanced(g.POINTS, 0, Math.round(rho * CELL), c1 - c0);
    }
    if (top + h > S.base - S.amp[3] - 80 && top < S.base + S.amp[3] + 80) {
      const u = use(this.po),
        G = Math.round((small ? 130 : 300) * cut);
      g.uniform1f(u.base, S.base);
      g.uniform1f(u.turn, S.turn);
      g.uniform1f(u.F, seen);
      g.uniform1f(u.gain, ((hf * 0.62 * 300) / G) * (w / 1280));
      g.drawArraysInstanced(g.POINTS, 0, G, 340);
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
export class ModelThread extends Component {
  constructor(props) {
    super(props);
    this.state = { still: false };
    this.sel = -1;
    this.T = 20;
    this.fns = {};
    this.lb = [];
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
    this.film = new Spinner(this.state.still ? document.createElement("canvas") : this.cv);
  }
  wake() {
    if (this.on && !this.raf && !this.gone) this.raf = requestAnimationFrame(this.tick);
  }
  lay() {
    const s = this.s;
    if (!s || !this.ol) return;
    const W = (this.W = s.clientWidth);
    if (!W) return;
    const box = s.getBoundingClientRect(),
      k = s.clientWidth / box.width || 1,
      y = (e) => (e.getBoundingClientRect().top - box.top) * k,
      big = W > 900,
      Hh = y(this.a),
      hv = big ? Hh : Hh * 0.66,
      fr = [big ? 0.46 : 0.5, big ? 0.53 : 0.4];
    const ay = y(this.a),
      ah = this.a.offsetHeight,
      fh = big ? 200 : 150,
      fy = big ? ay + 590 : ay + ah - 250,
      rows = [...this.ol.children].map(y),
      cx = big ? W * 0.475 : W * 0.135,
      gy = y(this.g),
      base = gy + (big ? 560 : 585);
    this.G = { W, big, Hh, hv, fr, fy, fh, rows, cx, gy, base, H: s.clientHeight };
    this.bend(this.pull ?? 0.8);
    this.place();
  }
  // the thread runs off the side of the heading at first; scrolling draws the turn into view
  bend(pull) {
    this.pull = pull;
    const { W, big, hv, fr, fy, fh, rows, cx, gy, base } = this.G,
      hy = fr[1] * hv,
      side = W * mix(1.1, big ? 0.962 : 0.955, pull),
      r = big ? Math.min(230, W * 0.17) : 34,
      r2 = big ? 175 : 34,
      x0 = W * fr[0],
      P = [],
      marks = {};
    const to = (x, y) => {
        const [a, b] = P[P.length - 1],
          n = Math.max(2, Math.ceil(Math.hypot(x - a, y - b) / 8));
        for (let i = 1; i <= n; i++) P.push([mix(a, x, i / n), mix(b, y, i / n)]);
      },
      curve = (ax, ay, bx, by, x, y) => {
        const [a, b] = P[P.length - 1];
        for (let i = 1; i <= 40; i++) {
          const t = i / 40,
            u = 1 - t;
          P.push([
            u * u * u * a + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * x,
            u * u * u * b + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * y,
          ]);
        }
      };
    P.push([x0 - 40, hy]);
    to(side - r, hy);
    curve(side - r * 0.4, hy, side, hy + r * 0.4, side, hy + r);
    to(side, fy - r);
    curve(side, fy - r * 0.4, side - r * 0.4, fy, side - r, fy);
    marks.fa = P.length - 1;
    const c = 0.4477;
    if (big) {
      const l = Math.max(56, W / 2 - 700) + r2,
        y2 = fy + 2 * r2,
        e = 210;
      to(l + 60, fy);
      marks.fb = P.length - 1;
      curve(l - r2 * 1.27, fy, l - r2 * 1.27, y2, l + 60, y2);
      to(cx - e, y2);
      curve(cx - e * c, y2, cx, y2 + e * c, cx, y2 + e);
    } else {
      to(cx + r, fy);
      marks.fb = P.length - 1;
      curve(cx + r * 0.4, fy, cx, fy + r * 0.4, cx, fy + r);
    }
    for (const [i, y] of rows.entries()) {
      to(cx, y + 14);
      marks["s" + i] = P.length - 1;
    }
    to(cx, rows[5] + (big ? 330 : 270));
    marks.s6 = P.length - 1;
    to(cx, base - r);
    curve(cx, base - r * 0.4, cx + r * 0.4, base, cx + r, base);
    marks.ea = P.length - 1;
    to(W * 1.06, base);
    const L = [0];
    for (let i = 1; i < P.length; i++)
      L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const len = L[L.length - 1],
      o = new Float32Array(PTS * 4);
    let j = 0;
    for (let i = 0; i < PTS; i++) {
      const d = (i / (PTS - 1)) * len;
      while (j < L.length - 2 && L[j + 1] < d) j++;
      const f = (d - L[j]) / (L[j + 1] - L[j] || 1),
        dx = P[j + 1][0] - P[j][0],
        dy = P[j + 1][1] - P[j][1],
        m = Math.hypot(dx, dy) || 1;
      o.set([mix(P[j][0], P[j + 1][0], f), mix(P[j][1], P[j + 1][1], f), dx / m, dy / m], i * 4);
    }
    const H = 12.5 * Math.tan(0.36),
      at = (n) => L[marks[n]],
      A = big ? W * 0.098 : W * 0.085;
    this.S = {
      path: o,
      len,
      hv,
      at: [fr[0], (fr[1] * 2 - 1) * H],
      join: [W * (fr[0] + (big ? 0.06 : 0.04)), W * (fr[0] + (big ? 0.26 : 0.24))],
      fan: [at("fa") + (big ? -150 : -10), at("fb") + (big ? 110 : 20)],
      steps: Float32Array.from([0, 1, 2, 3, 4, 5, 6].map((i) => at("s" + i))),
      end: [at("ea") + (big ? 0 : 0), at("ea") + W * 0.36, big ? 150 : 74],
      amp: [A, fh, big ? 330 : 120, big ? 240 : 130],
      base,
      fanY: fy,
      turn: big ? cx + W * 0.02 : cx + W * 0.1,
    };
  }
  place() {
    const { W, big, fy, fh, cx, Hh } = this.G,
      l = big ? Math.max(56, W / 2 - 700) + 480 : W * 0.34,
      r = big ? W * 0.962 - 460 : W * 0.66;
    this.lb.forEach((e, i) => {
      if (e) {
        e.style.left = mix(l, r, [0.62, 0.16, 0.85, 0.3][i]) + "px";
        e.style.top = fy - Hh - SHOWN[i][1] * fh + "px";
      }
    });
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
      { W, big, fy, fh, cx: c } = this.G,
      l = big ? Math.max(56, W / 2 - 700) + 330 : c + 90,
      r = W * 0.955 - (big ? 330 : 110);
    let best = -1,
      far = 10;
    if (x > l && x < r)
      data.v.forEach((v, i) => {
        const d = Math.abs(fy - v * fh - y);
        if (d < far) {
          far = d;
          best = i;
        }
      });
    this.sel = best;
    const t = this.tp;
    if (best < 0) {
      t.style.visibility = "hidden";
      return;
    }
    if (this.key !== best) {
      this.key = best;
      t.textContent = "";
      const n = document.createElement("b");
      n.textContent = data.ids[best];
      t.append(n, "Prediction " + fmt(data.v[best]));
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
    if (!this.S) return this.wake();
    const W = this.W;
    if (this.state.still) {
      if (this.shownW === W) return;
      if (this.pull !== 0.8) this.bend(0.8);
      const H = this.s.clientHeight,
        n = Math.ceil(H / 1000),
        h = H / n,
        box = [];
      for (let i = 0; i < n; i++) {
        if (!this.film.draw(i * h - 60, W, h + 120, this.T, this.S, 1e6, 1, -1)) return this.wake();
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
          this.film = new Spinner(document.createElement("canvas"));
          return false;
        },
      };
      return;
    }
    const gap = (now - (this.last || now)) / 1000,
      calm = CALM();
    this.last = now;
    if (!calm && !this.film.dead) this.film.pace(gap);
    if (!calm) this.T += Math.min(0.05, gap);
    const b = this.s.getBoundingClientRect(),
      vh = innerHeight,
      top = clamp(-b.top, 0, this.s.clientHeight - vh),
      pull = calm ? 1 : ss(0, this.G.Hh * 0.6, -b.top);
    if (pull !== this.pull) this.bend(pull);
    // the light on the thread follows the reader, and runs across the page where the thread does
    const goal = calm ? 1e6 : this.far(-b.top + vh * 0.74),
      dt = Math.min(0.05, gap);
    this.F = calm
      ? 1e6
      : this.F === undefined || this.F > 9e5
        ? goal
        : this.F + (goal - this.F) * (1 - Math.exp(-dt * 5));
    const seen = calm ? 1 : ss(this.G.base - 260, this.G.base + 60, -b.top + vh * 0.8);
    this.film.draw(top, W, vh, this.T, this.S, this.F, seen, this.sel);
    if (this.at) {
      this.at[1] = (this.at[3] - b.top) * this.at[4];
      this.find();
    }
    if (!calm || this.film.dead) this.wake();
  };
  far(y) {
    const p = this.S.path;
    let lo = 0,
      hi = PTS - 1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (p[m * 4 + 1] <= y) lo = m;
      else hi = m - 1;
    }
    return Math.max((lo / (PTS - 1)) * this.S.len, this.W * 1.0);
  }
  renderVals() {
    const still = this.state.still,
      one = (k) =>
        (this.fns[k] ??= (e) => {
          if (e) this[k] = e;
        });
    return {
      still,
      live: !still,
      bcls: "mtb" + (still ? " still" : ""),
      sec: one("s"),
      bg: one("bk"),
      cv: one("cv"),
      hero: one("hero"),
      a: one("a"),
      a1: one("a1"),
      a2: one("a2"),
      b: one("b"),
      ol: one("ol"),
      g: one("g"),
      g2: one("g2"),
      tip: one("tp"),
      over: this.over,
      out: this.out,
      names: SHOWN.map(([id, v], i) => ({
        id,
        v: fmt(v),
        ref: (this.fns["n" + i] ??= (e) => {
          this.lb[i] = e;
        }),
      })),
    };
  }
  render() {
    const v = this.renderVals();
    return (
      <div className="q nt mtq">
        <section
          className="mt"
          ref={v.sec}
          aria-label="What a contributor does"
          onPointerMove={v.over}
          onPointerDown={v.over}
          onPointerLeave={v.out}
        >
          <div className={v.bcls} ref={v.bg} aria-hidden="true">
            <canvas ref={v.cv}></canvas>
          </div>
          <div ref={v.hero}>
            <PageHero
              scene="bareline"
              title="Your model stays yours."
              body="We only ever see its predictions. Free to join, no deposit, no application."
              cta1Text="Create your account"
              cta2Text="Read the FAQ"
            />
          </div>
          <div className="mta" ref={v.a}>
            <div ref={v.a1}>
              <h2>Stays with you</h2>
              <ul>
                <li>Your code</li>
                <li>Your features</li>
                <li>Your method</li>
                <li>The model itself</li>
              </ul>
            </div>
            <div className="r" ref={v.a2}>
              <h2>Comes to us</h2>
              <p>One number per name.</p>
            </div>
            {v.names.map((n, i) => (
              <span key={i} className="mtf num" ref={n.ref}>
                {n.id}
                <b>{n.v}</b>
              </span>
            ))}
          </div>
          <div className="mts" ref={v.b}>
            <div className="hd">
              <h2>From sign&#8209;up to a scored record.</h2>
            </div>
            <ol ref={v.ol}>
              <li>
                <h3>Register</h3>
                <b>Today</b>
                <p>Email, a password, and whether you live in India.</p>
              </li>
              <li>
                <h3>Name a model</h3>
                <b>On your account page</b>
                <p>Up to three, each under its own public handle.</p>
              </li>
              <li>
                <h3>Download the round</h3>
                <b>From 19:00 IST the evening before</b>
                <p>Coded names and their features.</p>
              </li>
              <li>
                <h3>Submit</h3>
                <b>By 09:00 IST</b>
                <p>One value per name. Revise until the close.</p>
              </li>
              <li>
                <h3>Get scored</h3>
                <b>20 sessions later</b>
                <p>CORR and MMC, each with a standard error.</p>
              </li>
              <li>
                <h3>Earn weight</h3>
                <b>Across rounds</b>
                <p>Once your record is clear of noise and adds something new.</p>
              </li>
            </ol>
          </div>
          <div className="mtg" ref={v.g}>
            <div className="l">
              <h2>Standing now, grants later.</h2>
            </div>
            <div ref={v.g2}>
              <p>
                What you build today is a public scored record. A research-grant programme is
                planned and with counsel. No grant has been paid.
              </p>
            </div>
          </div>
          <div className="mth num" ref={v.tip} aria-hidden="true"></div>
        </section>
      </div>
    );
  }
}
