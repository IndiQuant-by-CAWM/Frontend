import { Component } from "react";
import { TOO_SLOW, giveUp, openGl, smooth } from "./gl";
import { css } from "./css";

const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2831853 * r());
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
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  ease = (t) => t * t * (3 - 2 * t),
  mix = (a, b, t) => a + (b - a) * t,
  CALM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const STRANDS = 500,
  PER = 440,
  COUNT = STRANDS * PER;
const HOLD = Array.from({ length: STRANDS }, (_, k) => {
  const x = Math.sin(k * 91.7) * 4375.85;
  return x - Math.floor(x) >= 0.9 ? 1 : 0;
}); // the models that hold
// One point of light is one stock in one strand. Every shot is the same 220,000 points in a different arrangement.
const VS = `#version 300 es
layout(location=0) in vec2 a; layout(location=1) in vec4 r; layout(location=2) in float hold;
uniform mat4 vp; uniform vec3 eye; uniform float T, shot, px, gain; uniform vec4 lens; uniform float far; uniform vec4 sel; uniform float pick, under; uniform vec2 box; // sel: thread, point id, hover, zoom; far: how far the open point was before the camera set off
out vec3 col; out float soft, ball; out vec3 at3; flat out int id;
// The hero: a cloth of grains. It rises from below the frame, folds over at the top and falls away behind, so no edge shows.
vec3 cloth(float s, float u){
  float x = (s-.5)*30.; vec3 q = vec3(x, -5.6+8.6*sin(u*2.15)+x*.16, 4.-11.*u*u); float f = .27, m = 2.1;
  for (int i=0;i<5;i++){ q += m*sin(q.yzx*f + vec3(0.,1.7,3.1) + float(i)*1.3 + T*(.10+.03*float(i))); f *= 1.72; m *= .56; }
  return q*vec3(1.,.95,.8) + vec3(1.2,.1,-.6);
}
// Dunes: a long climb on the windward side, a sharp crest, then a short steep slip face. They creep downwind.
float ridge(float w){ float k = fract(w), up = k/.72, dn = (k-.72)/.28; return k < .72 ? up*up*(1.6-.6*up) : (1.-dn)*(1.-dn*.35*(1.-dn)); }
float dune(vec2 q){
  float w = q.x*.046 + q.y*.020 + .34*sin(q.y*.085+.6) + .10*sin(q.x*.10+q.y*.045) + .28 - T*.004;
  float h = 3.1*ridge(w)*(.72+.28*sin(q.x*.07-q.y*.05+2.));
  h += .6*smoothstep(-52.,-18.,q.y)*ridge(q.x*.075 - q.y*.09 + .25*sin(q.y*.16) - T*.010)*(.5+.5*sin(q.x*.05+q.y*.09));
  return h + .028*smoothstep(-26.,-6.,q.y)*sin(q.x*3.1+q.y*4.4+2.2*sin(q.x*.35+q.y*.2)-T*.5); // wind ripples
}
float land(vec2 q){ return dune(q)*(1.+max(9.-q.y,0.)*.010)-2.6; }
vec3 field(float s, float u){ float l = u*u*86., x = (s-.5)*64.*(1.+max(l-8.,0.)*.03), z = 9.-l; return vec3(x, land(vec2(x,z)), z); }
vec3 helix(float s, float u){ // threads run the length of the ribbon, in order across it
  float v = (u-.5)*2., th = v*4.6 + .5 + T*.045, w = (s-.5)*2.;
  return vec3(cos(th)*w*4.4 + .7*sin(v*5.+T*.1), v*17., sin(th)*w*4.4);
}
vec3 thread(float s, float u){
  float q = (u-.5)*2., x = q*17.+q*q*q*45., k = s*6.2832*3.; float tw = x*.55 + k + T*.25, rad = .028 + .05*pow(abs(u-.5)*2.,2.) + .02*sin(x*.8+k);
  return vec3(x, .55*sin(x*.17+T*.12) + cos(tw)*rad, .8*sin(x*.13+1.) + sin(tw)*rad);
}
void main(){
  id = gl_VertexID; at3 = vec3(0.); ball = 0.;
  if (shot > 9.) { // Silk: the whole cloth, drawn into one thread at x = box.x. Left of it is the model; right of it, only the predictions.
    float v = a.x, run = fract(a.y + T*.005); vec3 c = cloth(.5+(run-.5)*1.5, v); float t = clamp((box.x-c.x)/box.y,0.,1.), k = pow(smoothstep(0.,1.,t), 1.25);
    float tw = c.x*1.1 + v*18.85 - T*.35, rad = .035 + .02*sin(c.x*.8+v*18.85) + .05*r.x*r.x*r.x; vec3 p = vec3(c.x, c.y*under*k + cos(tw)*rad, c.z*k + sin(tw)*rad);
    p += (r.xyz-.5)*.05*k; gl_Position = vp*vec4(p,1.); float d = max(gl_Position.w,.05), coc = lens.y*abs(d-lens.x)/d*px, size = clamp(px*.00135*(9./d)*(.75+.5*r.y) + .5 + coc*k, 1.2, px*.036); gl_PointSize = size; soft = smoothstep(3.,9.,size);
    vec3 white = vec3(.86,1.,.95), gold = vec3(1.,.66,.20), ember = vec3(.10,.42,.35), silk = mix(mix(ember, white, smoothstep(.15,.95,r.w*r.w+.25*sin(p.x*.5+c.y))), gold, smoothstep(.5,1.,.5+.5*sin(v*10.+run*5.+.6))*.62);
    float beat = pow(.5+.5*sin(p.x*1.6-T*1.3), 12.); vec3 line = mix(vec3(1.,.55,.12), vec3(1.,.86,.55), r.z)*(1.+1.9*beat);
    col = mix(line*.13, silk*4.6*mix(.30,1.,smoothstep(.0,.5,k)), smoothstep(0.,.25,k))*gain*smoothstep(1.,.80,v)*(1.+7.*step(.992,r.z)*pow(.5+.5*sin(T*1.1+r.x*60.),16.)*k)*(5.5/(size*size)); return;
  }
  if (shot > 8.) { // Proof: one thread is one simulated model, its average score round by round. Even threads have no skill, odd ones a true score of 0.03.
    float k = floor(a.x*499.+.5), x = a.y*2.3-1.15, n = (x-box.x)/(box.y-box.x)*200., se = .045/sqrt(max(1., n/20.)), mu = mod(k,2.)*.03;
    float h1 = fract(sin(k*12.99)*43758.5), h2 = fract(sin(k*78.23)*24634.6), h3 = fract(sin(k*39.42)*9631.2), h4 = fract(sin(k*57.13)*15731.7), q = log(max(n,-60.)+68.)*2.4;
    float g = .72*sqrt(-2.*log(max(h1,1e-3)))*cos(6.2832*h2) + .57*(sin(q*(1.3+h1)+h3*6.2832)+sin(q*(2.9+h2)+h1*6.2832)+.8*sin(q*(6.1+h3*2.)+h2*6.2832)), v = mu + g*se;
    float deep = h4*2.-1., near = smoothstep(.90,1.,h4), done = lens.w-n+(h3+h4-1.)*16., wave = .006*sin(x*4.+T*.32+k*2.4)*(1.+deep);
    float y = -.20 + (v-.015)*under + wave; at3 = vec3(n, v, 0.);
    gl_Position = vec4(x, y + (r.x-.5)*.0022, 0., 1.);
    float mine = 1.-smoothstep(.2,.6,abs(k-floor(sel.x+.5))), head = exp(-max(done,0.)*.32)*smoothstep(-.6,0.,done), size = clamp(px*(.0013+.0007*deep+.0045*near) + head*px*.0022*r.y + mine*sel.z*1.6, 1.2, 16.); gl_PointSize = size; soft = smoothstep(3.,9.,size);
    if (pick > .5) { gl_PointSize = 5.; if (done < 0.) gl_Position = vec4(2.,2.,2.,1.); return; }
    float odds = 1./(1.+exp(-clamp((v-.015)*.03/(se*se), -30., 30.))); // chance that a score here is skill; colour comes only with evidence
    vec3 teal = vec3(.10,.72,.58), pale = vec3(.62,.74,.68), gold = vec3(1.,.60,.15), c = odds < .5 ? mix(teal, pale, smoothstep(.04,.5,odds)) : mix(pale, gold, smoothstep(.5,.96,odds));
    float run = pow(.5+.5*sin(x*3.2-T*.7+h3*6.2832), 10.), drawn = smoothstep(-1.,10.,done);
    c *= (.34+1.5*run)*(.22+2.4*pow(h2,5.)) + head*(.4+1.7*r.z);
    c = mix(pale*.065*(.4+h2), c*(1.+.5*smoothstep(20.,180.,n)), drawn);
    c = mix(c, c*.16, sel.z*(1.-mine)) + vec3(1.,.93,.78)*mine*sel.z*1.3*drawn;
    float words = mix(smoothstep(-.02,.16,y), smoothstep(.10,-.30,x)*smoothstep(.02,.24,y), lens.z); // the title sits over the upper left
    col = c*gain*(1.-.9*words)*(1.-.45*near)*mix(1.05,2.1,lens.z)*(1.-.35*exp(-pow((odds-.5)*4.,2.))*drawn)*(5.5/(size*size)); return;
  }
  float s = a.x, u = a.y, loose = step(1.5, hold), keep = hold-2.*loose; // loose: a grain between the threads
  // each change sweeps through the shape in order, never at random
  #define G(n,lag) smoothstep(0.,1.,clamp((shot-float(n))*1.45-(lag)*.45,0.,1.))
  float g1 = smoothstep(0.,1.,clamp(shot*1.6-(1.-u)*.35-s*.1,0.,1.)), g2 = G(1,s), g3 = G(2,r.x), g4 = G(3,abs(s-.5)*2.);
  s = mix(s, floor(s*499.+.5)/499., g3);
  float lit = 0., ridgeTop = 0., seen = 1.; vec3 p = vec3(0.);
  if (shot < 2.) {
    p = cloth(s,u);
    if (shot > 0.) { vec3 b = field(s,u); vec2 q = b.xz; float h = dune(q), hx = dune(q+vec2(.3,0.))-h, hz = dune(q+vec2(0.,.3))-h;
      lit = smoothstep(.02,.95, dot(normalize(vec3(-hx,.3,-hz)), normalize(vec3(-.90,.34,.10)))); ridgeTop = smoothstep(1.5,2.8,h);
      // sand is solid: hide the grains that face away or lie behind a nearer dune
      vec3 to = eye-b; seen = smoothstep(-.02,.10, dot(normalize(vec3(-hx,.3,-hz)), normalize(to))); float hid = 0.; for (int i=1;i<9;i++){ float t = float(i*i)*.0125; vec3 c = b+to*t; hid = max(hid, land(c.xz)-c.y); } seen *= 1.-smoothstep(.03,.22,hid);
      // sand smokes off the crests with the wind
      float fly = step(.90, r.w)*ridgeTop*loose, t = fract(T*.10+r.x+r.y*3.); b += fly*vec3(4.2*t, .75*sqrt(t)+.35*sin(t*9.+r.z*6.)*t, 1.6*t+(r.z-.5)*t); lit = mix(lit, 1.1*(1.-t), fly); seen = max(seen, fly); seen = mix(1., seen, g1*g1);
      p = mix(p, b, g1); }
    seen = mix(seen, 1., g2); p = mix(p, helix(s,u), g2); p.y += g2*(1.-g2)*3.;
  } else p = helix(s,u);
  // the models that do not hold run out like sand
  float drop = g3*(1.-keep), pour = fract(T*.035+r.w); vec3 fell = helix(s,u) + vec3((r.z-.5)*(1.+3.*pour), 4.-20.*pour*pour, (r.x-.5)*(1.+3.*pour)); p = mix(p, fell, drop*drop);
  p = mix(p, thread(s, u), g4*keep); p = mix(p, vec3((r.x-.5)*30., (r.y-.5)*12., (r.z-.5)*18.) + .4*sin(T*.2+r.wxy*20.), g4*(1.-keep));
  p += (r.xyz-.5)*mix(.05, .015, max(g1,g2));
  gl_Position = vp*vec4(p,1.); float d = max(gl_Position.w, .004), near = d*1.25/min(1.25, lens.x);
  // a grain has one true size. Coming closer makes it larger on screen and keeps its surface as bright; only blur spreads its light
  float coc = lens.y*abs(d-lens.x)/d*px, own = px*.01215*(.75+.5*r.y), sharp = own/d + .5, size = clamp(sharp + coc, 1.2, px*mix(.036, .4, sel.w));
  gl_PointSize = size; soft = smoothstep(3., 9., size); ball = smoothstep(6., 24., sharp)*smoothstep(.45, .85, sharp/size);
  float closer = pow(max(1., min(sharp, size)/(own/max(far, 1.) + .5)), 2.*smoothstep(0., .35, sel.w));
  vec3 cold = vec3(.38,.80,.68), white = vec3(.86,1.,.95), gold = vec3(1.,.66,.20), ember = vec3(.10,.42,.35);
  vec3 c0 = mix(mix(ember, white, smoothstep(.15,.95,r.w*r.w+.25*sin(p.x*.5+p.y))), gold, smoothstep(.5,1.,.5+.5*sin(u*10.+s*5.+.6))*.62);
  vec3 c1 = mix(ember*.95, mix(cold, white, .35*r.w), smoothstep(0.,.5,lit))*.95 + gold*2.6*smoothstep(.4,1.,lit)*(.35+.65*ridgeTop);
  c1 = mix(c0, c1, g1);
  vec3 c2 = smoothstep(1.,.93,s)*mix(ember*1.1, mix(cold, gold, smoothstep(.45,.95,s)), smoothstep(.0,.6,s)) * (1.+.9*smoothstep(.75,1.,s));
  vec3 c = mix(c1, c2, g2); c = mix(c, mix(ember*.12, gold*3.4, keep), g3); c = mix(c, mix(ember*.2, vec3(1.,.74,.34)*5.5, keep), g4);
  float e = mix(1., .62+.38*sin(r.x*40.+T*(1.+r.y*2.)), .5);
  float fade = mix(mix(1., exp(-max(d-10.,0.)*.018), g1), 1., g2);
  vec2 n = gl_Position.xy/d; fade *= mix(1., mix(smoothstep(.34,-.12,n.y), smoothstep(-.34,.34,n.x)*mix(1.,.25,smoothstep(.72,.95,n.y)), lens.z), (1.-g1)*(1.-sel.w));
  float ends = smoothstep(1.,mix(.80,.94,g1),u);
  fade *= mix(ends, 1., g2)*smoothstep(0.,.5,lens.w*1.5-(1.-u)*.6-abs(s-.62)*.5); // the opening: light travels down the cloth
  fade *= mix(1., mix(.04, 1., smoothstep(.24,-.16,n.y)), g2*(1.-g4)*(1.-lens.z)*(1.-sel.w)); // on phones the words sit above
  fade *= mix(1., under > .5 ? smoothstep(-.22,.12,n.y) : smoothstep(-.25,.2,n.x), smoothstep(0.,.45,sel.w));
  fade *= seen*mix(1., .5, loose)*(1.+7.*step(.992,r.z)*pow(.5+.5*sin(T*1.1+r.x*60.),16.)); // glints
  float mine = 1.-step(.5, abs(s*499.-sel.x)), dot1 = id == int(sel.y) ? 1. : 0.;
  fade *= mix(1., mix(.42, 3.4, mine), sel.z);
  float per = gain*e*fade*mix(mix(mix(4.6, 3.6, g1), 1.25, g2), 1.5, g4);
  col = c*per*(5.5/(size*size))*closer * smoothstep(.15, 1.2, near); if (near < .16) gl_Position = vec4(2.,2.,2.,1.);
  float top = max(col.r, max(col.g, col.b)); col = mix(col, col/max(top, 1e-4)*min(top, mix(.34, .62, mine)), ball*sel.w); // up close a grain shows its own colour, never plain white
  at3 = p;
  if (dot1*sel.z > .02) { // the open point: a marker while it is too small to see, then the grain itself at its true size
    float mark = px*.018*sel.z, own1 = smoothstep(.6, 1.4, sharp/mark); vec3 tone = normalize(c+.05); gl_PointSize = max(sharp, mark); soft = 0.; ball = own1; col = mix(mix(vec3(1.), tone*1.8, .6)*2.2, tone*1.9, own1); }
  if (pick > .5) { gl_PointSize = 3.; if (coc > px*.012 || fade < .12 || (g4 > .5 && keep < .5) ) gl_Position = vec4(2.,2.,2.,1.); }
}`;
const FS = `#version 300 es
precision highp float; in vec3 col; in float soft, ball; out vec4 o;
void main(){ vec2 q = gl_PointCoord*2.-1.; float d = dot(q,q); if (d > 1.) discard; o = vec4(col*mix(exp(-d*2.6)*1.6, smoothstep(1.,.78,d)*(.75+.5*d), soft), 1.);
  if (ball > 0.) { float z = sqrt(1.-d), lit = max(dot(vec3(q.x,-q.y,z), vec3(-.42,.56,.71)), 0.); o.rgb = mix(o.rgb, col*(.10 + .95*lit + .9*pow(lit, 18.))*smoothstep(1.,.95,d), ball); } }`;
