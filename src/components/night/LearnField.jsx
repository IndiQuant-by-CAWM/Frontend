import { Component } from "react";
import { NAMES, SLOPE } from "./learnDemo";
import { land } from "./land";
import { TOO_SLOW, giveUp, openGl, smooth } from "./gl";

// One field of light. Each shape is the idea it stands beside, drawn from the same grains. A page compiles only the
// shapes it shows, because long shaders are slow to start on some computers.
const SHAPES = {
  // loose cloth
  0: `float z = (s-.5)*2.6; au = .5+.5*sin(X*.9+z*1.7+.6); return vec3(X, .30*sin(X*1.25+z*1.2+T*.14)+.15*sin(X*2.7-z*1.9+T*.1)-z*.40, z*.75)+j;`,
  // rounds adding up to a record
  1: `float t = clamp((X+1.25)/2.9,0.,1.), a = .72/sqrt(1.+60.*t*t*t), an = h.x*6.2831853+X*.35+T*.02, rr = (abs(n)*.62+.10)*a*(1.+.35*sin(X*4.+h.y*50.)+.25*sin(X*9.3+h.z*50.)); au = smoothstep(.25,.8,t); lu = .55+1.1*t*t; return vec3(X, cos(an)*rr, sin(an)*rr*1.3)+j;`,
  // what a feature explains and what is left over (prm: how much is taken out)
  2: `float line = step(r.z, .30), keep = 1.-prm; vec2 e = texelFetch(nm, ivec2(int(rnd(uint(gl_VertexID),31u).x*499.99),0),0).xy; float up = pow(r.x,.7);    au = line; lu = mix(.5+1.4*smoothstep(.8,1.,up), .85, line); return mix(vec3(e.x, keep*${SLOPE}*e.x+e.y*up, 0.), vec3(X, keep*${SLOPE}*X+(r.y-.5)*.03*(1.+2.*r.x), 0.), line)+j;`,
  // your model and everyone else's
  3: `bool mine = id < 58u; float la = mine ? (float(id)+.5)/58. : (float(id)-57.5)/102., sy = la*2.-1., cy = sqrt(1.-sy*sy), th = u*6.2831853+T*(mine?.06:-.035); vec3 q0 = vec3(cy*cos(th), sy, cy*sin(th)); float R = mine ? .43 : .64, deep = k3in(r.z); vec3 C1 = vec3(-.16,-.08,0.), C = mine ? vec3(.50,.17,.05) : C1; vec3 p = C+q0*R*deep; float ins = 1.-smoothstep(.60,.66,length((p-C1)*vec3(1.,1.,.35))); au = mine ? mix(1.,.55,ins) : 0.; lu = (mine ? mix(2.7,.55,ins) : .95)*mix(.55,1.,deep*deep); return p+j;`,
  // yesterday's order and today's
  4: `int b = int(s*7.); float w = fract(s*7.)-.5, t = smoothstep(-.42,.62,X+w*.06), to = float(PERM[b]), y = mix(float(b),to,t), tw = X*1.6+float(b)*1.3+T*.08; au = clamp(abs(to-float(b))/3.,0.,1.); lu = .7+.55*au; return vec3(X, (y-3.)*.205+w*.125*(.45+.55*abs(cos(tw))), w*.35*sin(tw)+sin(t*3.14159)*(to-float(b))*.09)+j;`,
  // the weight on each rank
  5: `vec3 c = rnd(uint(gl_VertexID),41u); float cl = floor(c.x*35.), g = (cl/34.*2.-1.)*2.4, tall = pow(abs(g),1.5)/3.718, row = floor(c.y*7.), H = .05+1.02*tall, cap = step(c.z,.16); au = smoothstep(.22,.95,tall); lu = mix(.35+.75*r.x*r.x, 2.1, cap)*(.55+.75*tall)*mix(.55,1.,row/6.); float zz = (row/6.-.5)*1.5+(r.z-.5)*.13; return vec3(cl/34.*2.-1.+(r.y-.5)*.034, -.50+H*mix(r.x,1.,cap)-zz*.24, zz);`,
  // a calm day inside a wild one
  6: `vec3 c = rnd(uint(rnd(uint(gl_VertexID),43u).x*620.),47u), d2 = rnd(uint(rnd(uint(gl_VertexID),43u).x*620.),53u); float core = step(r.z,.34), sy = c.x*2.-1., cy = sqrt(1.-sy*sy), th = c.y*6.2831853+T*.03, far = .30+.27*abs(gs(d2)), rad = core > .5 ? .20*pow(r.x,.4) : mix(.20,far*(1.+.07*sin(T*.7+c.z*6.)),pow(r.x,.75)); if (core > .5) { sy = r.y*2.-1.; cy = sqrt(1.-sy*sy); th = u*6.2831853; } au = core > .5 ? 0. : smoothstep(.2,.55,rad); lu = core > .5 ? .55 : .45+2.4*smoothstep(.86,1.,r.x); return vec3(cy*cos(th),sy,cy*sin(th))*rad+j*.5;`,
  // models moving together (prm: yours leaves)
  7: `float mine = step(h.x,.16), away = smoothstep(-.2,1.9,X)*prm; au = mine; lu = mix(.75,1.7,mine); return vec3(X, -.04+n*.17*(1.-.5*mine)+.13*sin(X*1.7+T*.12+n*.3)+mine*away*.7, (h.y-.5)*.6)+j;`,
  // what is left over, alone
  8: `vec2 e = texelFetch(nm, ivec2(int(rnd(uint(gl_VertexID),31u).x*499.99),0),0).xy; float up = pow(r.x,.7); au = 0.; lu = .7+1.8*smoothstep(.8,1.,up); return vec3(e.x, e.y*up*1.25, 0.)+j;`,
  // what is lost and kept as the shared part is removed
  9: `bool sh = id < 80u; float c = clamp((X+1.)/2.5,0.,1.), a = (1.-c)*.192, b = .2245, v = sh ? a/sqrt(a*a+b*b) : ((1.-c)*.192*.192+b*b)/(sqrt(a*a+b*b)*sqrt(.192*.192+b*b)); au = sh ? 1. : 0.; lu = 1.15; return vec3(X, v*1.1-.5+n*.017+.012*sin(X*6.+h.y*20.+T*.2), (h.z-.5)*.3)+j;`,
  // luck around a real score (prm: how wide)
  10: `float core = step(h.x,.18); au = core; lu = mix(.7,1.25,core); float y = core > .5 ? n*.012 : n*.24*prm*(1.+.3*sin(X*3.+h.y*40.+T*.15)); return vec3(X, y, (h.z-.5)*.5)+j;`,
  // one share and three shares
  11: `bool one = id < 40u; float q0 = one ? (float(id)+.5)/40. : (float(id)-39.5)/120.; au = one ? 0. : 1.; return vec3(X, (one ? .46 : -.14)+(q0*2.-1.)*(one ? .075 : .225)*(1.+.12*cos(X*1.6+T*.1))+.05*sin(X*1.3+T*.08), (h.z-.5)*.3)+j;`,
  // twenty sessions, then the score
  12: `float c = floor(rnd(uint(gl_VertexID),41u).x*20.), last = step(18.5,c); au = last; lu = mix(.30+.6*c/19., 2., last); return vec3(c/19.*2.-1.+(r.y-.5)*.04, (r.x-.5)*mix(.8,1.,last), (r.z-.5)*.05);`,
  // shape 3 (prm: how much of yours is inside theirs)
  13: `bool mine = id < 58u; float la = mine ? (float(id)+.5)/58. : (float(id)-57.5)/102., sy = la*2.-1., cy = sqrt(1.-sy*sy), th = u*6.2831853+T*(mine?.06:-.035); vec3 q0 = vec3(cy*cos(th), sy, cy*sin(th)); float R = mine ? .43 : .64, deep = k3in(r.z); vec3 C1 = vec3(-.16,-.08,0.), C = mine ? C1+vec3(.936,.355,.07)*1.2*(1.-prm) : C1; vec3 p = C+q0*R*deep; float ins = 1.-smoothstep(.60,.66,length((p-C1)*vec3(1.,1.,.35))); au = mine ? mix(1.,.55,ins) : 0.; lu = (mine ? mix(2.7,.55,ins) : .95)*mix(.55,1.,deep*deep); return p+j;`,
  // yesterday's order becoming today's (prm: weight on today)
  14: `float y0 = s*2.-1., nn = clamp(y0*.55+n*.40,-1.15,1.15), w = mix(y0,nn,prm)/sqrt((1.-prm)*(1.-prm)+prm*prm+1.6*prm*(1.-prm)), t = smoothstep(-.75,.75,X+(h.x-.5)*.3); au = clamp(abs(w-y0)*2.2,0.,1.); lu = .75+.5*au; return vec3(X, mix(y0,w,t)*.52, sin(t*3.14159)*(h.y-.5)*.5)+j;`,
  // two rounds a day apart
  15: `float now = step(.5,r.z), c = floor(rnd(uint(gl_VertexID),41u).x*20.)+now, odd = now > .5 ? step(19.5,c) : 1.-step(.5,c); au = odd; lu = mix(.62,1.7,odd); return vec3(c/20.*2.-1.+(r.y-.5)*.075, (now > .5 ? -.19 : .19)+(r.x-.5)*.27, 0.);`,
  // shape 5 with one name lit (prm: middle to top)
  16: `vec3 c = rnd(uint(gl_VertexID),41u); float cl = floor(c.x*35.), g = (cl/34.*2.-1.)*2.4, tall = pow(abs(g),1.5)/3.718, row = floor(c.y*7.), H = .05+1.02*tall, cap = step(c.z,.16); au = smoothstep(.22,.95,tall); lu = mix(.35+.75*r.x*r.x, 2.1, cap)*(.55+.75*tall)*mix(.55,1.,row/6.); float zz = (row/6.-.5)*1.5+(r.z-.5)*.13; float here = 1.-step(.5,abs(cl-floor(17.5+prm*17.))); lu *= mix(.42,3.2,here); au = mix(au*.35,1.,here); return vec3(cl/34.*2.-1.+(r.y-.5)*.034, -.50+H*mix(r.x,1.,cap)-zz*.24, zz);`,
  // nothing but order
  17: `vec3 c3 = rnd(uint(gl_VertexID),41u); float c = floor(c3.x*24.), H = .10+.98*c/23., cap = step(c3.z,.16); au = c/23.; lu = mix(.35+.75*r.x*r.x,2.1,cap); return vec3(c/23.*2.-1.+(r.y-.5)*.058, -.52+H*mix(r.x,1.,cap), (r.z-.5)*.05);`,
  // shape 5 with two bold calls gone wrong
  18: `vec3 c = rnd(uint(gl_VertexID),41u); float cl = floor(c.x*35.), g = (cl/34.*2.-1.)*2.4, tall = pow(abs(g),1.5)/3.718, row = floor(c.y*7.), H = .05+1.02*tall, cap = step(c.z,.16); au = abs(cl-31.)<.5||abs(cl-1.)<.5 ? 1. : 0.; lu = mix(.35+.75*r.x*r.x, 2.1, cap)*(.55+.75*tall)*mix(.55,1.,row/6.); float zz = (row/6.-.5)*1.5+(r.z-.5)*.13; return vec3(cl/34.*2.-1.+(r.y-.5)*.034, (abs(cl-31.)<.5||abs(cl-1.)<.5?-1.:1.)*H*.46*mix(r.x,1.,cap)-zz*.24, zz);`,
  // strongest calls spread over seven sectors
  19: `float c = floor(rnd(uint(gl_VertexID),41u).x*7.), v = r.x*2.-1., tip = smoothstep(.74,.88,abs(v)); au = tip; lu = mix(.42,2.2,tip); float a = r.z*6.2831853+T*.05; return vec3(c/6.*2.-1.+cos(a)*.085, v*.6, sin(a)*.085);`,
  // shape 6 (prm: how far stocks scatter)
  20: `vec3 c = rnd(uint(rnd(uint(gl_VertexID),43u).x*620.),47u), d2 = rnd(uint(rnd(uint(gl_VertexID),43u).x*620.),53u); float core = step(r.z,.34), sy = c.x*2.-1., cy = sqrt(1.-sy*sy), th = c.y*6.2831853+T*.03, far = .21+(.06+.33*prm)*(.35+abs(gs(d2))), rad = core > .5 ? .20*pow(r.x,.4) : mix(.20,far*(1.+.07*sin(T*.7+c.z*6.)),pow(r.x,.75)); if (core > .5) { sy = r.y*2.-1.; cy = sqrt(1.-sy*sy); th = u*6.2831853; } au = core > .5 ? 0. : smoothstep(.2,.55,rad); lu = core > .5 ? .55 : .45+2.4*smoothstep(.86,1.,r.x); return vec3(cy*cos(th),sy,cy*sin(th))*rad+j*.5;`,
  // shape 1, seen from the start
  21: `float t = clamp((1.25-X)/2.9,0.,1.), a = .72/sqrt(1.+60.*t*t*t), an = h.x*6.2831853+X*.35+T*.02, rr = (abs(n)*.62+.10)*a*(1.+.35*sin(X*4.+h.y*50.)+.25*sin(X*9.3+h.z*50.)); au = smoothstep(.25,.8,t); lu = .55+1.1*t*t; return vec3(X, cos(an)*rr, sin(an)*rr*1.3)+j;`,
  // the same result on few rounds and on many
  22: `vec3 c3 = rnd(uint(gl_VertexID),41u); float c = floor(c3.x*3.), b = c < .5 ? .17 : c < 1.5 ? .066 : .03, cap = step(c3.z,.34); au = c*.5; lu = mix(.4+.5*r.x,1.25,cap); return vec3((c-1.)*.72+(r.y-.5)*.3, -.55+(cap > .5 ? .95+gs(rnd(uint(gl_VertexID),67u))*b : .9*r.x), (r.z-.5)*.08);`,
  // a steady feature and one that flips
  23: `bool flip = id < 80u; au = flip ? 1. : 0.; lu = 1.15; return vec3(X, (flip ? .62-1.15*smoothstep(-.25,.6,X) : .20+.03*sin(X*2.+T*.1))+n*.017+.012*sin(X*6.+h.y*20.+T*.2), (h.z-.5)*.3)+j;`,
  // the globe, India lit (prm: closing in on India)
  24: `bool near = h.y < .5; vec3 q0; float on = 0.; const vec2 IN = vec2(1.379,.358); for (int i = 0; i < 9 && on < .5; i++) { vec3 c = rnd(id*7919u+uint(gl_VertexID), 61u+uint(i)); vec2 ll; if (near) { float a = sqrt(-2.*log(max(c.x,1e-4)))*.15, b = 6.2831853*c.y; ll = IN+vec2(cos(b)/cos(IN.y), sin(b))*a; } else ll = vec2(c.x*6.2831853-3.1415927, asin(c.y*2.-1.)); on = step(.5, textureLod(earth, vec2(ll.x/6.2831853+.5, .5-ll.y/3.1415927), 0.).r); q0 = vec3(cos(ll.y)*sin(ll.x), sin(ll.y), cos(ll.y)*cos(ll.x)); } float sea = 1.-on; vec3 ci = vec3(cos(IN.y)*sin(IN.x), sin(IN.y), cos(IN.y)*cos(IN.x)); float away = acos(clamp(dot(q0,ci),-1.,1.)); au = on*exp(-pow(away/.185,3.2)); float z = prm*prm*(3.-2.*prm), la = -IN.x+(1.-z)*(.24+.16*sin(T*.05)), ti = IN.y*mix(.75,1.,z); q0.xz = vec2(q0.x*cos(la)+q0.z*sin(la), q0.z*cos(la)-q0.x*sin(la)); q0.yz = vec2(q0.y*cos(ti)-q0.z*sin(ti), q0.z*cos(ti)+q0.y*sin(ti)); float R = .98*pow(3.9,z), rim = pow(1.-abs(q0.z),2.5); lu = q0.z > 0. ? mix(on*(.75+.5*r.x), .10+.55*rim, sea)*(near ? mix(.15, 1.25, z) : 1.) : .05*(1.-z); lu *= mix(1., mix(.5,1.6,au), on); return vec3(q0.xy*R, q0.z*R-R*z)+j*.5;`,
  // many models becoming one signal
  25: `float b = floor(s*13.), t = smoothstep(-1.35,1.05,X+(h.x-.5)*.25), y0 = (b-6.)*.148, wob = sin(X*1.5+b*2.1+T*.12)*.05*(1.-t); au = smoothstep(.35,.95,t); lu = mix(.75,1.5,t); return vec3(X, mix(y0, 0., t)+wob+n*mix(.017,.040,t), (h.z-.5)*mix(.9,.12,t)+sin(b)*.2*(1.-t))+j;`,
};
const CALM = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const vert = (shapes) => `#version 300 es
precision highp float; precision highp int; out vec3 col; out float soft; uniform sampler2D nm, earth; uniform vec2 res, mid, fade, ptr; uniform float edge, unit, q, gain, T, m, prm; uniform int A, B;
uvec3 pcg(uvec3 v){ v = v*1664525u+1013904223u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; v ^= v>>16u; v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y; return v; }
vec3 rnd(uint a, uint b){ return vec3(pcg(uvec3(a,b,7u)))/4294967295.; }
float gs(vec3 r){ return clamp(sqrt(-2.*log(max(r.x,1e-5)))*cos(6.2831853*r.y), -2.4, 2.4); }
const int PERM[7] = int[7](2,5,0,4,1,6,3);
float k3in(float x){ return mix(1., pow(x,.33), step(fract(x*57.3),.30)); }
vec3 shape(int k, uint id, float u, vec3 r, out float au, out float lu){
  float X = (u*2.-1.)*2.6; vec3 h = rnd(id, 11u); float n = gs(rnd(id, 23u)), s = (float(id)+.5)/160.; lu = 1.; au = .5; vec3 j = (r-.5)*.012;
${shapes.map((k) => `  if (k == ${k}) { ${SHAPES[k]} }`).join("\n")}
  return vec3(0.); }
void main(){ uint id = uint(gl_VertexID)%160u; vec3 r = rnd(uint(gl_VertexID),3u), k = rnd(uint(gl_VertexID),5u); float u = fract(rnd(uint(gl_VertexID),9u).x+T*.0035*(.5+k.z)), a0, a1, l0, l1;
  float f = smoothstep(0.,1.,clamp(m*1.55-.55*(k.x*.6+.4*r.x),0.,1.)), mess = f*(1.-f)*4.; vec3 p = mix(shape(A,id,u,r,a0,l0), shape(B,id,u,r,a1,l1), f); float au = mix(a0,a1,f), lu = mix(l0,l1,f);
  p += mess*.16*vec3(sin(p.y*5.+k.x*6.), cos(p.x*3.+k.y*6.), sin(k.z*6.));
  float an = ptr.x*.10+sin(T*.09)*.03, ti = ptr.y*.05; p.xz = vec2(p.x*cos(an)+p.z*sin(an), p.z*cos(an)-p.x*sin(an)); p.y += p.z*ti; float d = 3.4/(3.4-p.z);
  vec2 e = mid*res + vec2(p.x,-p.y)*unit*d; float big = pow(k.y,9.), blur = abs(p.z)*1.5, size = (1.15+1.9*big+blur*(.4+k.y))*q*max(1.,unit/520.); soft = 0.;
  vec3 gold = mix(vec3(1.,.50,.10), vec3(1.,.80,.42), k.z), pale = mix(vec3(.12,.50,.41), vec3(.62,.88,.79), k.z*k.z); vec3 c = mix(pale, gold*1.15, au)*lu*(1.+6.*step(.996,k.x)*pow(.5+.5*sin(T*1.2+k.z*60.),8.));
  float fx = clamp((e.x/res.x-fade.x)/(fade.y-fade.x),0.,1.); c *= fx*fx*(3.-2.*fx); if (edge > .5) c *= smoothstep(0.,.10,e.y/res.y)*smoothstep(1.,.90,e.y/res.y); gl_PointSize = size; col = c*gain*(1.+3.*big)*q*q/(size*size); gl_Position = vec4(e.x/res.x*2.-1., 1.-e.y/res.y*2., 0., 1.); }`;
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
class Field {
  constructor(cv, shapes) {
    this.cv = cv;
    this.vs = vert(shapes);
    this.globe = shapes.includes(24);
    this.level = 0;
    this.slow = 0;
    const g = (this.g = openGl(cv, { antialias: false, alpha: true, preserveDrawingBuffer: true }));
    this.make();
    cv.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.dead = true;
    });
    cv.addEventListener("webglcontextrestored", () => {
      this.make();
      this.back?.();
    });
  }
  make() {
    const g = this.g;
    this.size = "";
    this.rt = [];
    this.dead = !g || g.isContextLost();
    if (this.dead) return;
    this.half = !!(
      g.getExtension("EXT_color_buffer_float") || g.getExtension("EXT_color_buffer_half_float")
    );
    this.pt = this.prog(this.vs, FSP);
    this.down = this.prog(QUAD, DOWN);
    this.up = this.prog(QUAD, UP);
    this.fin = this.prog(QUAD, LAST);
    g.bindVertexArray(g.createVertexArray());
    this.nm = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, this.nm);
    g.texImage2D(
      g.TEXTURE_2D,
      0,
      g.RG32F,
      500,
      1,
      0,
      g.RG,
      g.FLOAT,
      new Float32Array(NAMES.x.flatMap((x, i) => [x, NAMES.r[i]])),
    );
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
    if (!this.globe) return;
    this.earth = g.createTexture();
    g.bindTexture(g.TEXTURE_2D, this.earth);
    g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, land());
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
  }
  prog(v, f) {
    const g = this.g,
      p = g.createProgram();
    for (const [t, s] of [
      [g.VERTEX_SHADER, v],
      [g.FRAGMENT_SHADER, f],
    ]) {
      const o = g.createShader(t);
      g.shaderSource(o, s);
      g.compileShader(o);
      if (!g.getShaderParameter(o, g.COMPILE_STATUS) && !g.isContextLost())
        console.error(g.getShaderInfoLog(o));
      g.attachShader(p, o);
    }
    g.linkProgram(p);
    const u = {};
    for (let i = 0; i < (g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0); i++) {
      const n = g.getActiveUniform(p, i).name;
      u[n] = g.getUniformLocation(p, n);
    }
    return { p, u };
  }
  target(w, h) {
    const g = this.g,
      t = g.createTexture(),
      f = g.createFramebuffer();
    g.bindTexture(g.TEXTURE_2D, t);
    if (this.half) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.HALF_FLOAT, null);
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
  // views: one shape (or one change between two) each, stacked down the canvas
  draw(w, h, views, T, ptr) {
    const g = this.g;
    if (this.dead || !w || !h) return;
    const small = w <= 900,
      q =
        Math.min(
          Math.max(devicePixelRatio || 1, 1.5),
          8192 / (h * 1),
          Math.sqrt(((small ? 2.6e6 : 8.3e6) * (views.length > 1 ? 2 : 1)) / (w * h)),
        ) * [1, 0.8, 0.62][this.level],
      X = Math.round(w * q),
      Y = Math.round(h * q),
      N = Math.round((small ? 130000 : 340000) * [1, 0.7, 0.5][this.level]);
    if (this.size !== X + "x" + Y) {
      this.size = X + "x" + Y;
      this.cv.width = X;
      this.cv.height = Y;
      for (const o of this.rt) {
        g.deleteTexture(o.t);
        g.deleteFramebuffer(o.f);
      }
      this.rt = [this.target(X, Y)];
      for (let i = 1; i < 6; i++)
        this.rt.push(this.target(Math.max(2, X >> i), Math.max(2, Y >> i)));
    }
    g.bindFramebuffer(g.FRAMEBUFFER, this.rt[0].f);
    g.clearColor(0, 0, 0, 1);
    g.clear(g.COLOR_BUFFER_BIT);
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE);
    g.useProgram(this.pt.p);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, this.nm);
    const u = this.pt.u;
    g.uniform1i(u.nm, 0);
    if (this.globe) {
      g.activeTexture(g.TEXTURE2);
      g.bindTexture(g.TEXTURE_2D, this.earth);
      g.uniform1i(u.earth, 2);
    }
    for (const v of views) {
      g.viewport(0, Math.round((h - v.y - v.h) * q), X, Math.round(v.h * q));
      g.uniform2f(u.res, w, v.h);
      g.uniform2f(u.mid, ...v.mid);
      g.uniform2f(u.fade, ...v.fade);
      g.uniform2f(u.ptr, ...ptr);
      g.uniform1f(u.unit, v.unit);
      g.uniform1f(u.edge, v.edge ? 1 : 0);
      g.uniform1f(u.q, q);
      g.uniform1f(u.T, T);
      g.uniform1f(u.m, v.m);
      g.uniform1f(u.prm, v.prm);
      g.uniform1i(u.A, v.a);
      g.uniform1i(u.B, v.b);
      g.uniform1f(
        u.gain,
        (((this.half ? 1 : 0.5) * 0.72 * (v.unit / 430) ** 2 * 340000) / N) * (v.lum || 1),
      );
      g.drawArrays(g.POINTS, 0, N);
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
    g.viewport(0, 0, X, Y);
    g.useProgram(this.fin.p);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, rt[0].t);
    g.activeTexture(g.TEXTURE1);
    g.bindTexture(g.TEXTURE_2D, rt[1].t);
    g.uniform1i(this.fin.u.t, 0);
    g.uniform1i(this.fin.u.b, 1);
    g.uniform1f(this.fin.u.T, T);
    g.drawArrays(g.TRIANGLES, 0, 3);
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
  free() {
    this.g?.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

/** Puts a label on the point it names, kept inside the page. */
export const pin = (e, v, w, x, y, o = 1) => {
  const at = v.mid[0] * w + x * v.unit,
    half = e.offsetWidth / 2,
    px = Math.min(w - half - 14, Math.max(half + 14, at));
  e.style.transform = `translate(${(px - half).toFixed(1)}px,${(v.y + v.mid[1] * v.h - y * v.unit).toFixed(1)}px)`;
  e.style.opacity = o.toFixed(2);
};

/** `views(width, height)` says what to draw now; `onDead` is told when this computer cannot draw it. */
export class LearnField extends Component {
  componentDidMount() {
    this.T = 20;
    this.ptr = [0, 0];
    this.goal = [0, 0];
    this.film = new Field(this.c, this.props.shapes);
    this.film.back = () => this.wake(true);
    this.poke = () => this.wake(true);
    this.mv = (e) => {
      this.goal = [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2];
    };
    addEventListener("pointermove", this.mv, { passive: true });
    document.addEventListener("scroll", this.poke, { passive: true, capture: true });
    this.ro = new ResizeObserver(this.poke);
    this.ro.observe(this.s);
    this.io = new IntersectionObserver((e) => {
      this.on = e[e.length - 1].isIntersecting;
      this.wake(true);
    });
    this.io.observe(this.s);
    if (this.film.dead) this.props.onDead();
  }
  componentDidUpdate() {
    this.wake(true);
  }
  componentWillUnmount() {
    this.gone = 1;
    cancelAnimationFrame(this.raf);
    this.io.disconnect();
    this.ro.disconnect();
    removeEventListener("pointermove", this.mv);
    document.removeEventListener("scroll", this.poke, { capture: true });
    this.film.free();
  }
  wake() {
    if (this.on && !this.raf && !this.gone && !this.film.dead)
      this.raf = requestAnimationFrame(this.tick);
  }
  tick = (now) => {
    this.raf = 0;
    if (!this.on || this.gone) return;
    const dt = (now - (this.last || now)) / 1000,
      calm = CALM();
    this.last = now;
    if (!calm) {
      this.T += Math.min(dt, 0.05);
      this.film.pace(dt);
      if (this.film.dead) return this.props.onDead();
      for (const i of [0, 1]) this.ptr[i] += (this.goal[i] - this.ptr[i]) * (1 - Math.exp(-dt * 3));
    }
    const w = this.s.clientWidth,
      h = this.s.clientHeight;
    this.film.draw(w, h, this.props.views(w, h), this.T, calm ? [0, 0] : this.ptr);
    if (!calm) this.wake();
  };
  render() {
    return (
      <div
        className="ln-field"
        ref={(e) => {
          if (e) this.s = e;
        }}
      >
        <canvas
          ref={(e) => {
            if (e) this.c = e;
          }}
          aria-hidden="true"
        ></canvas>
      </div>
    );
  }
}
