// Draws a pattern (1 pixel = 1 knot, from patterns.js) as real wool. One WebGL context is shared by every rug on the page.
const RugLoom = (() => {
  const FRINGE = 9, PAD = 2;                                    // knots of fringe under the rug, knots of air around it
  const gl = document.createElement("canvas").getContext("webgl", { premultipliedAlpha: true, antialias: false });
  let U = {};
  const frag = `precision highp float;
  uniform sampler2D pat; uniform vec2 res, knots; uniform float weave, t, beat, hole, warp, ghost; uniform vec3 ptr;
  float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }
  float cloth(vec2 p){                                          // height of the hanging cloth, in knots
    float hang = p.y/knots.y;
    float h = sin(p.x*.045 + t*.9 + sin(p.y*.02+t*.4))*1.1*hang + sin(p.x*.11 - t*.7 + p.y*.03)*.35*hang;
    float d = distance(p, ptr.xy);
    h += ptr.z*sin(d*.32 - t*7.)*exp(-d*d/900.)*2.2;
    d = distance(p, vec2(knots.x*.5, knots.y));
    h += beat*sin(d*.13 - (1.-beat)*9.)*2.6;
    return h; }
  vec3 wool(vec2 id){ return texture2D(pat, (id+.5)/knots).rgb; }
  void main(){
    vec2 uv = vec2(gl_FragCoord.x, res.y-gl_FragCoord.y)/res;
    vec2 p = uv*(knots + vec2(${2 * PAD}., ${2 * PAD + FRINGE}.)) - ${PAD}.;
    float h = cloth(p), hx = cloth(p+vec2(1,0))-h, hy = cloth(p+vec2(0,1))-h;
    p += vec2(hx, hy)*2.2;
    p.x += (n2(vec2(p.y*.16, 3.))-.5)*.9*abs(p.x/knots.x*2.-1.);  // hand-made edges are never straight
    float light = 1. + clamp(-hx*1.5 - hy*1.1, -.45, .5);
    vec2 id = floor(p), f = fract(p);
    float px = res.x/knots.x, fine = smoothstep(2.5, 6., px);
    vec4 c = vec4(0);
    float line = weave<.004 ? knots.y+9. : knots.y*(1.-weave) + (weave<.999 ? floor((n2(vec2(id.x*.09, 1.))-.5)*9.) : -99.);
    bool inX = p.x>=0. && p.x<knots.x;
    if (p.y >= knots.y) {                                       // fringe
      float y = p.y-knots.y, g = 3., k = floor(p.x/g), len = 5.5+3.*h1(k);
      float x = p.x - (k+.5)*g + (n2(vec2(k*3.1, y*.35+t*.25))-.5)*1.4*y/6.;
      float w = y<1.6 ? .55 : .62+.07*y;
      if (inX && y<len && abs(x)<w) { float s = .62+.38*sin((x*3.+y*1.6)*3.14); c = vec4(wool(vec2(id.x, knots.y-1.))*(.6+.4*s)*light, 1)*max(warp, step(.999, weave)); }
    } else if (inX && p.y >= 0.) {
      if (p.y < line) {                                         // bare warp threads, with the picture still a ghost on them
        vec3 w = wool(id); float lum = dot(w, vec3(.3,.5,.2));
        float x = abs(f.x-.5), tw = .5+.5*sin((p.y*2.2+h1(id.x)*6.)*3.14);
        vec3 cream = vec3(.96,.92,.87), col = mix(cream, mix(w*.62, cream, smoothstep(.72,.9,lum)), ghost);
        float a = mix(.7, 1.-smoothstep(.27,.27+.8/px, x), smoothstep(2.5, 5., px));   // too small to draw each thread: one even cloth
        c = vec4(col*(.78+.22*tw)*light, 1.)*a*warp;
      } else {                                                  // knots
        vec3 w = wool(id);
        float s = fract(f.x*2.)*2.-1., side = step(.5,f.x)*2.-1., y = f.y*2.-1.;
        s += y*side*.28;
        float r = clamp(1.-pow(abs(s),2.4)-pow(abs(y),3.2)*.8, 0., 1.);
        float fib = n2(vec2((p.x+p.y*.14*side)*9., p.y*2.6));
        float knot = .42 + .72*sqrt(r) + (-s*.09 - y*.13) + (fib-.5)*.34;
        float dye = .9 + .12*n2(vec2(2., id.y*.31)) + .16*(h2(id)-.5) + .08*n2(p*.06);   // abrash: every dye bath is a bit different
        c = vec4(w*mix(1., knot, .25+.75*fine)*dye*light + pow(r,3.)*.035, 1);
        c.rgb *= mix(1., .72, smoothstep(2.5, 0., p.y-line)*(1.-step(.999,weave)));
      }
      float d = distance(p, ptr.xy) + (n2(id*.35)-.5)*9.;       // rub the wool away to the photo underneath
      if (hole > 0. && d < hole) c *= 0.;
    }
    gl_FragColor = vec4(min(c.rgb, vec3(c.a)), c.a);
  }`;
  if (gl) {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, "attribute vec2 a; void main(){ gl_Position=vec4(a,0,1); }"], [gl.FRAGMENT_SHADER, frag]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    }
    gl.bindAttribLocation(prog, 0, "a"); gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const n of ["res", "knots", "weave", "t", "beat", "hole", "warp", "ghost", "ptr"]) U[n] = gl.getUniformLocation(prog, n);
  }

  // pattern: an <img> or <canvas>, one pixel per knot
  function texture(pattern) {
    if (!gl) return null;
    const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pattern);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    return x;
  }
  function draw(rug, ctx, w, h, t, beat) {
    ctx.clearRect(0, 0, w, h);
    if (!gl) { ctx.imageSmoothingEnabled = false; ctx.drawImage(rug.pattern, 0, 0, w, h * rug.h / (rug.h + FRINGE)); return; }
    const c = gl.canvas;
    if (c.width < w) c.width = w;
    if (c.height < h) c.height = h;
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, rug.tex);
    gl.uniform2f(U.res, w, h); gl.uniform2f(U.knots, rug.w, rug.h);
    gl.uniform1f(U.weave, rug.weave); gl.uniform1f(U.t, t); gl.uniform1f(U.beat, beat);
    gl.uniform1f(U.hole, rug.hole); gl.uniform1f(U.warp, rug.warp); gl.uniform1f(U.ghost, rug.ghost); gl.uniform3f(U.ptr, rug.px, rug.py, rug.pz);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    ctx.drawImage(c, 0, c.height - h, w, h, 0, 0, w, h);
  }
  return { texture, draw, free: x => gl && gl.deleteTexture(x), ratio: (w, h) => (w + 2 * PAD) / (h + 2 * PAD + FRINGE), FRINGE, PAD };
})();