const PICK = `#version 300 es
precision highp float; flat in int id; out vec4 o; void main(){ int k = id+1; o = vec4(float(k & 255), float((k>>8) & 255), float((k>>16) & 255), 255.)/255.; }`;
const QUAD = `#version 300 es
out vec2 v; void main(){ v = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(v*2.-1.,0.,1.); }`;
const DOWN = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D t; uniform vec2 s; out vec4 o;
void main(){ vec3 c = texture(t,v).rgb*4.; c += texture(t,v+s*vec2(-1.,-1.)).rgb+texture(t,v+s*vec2(1.,-1.)).rgb+texture(t,v+s*vec2(-1.,1.)).rgb+texture(t,v+s).rgb; o = vec4(min(c/8., vec3(40.)),1.); }`;
const UP = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D t; uniform vec2 s; out vec4 o;
void main(){ vec3 c = vec3(0.); c += (texture(t,v+s*vec2(-2.,0.)).rgb+texture(t,v+s*vec2(2.,0.)).rgb+texture(t,v+s*vec2(0.,2.)).rgb+texture(t,v+s*vec2(0.,-2.)).rgb); c += 2.*(texture(t,v+s*vec2(-1.,1.)).rgb+texture(t,v+s).rgb+texture(t,v+s*vec2(1.,-1.)).rgb+texture(t,v-s).rgb); o = vec4(c/12.,1.); }`;
const FINAL = `#version 300 es
precision highp float; in vec2 v; uniform sampler2D t, b; uniform float T, glow, asp; uniform vec3 back; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec3 c = texture(t,v).rgb + texture(b,v).rgb*glow; vec2 q = v-.5; q.x *= min(asp,1.8)*.75;
  float vg = 1.-smoothstep(.25,1.05,length(q)); c = c*(.45+.55*vg) + back*(.55+.9*vg);
  c = c*(2.51*c+.03)/(c*(2.43*c+.59)+.14); c = pow(clamp(c,0.,1.), vec3(1./2.2)); o = vec4(c + (h(gl_FragCoord.xy+fract(T)*61.)-.5)*.022, 1.); }`;
