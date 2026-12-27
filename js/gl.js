// 小さな WebGL2 レンダラー:4種類の基本形をインスタンス描画し、影と焚き火の光をつける
const GLR = (() => {
  let gl, cv, prog, sprog, meshes = {}, tex, fbo, U = {}, SU = {};
  const SM = 2048, MAXI = 6000, STRIDE = 16;
  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 p; layout(location=1) in vec3 n;
  layout(location=2) in vec4 a; layout(location=3) in vec4 b; layout(location=4) in vec4 c; layout(location=5) in vec4 col;
  uniform mat4 VP, LP; out vec3 W; out vec3 N; out vec4 C; out vec3 S;
  void main(){ vec4 q=vec4(p,1.); W=vec3(dot(a,q),dot(b,q),dot(c,q));
    vec3 s=vec3(a.x*a.x+b.x*b.x+c.x*c.x, a.y*a.y+b.y*b.y+c.y*c.y, a.z*a.z+b.z*b.z+c.z*c.z);
    vec3 m=n/max(s,1e-6); N=normalize(vec3(dot(a.xyz,m),dot(b.xyz,m),dot(c.xyz,m)));
    C=col; vec4 l=LP*vec4(W+N*.06,1.); S=l.xyz*.5+.5; gl_Position=VP*vec4(W,1.); }`;
  const FS = `#version 300 es
  precision highp float; precision highp sampler2DShadow;
  in vec3 W; in vec3 N; in vec4 C; in vec3 S; out vec4 o;
  uniform sampler2DShadow T; uniform float R, storm, time, night, lava; uniform vec4 lake; uniform vec2 land; uniform vec3 tint, fogc; uniform vec3 focus;
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
  float no(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
  void main(){
    vec3 n=normalize(N), al=C.rgb; float e=max(C.a,0.), d=length(W.xz), ring=0., hot=0.;
    if(C.a<0.){
      float k=no(W.xz*.35)*.6+no(W.xz*1.3)*.4;
      al=mix(vec3(.80,.88,.97),vec3(.95,.97,1.),k);
      float w=no(W.xz*.8)*1.8-.9;
      float melt=smoothstep(R*.86+w,R*.86+w-1.1,d)*step(.5,R);
      vec3 earth=mix(vec3(.66,.55,.44),vec3(.74,.63,.51),no(W.xz*2.2));
      al=mix(al,earth,melt);
      float road=smoothstep(1.9,1.2,abs(W.x-4.+no(vec2(W.z*.5,3.))*.6))*step(4.,W.z);
      al=mix(al,vec3(.74,.70,.68),road*(1.-melt)*.6);
      if(lake.z>0.){
        vec2 q=(W.xz-lake.xy)/lake.zw; float ld=length(q)+(no(W.xz*.55)-.5)*.16;
        float ice=smoothstep(1.03,.98,ld), c1=abs(no(W.xz*.42+7.)-.5), c2=abs(no(W.xz*.9+31.)-.5);
        vec3 ic=mix(vec3(.38,.66,.84),vec3(.60,.84,.95),no(W.xz*.25)); ic=mix(ic,vec3(.93,.98,1.),smoothstep(.022,.0,c1)*.8+smoothstep(.02,.0,c2)*.35);
        ic=mix(ic,vec3(.95),smoothstep(.62,.8,no(W.xz*.7+3.))*.45); al=mix(al,ic,ice);
      }
      if(lava>0.){
        float rock=smoothstep(.46,.62,no(W.xz*.16+9.)+smoothstep(-14.,-30.,W.z)*.4)*smoothstep(max(R,9.)+.5,max(R,9.)+4.,d);
        al=mix(al,mix(vec3(.30,.25,.28),vec3(.44,.38,.40),no(W.xz*1.6)),rock);
        hot=smoothstep(.035,.0,abs(no(W.xz*.42+3.)-.5))*rock*(.8+.2*sin(time*1.7+W.x));
      }
      if(land.x>0.){ // 草原:3本の道と、とりでの中の土。land.y は川岸の位置
        float g=no(W.xz*.3)*.55+no(W.xz*1.5)*.45;
        al=mix(vec3(.42,.66,.30),vec3(.60,.80,.38),g); al=mix(al,vec3(.36,.58,.27),smoothstep(.72,.8,no(W.xz*3.1))*.6);
        vec3 dirt=mix(vec3(.72,.58,.41),vec3(.82,.69,.50),no(W.xz*2.1));
        float x=abs(W.x)-min(floor(abs(W.x)/3.5),1.)*7.; x+=(no(vec2(W.z*.45,W.x*.1+3.))-.5)*1.1;
        float path=smoothstep(1.7,1.25,abs(x))*step(W.z,-5.)*step(abs(W.x),10.);
        float yard=smoothstep(-6.2,-5.8,W.z)*smoothstep(12.6,11.6,abs(W.x)+(no(W.xz*.6)-.5)*1.6)*smoothstep(11.8,10.6,W.z+(no(W.xz*.6)-.5)*1.6);
        al=mix(al,dirt,max(path*.85,yard*.9));
        if(land.y>-90.){
          float s=W.z-land.y+(no(vec2(W.x*.5,2.))-.5)*.9; float sea=smoothstep(.12,-.12,s), sand=smoothstep(1.3,.2,s);
          al=mix(al,vec3(.90,.82,.60),sand); float w=no(vec2(W.x*.7+time*.5,W.z*1.3+time*.25));
          vec3 wc=mix(vec3(.18,.50,.76),vec3(.30,.66,.86),w); wc=mix(wc,vec3(.85,.96,1.),smoothstep(.74,.80,w)*.7);
          wc=mix(wc,vec3(.93,.98,1.),smoothstep(-.75-.25*sin(time*1.6+W.x),-.1,s)); al=mix(al,wc,sea);
        }
      } else ring=smoothstep(.16,.05,abs(d-R))*step(.5,R);
    }
    float sh=0.;
    if(all(lessThan(abs(S-.5),vec3(.499)))){ float t=1./2048.;
      for(int i=0;i<4;i++) sh+=texture(T,vec3(S.xy+vec2(float(i%2)*1.6-.8,float(i/2)*1.6-.8)*t,S.z-.0016)); sh*=.25; } else sh=1.;
    float nd=max(dot(n,normalize(vec3(-.5,1.,.35))),0.);
    vec3 amb=mix(vec3(.40,.50,.72),vec3(.55,.64,.84),n.y*.5+.5);
    vec3 L=amb*.78+vec3(.62,.56,.48)*nd*mix(.12,1.,sh);
    L=mix(L,L*vec3(.60,.70,.90),storm*(1.-night*.6));
    L*=mix(vec3(1.),tint,night);
    vec3 fv=vec3(0.,2.2,0.)-W; float fd=length(fv);
    float at=smoothstep(R*1.15,0.,fd)*(.92+.08*sin(time*9.)*sin(time*5.3));
    L+=vec3(1.,.50,.16)*at*(.35+.65*max(dot(n,fv/fd),0.))*(.75+storm*.5+night*.35);
    vec3 c=al*mix(L,vec3(1.),min(e,1.));
    c=mix(c,vec3(1.,.58,.16),ring*.85);
    float far=smoothstep(11.,27.,length((W-focus).xz));
    c=mix(c,vec3(.70,.80,.93)*mix(1.,.72,storm)*mix(vec3(1.),fogc,night),far*mix(.25,mix(.8,.45,lava),storm));
    c=mix(c,vec3(1.,.42,.08),hot);
    o=vec4(c,1.); }`;
  const SVS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=2) in vec4 a; layout(location=3) in vec4 b; layout(location=4) in vec4 c;
  uniform mat4 LP; void main(){ vec4 q=vec4(p,1.); gl_Position=LP*vec4(dot(a,q),dot(b,q),dot(c,q),1.); }`;
  const SFS = `#version 300 es
  precision mediump float; void main(){}`;

  function build(vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p); return p;
  }
  // 三角形の列(pos+normal)。すべて1x1x1に収まる形
  function tris(list, smooth) {
    const out = [];
    for (const t of list) {
      const [a, b, c] = t, u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]);
      let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const m = a.map((_, i) => a[i] + b[i] + c[i]);
      if (n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0) n = n.map(x => -x);
      const l = Math.hypot(...n) || 1;
      for (const p of t) out.push(...p, ...(smooth ? p.map(x => x * 2) : n.map(x => x / l)));
    }
    return new Float32Array(out);
  }
  function shapes() {
    const box = [];
    for (let ax = 0; ax < 3; ax++) for (const s of [-.5, .5]) {
      const q = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]].map(([u, v]) => { const p = []; p[ax] = s; p[(ax + 1) % 3] = u; p[(ax + 2) % 3] = v; return p; });
      box.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
    }
    const cyl = [], cone = [], N = 9;
    for (let i = 0; i < N; i++) {
      const a = i / N * 6.28319, b = (i + 1) / N * 6.28319, P = (t, y) => [Math.cos(t) * .5, y, Math.sin(t) * .5];
      cyl.push([P(a, -.5), P(b, -.5), P(b, .5)], [P(a, -.5), P(b, .5), P(a, .5)], [P(a, .5), P(b, .5), [0, .5, 0]], [P(a, -.5), P(b, -.5), [0, -.5, 0]]);
      cone.push([P(a, -.5), P(b, -.5), [0, .5, 0]], [P(a, -.5), P(b, -.5), [0, -.5, 0]]);
    }
    const g = 1.618, V = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]];
    const F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const nrm = p => { const l = Math.hypot(...p) * 2; return p.map(x => x / l); }, mid = (a, b) => nrm(a.map((x, i) => x + b[i]));
    const sph = [];
    for (const f of F) { const [a, b, c] = f.map(i => nrm(V[i])), d = mid(a, b), e = mid(b, c), h = mid(c, a); sph.push([a, d, h], [d, b, e], [h, e, c], [d, e, h]); }
    return { box: tris(box), cyl: tris(cyl), cone: tris(cone), sph: tris(sph, true) };
  }
  function init(canvas) {
    cv = canvas; gl = cv.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
    if (!gl) return false;
    setup();
    cv.addEventListener('webglcontextlost', e => e.preventDefault());
    cv.addEventListener('webglcontextrestored', setup);
    return true;
  }
  function setup() {
    prog = build(VS, FS); sprog = build(SVS, SFS);
    for (const k of ['VP', 'LP', 'T', 'R', 'storm', 'time', 'night', 'lake', 'land', 'lava', 'tint', 'fogc', 'focus']) U[k] = gl.getUniformLocation(prog, k);
    SU.LP = gl.getUniformLocation(sprog, 'LP');
    for (const [k, data] of Object.entries(shapes())) {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, MAXI * STRIDE * 4, gl.DYNAMIC_DRAW);
      for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(2 + i, 1); }
      meshes[k] = { vao, ib, count: data.length / 6, data: new Float32Array(MAXI * STRIDE), n: 0 };
    }
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    gl.enable(gl.DEPTH_TEST);
  }

  /* 行列(列優先) */
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  function look(e, t) {
    const n = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], D = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const z = n(e.map((v, i) => v - t[i])), x = n(X([0, 1, 0], z)), y = X(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -D(x, e), -D(y, e), -D(z, e), 1];
  }
  const persp = (f, asp, n, r) => { const t = 1 / Math.tan(f / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (r + n) / (n - r), -1, 0, 0, 2 * r * n / (n - r), 0]; };
  const ortho = (s, n, f) => [1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, 2 / (n - f), 0, 0, 0, (f + n) / (n - f), 1];

  /* 親の姿勢を at() で決め、part() で部品を置く */
  const P = { x: 0, y: 0, z: 0, s: 1, m: [1, 0, 0, 0, 1, 0, 0, 0, 1] };
  function rot(rx, ry, rz) { // Ry * Rx * Rz
    const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), e = Math.cos(rz), f = Math.sin(rz);
    return [a * e + b * d * f, -a * f + b * d * e, b * c, c * f, c * e, -d, -b * e + a * d * f, b * f + a * d * e, a * c];
  }
  function at(x, y, z, ry = 0, s = 1, rx = 0, rz = 0) { P.x = x; P.y = y; P.z = z; P.s = s; P.m = rot(rx, ry, rz); }
  // py: 部品の回転軸からのずれ(手足を付け根で振るため)
  function part(k, x, y, z, sx, sy, sz, col, e = 0, rx = 0, ry = 0, rz = 0, py = 0) {
    const M = meshes[k]; if (M.n >= MAXI) return;
    const m = P.m, s = P.s, L = rx || ry || rz ? rot(rx, ry, rz) : null, o = M.n++ * STRIDE, d = M.data;
    for (let r = 0; r < 3; r++) {
      const a = m[r * 3], b = m[r * 3 + 1], c = m[r * 3 + 2];
      let i = a, j = b, l = c;
      if (L) { i = a * L[0] + b * L[3] + c * L[6]; j = a * L[1] + b * L[4] + c * L[7]; l = a * L[2] + b * L[5] + c * L[8]; }
      d[o + r * 4] = i * sx * s; d[o + r * 4 + 1] = j * sy * s; d[o + r * 4 + 2] = l * sz * s;
      d[o + r * 4 + 3] = (r === 0 ? P.x : r === 1 ? P.y : P.z) + s * (a * x + b * y + c * z + j * py);
    }
    d[o + 12] = col[0]; d[o + 13] = col[1]; d[o + 14] = col[2]; d[o + 15] = e;
  }
  let VP, W = 1, H = 1;
  function resize(w, h, dpr) { W = w; H = h; cv.width = w * dpr | 0; cv.height = h * dpr | 0; }
  function camera(f, distance, fov) {
    const el = 0.98; // 見下ろす角度
    VP = mul(persp(fov, W / H, 2, 160), look([f.x, f.y + Math.sin(el) * distance, f.z + Math.cos(el) * distance], [f.x, f.y, f.z]));
  }
  function project(x, y, z) {
    const w = VP[3] * x + VP[7] * y + VP[11] * z + VP[15];
    return [((VP[0] * x + VP[4] * y + VP[8] * z + VP[12]) / w * .5 + .5) * W, (.5 - (VP[1] * x + VP[5] * y + VP[9] * z + VP[13]) / w * .5) * H];
  }
  function draw() { for (const k in meshes) { const m = meshes[k]; if (m.n) { gl.bindVertexArray(m.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.count, m.n); } } }
  function render(f, u) {
    if (gl.isContextLost()) { for (const k in meshes) meshes[k].n = 0; return; }
    for (const k in meshes) { const m = meshes[k]; gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, m.data, 0, m.n * STRIDE); }
    const fx = Math.round(f.x * 4) / 4, fz = Math.round(f.z * 4) / 4;
    const LP = mul(ortho(25, 1, 90), look([fx - 20, 40, fz + 14], [fx, 0, fz]));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(sprog); gl.uniformMatrix4fv(SU.LP, false, LP); draw();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
    gl.clearColor(.7, .8, .93, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(prog); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniformMatrix4fv(U.VP, false, VP); gl.uniformMatrix4fv(U.LP, false, LP); gl.uniform1i(U.T, 0);
    gl.uniform1f(U.R, u.R); gl.uniform1f(U.storm, u.storm); gl.uniform1f(U.time, u.time); gl.uniform1f(U.night, u.night); gl.uniform4f(U.lake, ...u.lake); gl.uniform2f(U.land, ...(u.land || [0, -99])); gl.uniform1f(U.lava, u.lava); gl.uniform3f(U.tint, ...u.tint); gl.uniform3f(U.fogc, ...u.fog); gl.uniform3f(U.focus, f.x, 0, f.z);
    draw();
    for (const k in meshes) meshes[k].n = 0;
  }
  return { init, resize, camera, project, at, part, render };
})();