// eye, target, field of view, focus distance, aperture, glow, lens shift [x, y]; W is for wide screens, N for narrow
const W = [
    { e: [0, 0.4, 12.5], t: [0, 0, 0], v: 0.72, f: 11, a: 0.012, g: 0.55, s: [0.16, -0.06] },
    { e: [0, 2.6, 11], t: [0, -0.4, -14], v: 0.9, f: 15, a: 0.009, g: 0.55, s: [0, -0.17] },
    { e: [5, 2.5, 15], t: [0, 0.2, 0], v: 0.78, f: 14.5, a: 0.012, g: 0.55, s: [0.36, 0] },
    { e: [-8, 1.5, 13], t: [0, -0.4, 0], v: 0.74, f: 14.5, a: 0.014, g: 0.8, s: [0.36, 0] },
    { e: [-3.5, 0.5, 8.6], t: [0.6, 0.05, 0], v: 0.74, f: 8.6, a: 0.03, g: 1.15, s: [0, -0.26] },
  ],
  NR = [
    { e: [0, 0.4, 15], t: [0.8, 0, 0], v: 0.9, f: 13, a: 0.012, g: 0.55, s: [0, -0.44] },
    { e: [0, 2.8, 11], t: [0, -0.4, -14], v: 1.1, f: 15, a: 0.009, g: 0.55, s: [0, -0.26] },
    { e: [7.2, 6, 20], t: [0, 0.2, 0], v: 0.95, f: 21, a: 0.012, g: 0.6, s: [0, -0.36] },
    { e: [-9.4, 1.7, 21], t: [0, -0.4, 0], v: 0.95, f: 22.5, a: 0.014, g: 0.85, s: [0, -0.42] },
    { e: [-3.5, 0.5, 9.5], t: [0.6, 0.05, 0], v: 0.8, f: 9.5, a: 0.03, g: 1.1, s: [0, -0.2] },
  ];
const LEVEL = [
  [1, 1],
  [0.8, 0.8],
  [0.62, 0.5],
  [0.5, 0.2],
]; // resolution, share of the loose grains
class Film {
  constructor(cv, grains = 0) {
    this.cv = cv;
    this.n = COUNT;
    this.grains = grains;
    this.level = 0;
    this.slow = 0;
    this.open();
  }
  // the browser can refuse or take back the graphics context (busy machine, sleep, too many tabs), so the film asks again until it has one
  open() {
    const cv = this.cv,
      g = (this.g = openGl(cv, {
        antialias: false,
        alpha: false,
        powerPreference: "high-performance",
        preserveDrawingBuffer: true,
      }));
    this.tried = performance.now();
    this.make();
    if (this.heard === cv) return;
    this.heard = cv;
    cv.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      if (cv === this.cv) {
        this.dead = true;
        this.tried = performance.now();
      }
    });
    cv.addEventListener("webglcontextrestored", () => {
      if (cv === this.cv) this.make();
    });
  }
  make() {
    const g = this.g;
    this.size = "";
    this.rt = [];
    this.feed = null;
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
    if (this.shut || performance.now() - this.tried < 1500) return;
    if (!this.cv.isConnected) this.cv = document.createElement("canvas");
    else if (this.g) return;
    this.open();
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
  setup() {
    const g = this.g;
    this.half = !!(
      g.getExtension("EXT_color_buffer_float") || g.getExtension("EXT_color_buffer_half_float")
    );
    g.getExtension("OES_texture_float_linear");
    this.dot = this.prog(VS, FS);
    this.pk = this.prog(VS, PICK, "at3");
    this.spot = this.target(33, 33, true);
    this.tf = g.createTransformFeedback();
    this.tb = g.createBuffer();
    g.bindBuffer(g.TRANSFORM_FEEDBACK_BUFFER, this.tb);
    g.bufferData(g.TRANSFORM_FEEDBACK_BUFFER, 12, g.STREAM_READ);
    g.bindBuffer(g.TRANSFORM_FEEDBACK_BUFFER, null);
    this.down = this.prog(QUAD, DOWN);
    this.up = this.prog(QUAD, UP);
    this.fin = this.prog(QUAD, FINAL);
    // shuffled, so drawing fewer points thins every strand evenly
    const r = rng(9),
      d = new Float32Array((COUNT + this.grains) * 7),
      ix = Uint32Array.from({ length: COUNT }, (_, i) => i);
    for (let i = COUNT - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1)),
        t = ix[i];
      ix[i] = ix[j];
      ix[j] = t;
    }
    this.of = new Uint32Array(COUNT);
    this.at = new Uint32Array(COUNT);
    for (let i = 0; i < COUNT; i++) {
      const k = ix[i],
        s = Math.floor(k / PER);
      this.of[i] = k;
      this.at[k] = i;
      d.set([s / (STRANDS - 1), ((k % PER) + r()) / PER, r(), r(), r(), r(), HOLD[s]], i * 7);
    }
    for (let i = COUNT; i < COUNT + this.grains; i++) {
      const s = r();
      d.set([s, r(), r(), r(), r(), r(), 2 + HOLD[Math.round(s * (STRANDS - 1))]], i * 7);
    }
    this.d = d;
    this.va = g.createVertexArray();
    g.bindVertexArray(this.va);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW);
    g.enableVertexAttribArray(0);
    g.vertexAttribPointer(0, 2, g.FLOAT, false, 28, 0);
    g.enableVertexAttribArray(1);
    g.vertexAttribPointer(1, 4, g.FLOAT, false, 28, 8);
    g.enableVertexAttribArray(2);
    g.vertexAttribPointer(2, 1, g.FLOAT, false, 28, 24);
    g.bindVertexArray(null);
    this.no = g.createVertexArray();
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
  // draws shot number p (0 to 4, fractions are the move between two shots) at w x h css pixels
  draw(p, T, w, h, ptr = [0, 0], born = 1, sel, box) {
    const g = this.g;
    if (this.dead) return this.wake();
    if (!w || !h) return;
    const q =
        Math.min(
          Math.max(devicePixelRatio || 1, 1.5),
          Math.sqrt((w < 800 ? 2.6e6 : 8.3e6) / (w * h)),
        ) * LEVEL[this.level][0],
      X = Math.round(w * q),
      Y = Math.round(h * q);
    if (this.size !== X + "x" + Y) {
      this.size = X + "x" + Y;
      this.cv.width = X;
      this.cv.height = Y;
      for (const o of this.rt || []) {
        g.deleteTexture(o.t);
        g.deleteFramebuffer(o.f);
      }
      this.rt = [this.target(X, Y)];
      this.mips = Math.max(5, Math.round(Math.log2(Y / 21.5)));
      for (let i = 1; i <= this.mips; i++)
        this.rt.push(this.target(Math.max(2, X >> i), Math.max(2, Y >> i)));
    }
    const silk = p > 9,
      proof = p > 8 && !silk;
    const ask = box;
    p = silk ? 0 : clamp(p, 0, 4);
    const k = Math.min(3, Math.floor(p)),
      t = ease(k ? p - k : clamp((p - 0.22) / 0.78)),
      nar = clamp((1.15 - w / h) / 0.35),
      low = h < 520 && w > h,
      m = (n, i) => {
        const f = (A) =>
          i === undefined ? mix(A[k][n], A[k + 1][n], t) : mix(A[k][n][i], A[k + 1][n][i], t);
        return mix(f(W), f(NR), nar);
      },
      v3 = (n) => [m(n, 0), m(n, 1), m(n, 2)];
    const e = v3("e"),
      tg = v3("t"),
      sway = CALM() ? 0 : 1;
    e[0] += (ptr[0] * 0.9 + Math.sin(T * 0.11) * 0.5) * sway;
    e[1] += (ptr[1] * 0.5 + Math.sin(T * 0.083) * 0.22) * sway;

    if (silk) {
      e[0] = tg[0] = tg[2] = 0;
      e[1] = tg[1] = ask[3];
      e[2] = 12.5;
    }
    let v = silk ? 0.72 : m("v"),
      f = m("f"),
      a = m("a"),
      sx = silk ? 0 : low ? 0.45 : m("s", 0),
      sy = silk ? 0 : low ? -0.62 * clamp(p - 3) - 0.5 * clamp(1 - Math.abs(p - 1)) : m("s", 1);
    const z = sel && sel.pos ? sel.zoom : 0;
    let far = 0;
    if (z > 0.0005) {
      const P = sel.pos,
        off = sub(e, P),
        D = Math.hypot(...off),
        d = Math.exp(mix(Math.log(D), Math.log((0.01215 * sel.r) / 0.16), z)),
        ahead = sub(tg, e),
        A = Math.hypot(...ahead),
        turn = ease(clamp(z));
      far = D; // straight down the line from the camera to the point, at an even rate, turning to face it
      for (let i = 0; i < 3; i++) {
        e[i] = P[i] + (off[i] / D) * d;
        tg[i] = e[i] + mix(ahead[i] / A, -off[i] / D, turn);
      }
      v = mix(v, 0.74, z);
      f = mix(f, d, ease(clamp(z * 3)));
      a = mix(a, 0.02, z);
      sx = mix(sx, sel.under ? 0 : 0.34, turn);
      sy = mix(sy, sel.under ? 0.42 : 0, turn);
    }
    this.loose = Math.round(this.grains * LEVEL[this.level][1]);
    const dir = this.dot,
      vp = viewProj(e, tg, v, w / h, sx, sy),
      on = sel && sel.id >= 0;
    const feed = (this.feed = (u, pick) => {
      g.uniformMatrix4fv(u.vp, false, vp);
      g.uniform1f(u.T, T);
      g.uniform3f(u.eye, e[0], e[1], e[2]);
      g.uniform1f(u.shot, silk ? 10 : proof ? 9 : p);
      g.uniform4f(u.sel, on ? sel.s : -9, on ? sel.id : -9, on ? sel.on : 0, z);
      g.uniform1f(u.pick, pick);
      g.uniform1f(u.far, far);
      g.uniform1f(u.under, proof || silk ? ask[2] : sel && sel.under ? 1 : 0);
      if (box) g.uniform2f(u.box, box[0], box[1]);
      g.uniform1f(u.px, Math.min(Y, X * 1.1));
      g.uniform1f(
        u.gain,
        (this.half ? 1 : 0.5) *
          0.3 *
          (this.grains ? COUNT / (COUNT * 0.55 + this.loose * 0.5 * 0.55) : COUNT / this.n) *
          ((h * 1.6) / 1100) ** 1.1 *
          (q / 1.6) ** 2,
      );
      g.uniform4f(u.lens, f, a, low ? 1 : 1 - nar, born);
    });
    this.now = [X, Y, q];
    g.bindFramebuffer(g.FRAMEBUFFER, this.rt[0].f);
    g.viewport(0, 0, X, Y);
    g.clearColor(0, 0, 0, 1);
    g.clear(g.COLOR_BUFFER_BIT);
    g.useProgram(dir.p);
    g.bindVertexArray(this.va);
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE);
    feed(dir.u, 0);
    g.drawArrays(g.POINTS, 0, this.n);
    if (this.loose) g.drawArrays(g.POINTS, COUNT, this.loose);
    if (on && sel.id >= (sel.id < COUNT ? this.n : COUNT + this.loose))
      g.drawArrays(g.POINTS, sel.id, 1);
    g.bindVertexArray(this.no);
    const pass = (pr, src, dst, sx, sy) => {
      g.useProgram(pr.p);
      g.bindFramebuffer(g.FRAMEBUFFER, dst.f);
      g.viewport(0, 0, dst.w, dst.h);
      g.activeTexture(g.TEXTURE0);
      g.bindTexture(g.TEXTURE_2D, src.t);
      g.uniform1i(pr.u.t, 0);
      g.uniform2f(pr.u.s, sx, sy);
      g.drawArrays(g.TRIANGLES, 0, 3);
    };
    g.disable(g.BLEND);
    for (let i = 1; i <= this.mips; i++)
      pass(
        this.down,
        this.rt[i - 1],
        this.rt[i],
        (0.5 / this.rt[i - 1].w) * 2,
        (0.5 / this.rt[i - 1].h) * 2,
      );
    g.enable(g.BLEND);
    for (let i = this.mips; i > 1; i--)
      pass(this.up, this.rt[i], this.rt[i - 1], 0.5 / this.rt[i].w, 0.5 / this.rt[i].h);
    g.disable(g.BLEND);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.viewport(0, 0, X, Y);
    g.useProgram(this.fin.p);
    const fu = this.fin.u;
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, this.rt[0].t);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(g.TEXTURE_2D, this.rt[1].t);
    g.uniform1i(fu.t, 0);
    g.uniform1i(fu.b, 1);
    g.uniform1f(fu.T, T);
    g.uniform1f(fu.glow, (proof ? 0.6 : m("g")) * 0.16);
    g.uniform1f(fu.asp, w / h);
    g.uniform3f(fu.back, 0.0016, 0.0062, 0.005);
    g.drawArrays(g.TRIANGLES, 0, 3);
    return !g.isContextLost();
  }
  // which point is under (x, y)? Draws ids into a 33 px window around the cursor; -1 when there is none
  pick(x, y) {
    const g = this.g;
    if (!g || this.dead || !this.feed) return -1;
    const [X, Y, q] = this.now,
      R = 16,
      b = new Uint8Array(33 * 33 * 4);
    g.bindFramebuffer(g.FRAMEBUFFER, this.spot.f);
    g.viewport(R - Math.round(x * q), R - Math.round(Y - y * q), X, Y);
    g.disable(g.BLEND);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT);
    g.useProgram(this.pk.p);
    this.feed(this.pk.u, 1);
    g.bindVertexArray(this.va);
    g.drawArrays(g.POINTS, 0, this.n);
    if (this.loose) g.drawArrays(g.POINTS, COUNT, this.loose);
    g.bindVertexArray(null);
    g.readPixels(0, 0, 33, 33, g.RGBA, g.UNSIGNED_BYTE, b);
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    let best = -1,
      far = 260;
    for (let i = 0; i < 33 * 33; i++)
      if (b[i * 4 + 3]) {
        const d = ((i % 33) - R) ** 2 + (Math.floor(i / 33) - R) ** 2;
        if (d < far) {
          far = d;
          best = b[i * 4] + b[i * 4 + 1] * 256 + b[i * 4 + 2] * 65536 - 1;
        }
      }
    return best;
  }
  // the thread and place of any point, as thread * PER + place; a loose grain takes the thread it lies next to
  key(id) {
    return id < COUNT
      ? this.of[id]
      : Math.round(this.d[id * 7] * (STRANDS - 1)) * PER +
          Math.min(PER - 1, Math.floor(this.d[id * 7 + 1] * PER));
  }
  girth(id) {
    return 0.75 + 0.5 * this.d[id * 7 + 3];
  } // how large one grain is, next to the others
  // where one point is at moment T of scene p
  where(id, p, T) {
    const g = this.g;
    if (!g || this.dead || !this.feed) return null;
    const o = new Float32Array(3);
    g.useProgram(this.pk.p);
    this.feed(this.pk.u, 0);
    g.uniform1f(this.pk.u.shot, p);
    g.uniform1f(this.pk.u.T, T);
    g.bindVertexArray(this.va);
    g.bindTransformFeedback(g.TRANSFORM_FEEDBACK, this.tf);
    g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER, 0, this.tb);
    g.enable(g.RASTERIZER_DISCARD);
    g.beginTransformFeedback(g.POINTS);
    g.drawArrays(g.POINTS, id, 1);
    g.endTransformFeedback();
    g.disable(g.RASTERIZER_DISCARD);
    g.getBufferSubData(g.TRANSFORM_FEEDBACK_BUFFER, 0, o);
    g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER, 0, null);
    g.bindTransformFeedback(g.TRANSFORM_FEEDBACK, null);
    g.bindVertexArray(null);
    return [...o];
  }
  // step down if the machine cannot keep up; step back if that did not help, since the screen itself may run at 30 Hz
  pace(dt) {
    this.crawl = smooth(this.crawl, dt);
    if (this.crawl > TOO_SLOW) {
      if (this.level > 2) return giveUp(this);
      this.set(3);
      this.crawl = 0;
      this.done = true;
      return;
    }
    if (dt > 0.1 || this.done) return;
    this.slow = this.slow * 0.92 + dt * 0.08;
    this.wait = (this.wait || 0) + 1;
    if (this.wait < 45) return;
    this.wait = 0;
    if (this.was && this.slow > this.was * 0.92) {
      this.set(this.level - 1);
      this.done = true;
      return;
    }
    if (this.slow > 0.024 && this.level < 3) {
      this.was = this.slow;
      this.set(this.level + 1);
    } else this.was = 0;
  }
  set(l) {
    this.level = l;
    if (!this.grains) this.n = Math.round(COUNT * [1, 0.7, 0.5, 0.35][l]);
  }
}
// what one point of light stands for in each scene
const ATOM = [
  {
    a: "One trading day",
    c: "One stock on one day. Its name is never shown.",
    n: "Next: one feature",
  },
  { a: "One feature", c: "One fact about that stock.", n: "Next: one rank" },
  { a: "One rank", c: "Where a model places that stock.", n: "Next: one score" },
  { a: "One score", c: "How close a model came to the market.", n: "Next: the signal" },
  { a: "One model that held", c: "It is now part of the signal.", n: "" },
];

export class SignalFilm extends Component {
  constructor(props) {
    super(props);
    this.state = { k: 0, still: false, tip: null, card: null };
    this.st = [];
    this.sel = { id: -1, s: 0, on: 0, zoom: 0, v: 0, pid: -1, pos: null, r: 1, go: 1 };
  }
  componentDidMount() {
    this.ptr = [0, 0];
    this.goal = [0, 0];
    this.p = 0;
    this.T = 20;
    this.born = 0;
    this.last = 0;
    this.start();
    this.rs = () => {
      const still = false;
      if (still !== this.state.still) this.setState({ still });
    };
    addEventListener("resize", this.rs);
    this.mv = (e) => {
      this.goal = [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
      this.cur = e.pointerType === "mouse" && e.target === this.c ? [e.clientX, e.clientY] : null;
      this.dirty = 1;
    };
    addEventListener("pointermove", this.mv, { passive: true });
    this.key = (e) => {
      if (e.key === "Escape" && this.state.card) this.shut();
    };
    addEventListener("keydown", this.key);
    this.io = new IntersectionObserver((x) => {
      this.on = x[x.length - 1].isIntersecting;
      if (this.on && !this.raf) this.raf = requestAnimationFrame(this.tick);
    });
    this.io.observe(this.s);
  }
  componentDidUpdate(a, b) {
    if (b && b.still !== this.state.still) this.start();
  }
  componentWillUnmount() {
    this.gone = 1;
    this.film.free();
    cancelAnimationFrame(this.raf);
    this.io.disconnect();
    removeEventListener("resize", this.rs);
    removeEventListener("pointermove", this.mv);
    removeEventListener("keydown", this.key);
  }
  // the point under the cursor, as a number k = thread * PER + place
  probe(x, y) {
    const i = Math.round(this.p);
    if (Math.abs(this.p - i) > 0.12 || this.born < 0.9) return null;
    const B = this.c.getBoundingClientRect(),
      id = this.film.pick(x - B.left, y - B.top);
    return id < 0 ? null : { i, id, k: this.film.key(id) };
  }
  hover(x, y) {
    const h = this.probe(x, y),
      B = this.c.getBoundingClientRect();
    if (!h) {
      this.aim = 0;
      if (this.state.tip) this.setState({ tip: null });
      this.c.style.cursor = "";
      return;
    }
    this.c.style.cursor = "pointer";
    this.aim = 1;
    this.mark(h.id);
    const A = ATOM[h.i],
      X = x - B.left,
      Y = y - B.top,
      R = X > B.width - 450;
    this.setState({
      tip: {
        a: A.a,
        cls: "at",
        at: {
          left: X + "px",
          top: Math.max(60, Math.min(B.height - 60, Y)) + "px",
          transform: "translate(" + (R ? "calc(-100% - 22px)" : "22px") + ",-50%)",
        },
      },
    });
  }
  mark(id) {
    Object.assign(this.sel, { id, s: Math.floor(this.film.key(id) / PER) });
  }
  // fly to one point, the very one that was clicked. The scene stops as it is; with move, it first changes to scene i around the point
  fly(i, id, move) {
    const k = this.film.key(id);
    this.to = { i, id, move };
    this.v0 = null;
    this.cur = null;
    this.setState({ card: { i, k }, tip: null });
  }
  shut() {
    this.to = null;
    this.aim = 0;
    this.setState({ card: null });
  }
  jump(i, behavior) {
    const A = this.s.getBoundingClientRect(),
      run = A.height - this.s.firstElementChild.getBoundingClientRect().height;
    let sc = this.s.parentElement;
    while (
      sc &&
      !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))
    )
      sc = sc.parentElement;
    (sc || window).scrollBy({
      top: A.top - (sc ? sc.getBoundingClientRect().top : 0) + (run * (i ? i + 0.12 : 0)) / 4.5,
      behavior,
    });
  }

  start() {
    this.film?.free();
    this.film = new Film(
      this.state.still ? document.createElement("canvas") : this.c,
      innerWidth < 800 ? 180000 : 480000,
    );
    this.turn = 0;
    this.seen = 0;
  }
  tick = (now) => {
    this.raf = 0;
    if (!this.on || this.gone) return;
    const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016),
      calm = CALM();
    if (!this.state.still && !calm && !this.film.dead) this.film.pace((now - this.last) / 1000);
    this.last = now;
    if (!calm) this.T += dt;
    if (this.state.still) {
      // one renderer paints the five panels in turn
      if (!calm || this.seen < 5) {
        const i = this.turn++ % 5,
          c = this.st[i],
          w = c && c.clientWidth,
          h = c && c.clientHeight;
        if (w && this.film.draw(i, this.T, w, h)) {
          const o = this.film.cv;
          if (c.width !== o.width) {
            c.width = o.width;
            c.height = o.height;
          }
          c.getContext("2d").drawImage(o, 0, 0);
          this.seen++;
        }
      }
    } else {
      const A = this.s.getBoundingClientRect(),
        B = this.s.firstElementChild.getBoundingClientRect(),
        run = A.height - B.height,
        v = run > 0 ? clamp((B.top - A.top) / run) * 4.5 : 0,
        i = Math.min(4, Math.floor(v)),
        f = v - i,
        page = i >= 4 ? 4 : i + (i ? clamp((f - 0.32) / 0.68) : clamp((f - 0.06) / 0.94)),
        S = this.sel,
        to = this.to;
      S.under = B.width <= 900 && !(B.height <= 520 && B.width > B.height);
      if (to) {
        if (this.v0 === null) this.v0 = v;
        else if (Math.abs(v - this.v0) > 0.1) this.shut();
      }
      // one camera move, on one point. The scene stands still for it; when the visitor goes on to the next scene, the camera stays with the same point while the shape changes around it
      const held = to || S.zoom > 0;
      if (held && !calm) this.T -= dt; // time stands still, so the point is exactly where it was clicked
      if (to && S.pid !== to.id && (to.move || S.zoom < 0.004)) {
        S.go = S.pid < 0 ? 1 : 0;
        S.from = [S.pos, S.r];
        this.mark((S.pid = to.id));
        S.r = this.film.girth(to.id);
        S.pos = this.film.where(to.id, this.p, this.T);
        if (!S.go) [S.pos, S.r] = S.from;
      } // a model that did not hold: the camera glides to the nearest one that did
      const same = to && S.pid === to.id,
        goal = to && to.move ? to.i : page,
        off = same && to.move ? Math.max(Math.abs(this.p - to.i), 1 - S.go) : 0;
      if (same && S.go < 1) S.go = calm ? 1 : Math.min(1, S.go + dt / 2);
      if (!held || off) {
        this.p = calm ? Math.round(goal) : mix(this.p, goal, 1 - Math.exp(-dt * (off ? 2.2 : 6)));
        if (off && Math.abs(this.p - goal) < 0.002) this.p = goal;
        if (off) {
          S.pos = this.film.where(to.id, this.p, this.T);
          S.r = this.film.girth(to.id);
          if (S.go < 1) {
            const g = ease(S.go);
            S.pos = S.pos.map((x, j) => mix(S.from[0][j], x, g));
            S.r = mix(S.from[1], S.r, g);
          }
        }
      }
      if (!held) this.ptr = this.ptr.map((x, j) => mix(x, this.goal[j], 1 - Math.exp(-dt * 2.5)));
      this.born = calm ? 1 : Math.min(1, this.born + dt / 2.6);
      const aim = same ? (off > 0.3 ? 0.5 : 1) : 0,
        w = aim > S.zoom ? 2.1 : 4.2;
      if (calm) {
        S.zoom = aim;
        S.v = 0;
      } else
        for (let n = 0; n < 4; n++) {
          S.v += ((w * w * (aim - S.zoom) - 2 * w * S.v) * dt) / 4;
          S.zoom += (S.v * dt) / 4;
        } // a spring with no overshoot, so the speed never jumps
      if (!to && S.zoom < 0.002) {
        S.zoom = S.v = 0;
        S.pid = -1;
      }
      S.on = mix(S.on, held || this.aim ? 1 : 0, calm ? 1 : 1 - Math.exp(-dt * 9));
      this.film.draw(this.p, this.T, B.width, B.height, this.ptr, this.born, S);
      if (
        !this.to &&
        S.zoom < 0.05 &&
        now - (this.looked || 0) > 90 &&
        (this.dirty || Math.abs(page - this.page0) > 0.002)
      ) {
        this.looked = now;
        this.dirty = 0;
        if (this.cur) this.hover(...this.cur);
        else if (this.aim) {
          this.aim = 0;
          this.setState({ tip: null });
        }
      }
      this.page0 = page;
      const near = Math.round(goal),
        k = Math.abs(goal - near) < 0.22 ? near : -1;
      if (k !== this.state.k) this.setState({ k });
    }
    this.raf = requestAnimationFrame(this.tick);
  };
  renderVals() {
    const { k, still, card, tip } = this.state,
      A = card && ATOM[card.i],
      o = {
        tip: still ? null : tip,
        card: A && { ...A, end: A.n ? "" : "yes" },
        nb: (el) => {
          this.nx = el;
        },
        cb: (el) => {
          this.cl = el;
        },
        close: () => this.shut(),
        next: () => {
          const i = card.i + 1;
          let s = Math.floor(card.k / PER);
          if (i > 2 && !HOLD[s])
            for (let d = 1; d < STRANDS; d++) {
              if (HOLD[s + d]) {
                s += d;
                break;
              }
              if (HOLD[s - d]) {
                s -= d;
                break;
              }
            }
          this.jump(i, "auto");
          this.fly(
            i,
            i > 2 && (this.sel.id >= COUNT || s !== Math.floor(card.k / PER))
              ? this.film.at[s * PER + (card.k % PER)]
              : this.sel.id,
            true,
          );
          if (i === 4) setTimeout(() => this.cl?.focus({ preventScroll: true }), 60);
        },
        still,
        live: !still,
        cls: "fm" + (still ? " still" : ""),
        sec: (el) => {
          this.s = el;
        },
        cv: (el) => {
          if (el) {
            this.c = el;
            el.onclick = (e) => {
              if (this.state.card) return this.shut();
              if (this.sel.zoom > 0.05) return;
              const i = Math.round(this.p),
                h = this.state.tip ? { i, id: this.sel.id } : this.probe(e.clientX, e.clientY);
              if (h) this.fly(h.i, h.id);
            };
          }
        },
      };
    for (let i = 0; i < 5; i++) {
      o["x" + i] = i === k && !card ? "now" : "";
      o["s" + i] = (el) => {
        this.st[i] = el;
      };
    }
    return o;
  }
  render() {
    const v = this.renderVals();
    return (
      <div className="q">
        <section className={v.cls} ref={v.sec}>
          <div className="fp">
            <canvas
              ref={v.cv}
              role="img"
              aria-label="Thousands of points of light move from noise into order, and then into one bright line."
            ></canvas>
            <div className={`in fx x0 ${v.x0}`}>
              <h1 className="t0">We look for the signal in Indian markets.</h1>
              <p className="lede">
                An open research tournament for Indian equities, scored by the market itself.
              </p>
              <div className="acts">
                <a className="btn w" href="https://platform.indiquantresearch.in/register">
                  Become a contributor
                </a>
                <a className="btn g" href="/how-it-works/">
                  How scoring works
                </a>
              </div>
            </div>
            <div className={`in fx x1 ${v.x1}`}>
              <h2 className="t0">Hundreds of stocks. No names.</h2>
              <p className="lede">
                Each thread of light is one stock. Its identity is removed; only its behaviour is
                left.
              </p>
            </div>
            <div className={`in fx x2 ${v.x2}`}>
              <h2 className="t0">Put them in order.</h2>
              <p className="lede">
                That is the whole task. A model ranks every stock, from weakest to strongest.
              </p>
            </div>
            <div className={`in fx x3 ${v.x3}`}>
              <h2 className="t0">Then the market decides.</h2>
              <p className="lede">
                Twenty sessions later, real returns score every model. Now each thread is a model,
                and few hold.
              </p>
            </div>
            <div className={`in fx x4 ${v.x4}`}>
              <h2 className="t0">What remains is the signal.</h2>
              <p className="lede">The models that last are combined into one.</p>
              <div className="acts">
                <a className="btn w" href="https://platform.indiquantresearch.in/register">
                  Become a contributor
                </a>
              </div>
            </div>
            {v.tip ? (
              <>
                <div className={v.tip.cls} style={css(v.tip.at)} aria-hidden="true">
                  <b>{v.tip.a}</b>
                </div>
              </>
            ) : null}
            {v.card ? (
              <>
                <div className="ac" role="dialog" aria-label={v.card.a}>
                  <div aria-live="polite">
                    <h2>{v.card.a}</h2>
                    <p>{v.card.c}</p>
                  </div>
                  <div className="ab">
                    {v.card.n ? (
                      <>
                        <button type="button" className="btn w" ref={v.nb} onClick={v.next}>
                          {v.card.n}
                        </button>
                      </>
                    ) : null}
                    {v.card.end ? (
                      <>
                        <a className="btn w" href="https://platform.indiquantresearch.in/register">
                          Become a contributor
                        </a>
                      </>
                    ) : null}
                    <button type="button" className="btn g" ref={v.cb} onClick={v.close}>
                      Close
                    </button>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </section>
      </div>
    );
  }
}
