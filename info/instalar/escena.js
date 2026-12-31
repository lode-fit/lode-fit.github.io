/* LODE · escena 3D de la página de presentación (three.js, recortado en three.js).
   Un solo lienzo fijo cuenta la historia al deslizar:
     1. la hélice de ADN de la portada de la app, hecha de miles de cuentas;
     2. las cuentas se sueltan y arman un teléfono, que enseña los videos reales de la app y gira entre uno y otro;
     3. una barra de gimnasio: cada función carga un disco por lado;
     4. el teléfono vuelve con el panel de entrenador;
     5. la barra cargada se levanta sobre la cabeza y se dobla con el peso.
   Medidas: la pantalla mide 10 unidades de alto; W es su ancho. */
import * as T from './three.js';

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mez = (a, b, k) => a + (b - a) * k;
const sua = (x, a = 0, b = 1) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); }, sale = (k) => 1 - (1 - cl(k)) ** 3;
const PI2 = Math.PI * 2, AZUL = '#1d4dff', ROJO = '#ff2032', VIOLETA = '#7426f0', MAGENTA = '#ff3fae';

export function crearEscena(lienzo, { videos, fotos, logo }) {
  const r = new T.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  const escena = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 70); cam.position.z = 5 / Math.tan(Math.PI / 12);
  let W = 4.6, ancha = false, dpr = Math.min(devicePixelRatio || 1, 2), wPx = 1, hPx = 1;

  /* ---------- luz de estudio ---------- */
  const ambiente = () => {
    const e = new T.Scene(), panel = (w, h, x, y, z, f) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(f, f, f * 1.04), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    e.background = new T.Color(.03, .03, .04);
    panel(2, 10, -8, 2, 4, 9); panel(1.4, 9, 8, 1, 3, 7); panel(11, 2, 0, 9, 2, 6); panel(5, 5, 3, 3, 12, .6); panel(12, 2, 0, -8, 4, 1.4);
    const pm = new T.PMREMGenerator(r); escena.environment = pm.fromScene(e, .03).texture; pm.dispose();
  };
  ambiente();
  const sol = new T.DirectionalLight('#fff', 1.1); sol.position.set(-3, 6, 9);
  const l1 = new T.PointLight(AZUL, 60, 0, 2), l2 = new T.PointLight(ROJO, 60, 0, 2); l1.position.set(-6, 3, 2.5); l2.position.set(6, -2, 2.5);
  escena.add(sol, l1, l2);

  /* ---------- fondo: el cristal acanalado de la app, con tres luces detrás ---------- */
  const uf = { t: { value: 0 }, y: { value: 0 }, vel: { value: 0 }, asp: { value: .46 }, n: { value: 20 }, c1: { value: new T.Color(AZUL) }, c2: { value: new T.Color(ROJO) }, c3: { value: new T.Color(VIOLETA) }, foco: { value: new T.Vector2(.5, .6) }, golpe: { value: 0 }, ancha: { value: 0 } };
  const fondo = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: uf, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `precision highp float;varying vec2 v;uniform float t,y,vel,asp,n,golpe,ancha;uniform vec3 c1,c2,c3;uniform vec2 foco;
float luz(vec2 p,vec2 c,vec2 s){vec2 d=(p-c)/s;return exp(-dot(d,d));}
void main(){
  float f=fract(v.x*n),l=f-.5;                          // cada canal es una lente
  vec2 p=vec2(v.x+l*(.17+abs(vel)*.5),v.y+l*l*.05);
  float w=t*.22+y*1.3;
  vec2 a=vec2(.16+.16*sin(w*.9),foco.y+.20*cos(w*.7)),b=vec2(.86+.14*cos(w*.8+1.),foco.y-.12+.2*sin(w*.6+2.)),c=foco+vec2(.18*sin(w*.5+4.),.1*sin(w*.8));
  vec2 s=mix(vec2(.30,.24),vec2(.20,.42),ancha);
  vec3 col=c1*luz(p,a,s)*.62+c2*luz(p,b,s*vec2(.9,1.1))*.56+c3*luz(p,c,s*1.5)*(.34+golpe*.5);
  float canto=smoothstep(.36,.5,abs(l)),lomo=.52+.48*cos(l*3.1);
  col*=lomo;col+=(c1+c2+c3)*.02*canto*(1.+golpe*2.);
  float lee=mix(smoothstep(.02,.46,v.y),smoothstep(-.05,.5,v.x),ancha);   // calma detrás de los textos
  col*=.10+.90*lee;col*=smoothstep(1.12,.82,v.y);
  float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  gl_FragColor=vec4(sqrt(max(col,0.))*.94+(g-.5)/140.,1.);
}` }));
  fondo.frustumCulled = false; fondo.renderOrder = -10; escena.add(fondo);

  /* ---------- la hélice: cada cuenta sabe su lugar en el ADN (A) y en el teléfono (B) ---------- */
  const N = innerWidth < 900 ? 17000 : 30000, TEL = { w: 2.9, h: 6, d: .38, r: .5 };
  const cuentas = (() => {
    const A = new Float32Array(N * 3), NA = new Float32Array(N * 3), B = new Float32Array(N * 3), NB = new Float32Array(N * 3), X = new Float32Array(N * 4);
    const RH = 1.3, PASO = 4.6, L = 17, K = PI2 / PASO, rh = .19, rp = .1, az = Math.random;
    for (let i = 0; i < N; i++) {
      let x, y, z, nx, ny, nz, tono; const f = az() * PI2, cf = Math.cos(f), sf = Math.sin(f);
      if (az() < .68) {
        const j = az() < .5 ? 0 : 1; y = (az() - .5) * L; const th = y * K + j * Math.PI, c = Math.cos(th), s = Math.sin(th);
        const m = Math.hypot(RH * K, 1), tx = -RH * K * s / m, ty = 1 / m, tz = RH * K * c / m; // tangente
        const bx = ty * s, by = tz * c - tx * s, bz = -ty * c; // binormal = tangente × radial
        const cta = .72 + .28 * Math.abs(Math.sin(y * 13)); nx = c * cf + bx * sf; ny = by * sf; nz = s * cf + bz * sf;
        x = c * RH + nx * rh * cta; y += ny * rh * cta; z = s * RH + nz * rh * cta; tono = j;
      } else {
        const q = Math.floor(az() * L / PASO * 10), y0 = (q + .5) * PASO / 10 - L / 2, th = y0 * K, c = Math.cos(th), s = Math.sin(th), u = az() * 2 - 1;
        nx = -s * cf; ny = sf; nz = c * cf; x = c * RH * u + nx * rp; y = y0 + ny * rp; z = s * RH * u + nz * rp; tono = u > 0 ? .08 : .92;
      }
      A.set([x, y, z], i * 3); NA.set([nx, ny, nz], i * 3);
      // lugar en el teléfono: la mitad dibuja el canto y la otra mitad llena las dos caras
      const hw = TEL.w / 2, hh = TEL.h / 2, R = TEL.r; let px, py, pz, ex = 0, ey = 0, ez = 0;
      if (az() < .3) {
        const lados = 2 * (TEL.w - 2 * R) + 2 * (TEL.h - 2 * R), arco = PI2 * R; let u = az() * (lados + arco);
        if (u < arco) { const a = u / R; ex = Math.cos(a); ey = Math.sin(a); px = Math.sign(ex) * (hw - R) + ex * R; py = Math.sign(ey) * (hh - R) + ey * R; }
        else { u -= arco; const v = az() * 2 - 1; if (u < 2 * (TEL.h - 2 * R)) { ex = u < TEL.h - 2 * R ? 1 : -1; px = ex * hw; py = v * (hh - R); } else { ey = u < lados - (TEL.w - 2 * R) ? 1 : -1; py = ey * hh; px = v * (hw - R); } }
        pz = (az() - .5) * TEL.d;
      } else { do { px = (az() * 2 - 1) * hw; py = (az() * 2 - 1) * hh; } while (Math.abs(px) > hw - R && Math.abs(py) > hh - R && Math.hypot(Math.abs(px) - hw + R, Math.abs(py) - hh + R) > R); ez = az() < .86 ? 1 : -1; pz = ez * TEL.d / 2; }
      B.set([px, py, pz], i * 3); NB.set([ex, ey, ez], i * 3);
      X.set([tono, az(), az() * PI2, .7 + az() * .6], i * 4);
    }
    const g = new T.BufferGeometry(), at = (n, a, k) => g.setAttribute(n, new T.BufferAttribute(a, k)); at('position', A, 3); at('nA', NA, 3); at('pB', B, 3); at('nB', NB, 3); at('x', X, 4);
    const u = { k: { value: 0 }, giro: { value: 0 }, mA: { value: null }, mB: { value: null }, px: { value: 800 }, dedo: { value: new T.Vector2(9, 9) }, fuerza: { value: 0 }, asp: { value: .46 }, t: { value: 0 }, lz: { value: new T.Vector3(-.45, .6, .66) }, nace: { value: 0 }, m: { value: null } };
    const p = new T.Points(g, new T.ShaderMaterial({ uniforms: u,
      vertexShader: `attribute vec3 nA,pB,nB;attribute vec4 x;uniform float k,giro,px,fuerza,asp,t,nace;uniform mat4 mA,mB;uniform vec2 dedo;uniform vec3 lz;uniform sampler2D m;varying vec3 col;
void main(){
  float c=cos(giro),s=sin(giro);mat3 g=mat3(c,0.,s,0.,1.,0.,-s,0.,c);
  vec3 a=(mA*vec4(g*position,1.)).xyz,na=normalize(mat3(mA)*(g*nA)),b=(mB*vec4(pB,1.)).xyz,nb=normalize(mat3(mB)*nB);
  float h=pB.y/6.+.5;                                                        // altura en el teléfono: se arma de abajo hacia arriba
  float q=clamp(k*1.95-h*.62-x.y*.33,0.,1.);q=q*q*q*(q*(q*6.-15.)+10.);float v=sin(q*3.14159);
  vec3 p=mix(a,b,q);
  vec3 eje=mB[3].xyz;vec2 r=p.xz-eje.xz;float w=v*(1.5+x.y*.9),cw=cos(w),sw=sin(w); // dan la vuelta alrededor del teléfono antes de posarse
  p.xz=eje.xz+mat2(cw,-sw,sw,cw)*r*(1.+v*.22);
  p+=v*vec3(cos(x.z+t*.5),sin(x.z*1.7+t*.6)*.8,cos(x.z*.6))*(.12+x.y*.55);
  vec3 n=normalize(mix(na,nb,q)+.001);
  vec4 mv=viewMatrix*vec4(p,1.),o=projectionMatrix*mv;
  vec2 d=o.xy/o.w-dedo;d.x*=asp;float cerca=fuerza*exp(-dot(d,d)*26.);        // el dedo las dispersa
  o.xy+=normalize(d+.0001)*vec2(1./asp,1.)*cerca*(.12+.42*x.y)*o.w*(1.-nace);
  float frente=nace*1.5-.25,funde=1.-smoothstep(-.05,.10,frente-h+(x.y-.5)*.12);  // al pasar el frente, la cuenta se vuelve teléfono
  gl_Position=o;gl_PointSize=px*.066*mix(x.w,1.15,q)*funde*(1.+cerca*.7)/-mv.z*(1.-v*.12);
  vec3 az=vec3(.055,.20,1.),ro=vec3(1.,.07,.12),base=mix(az,ro,x.x);
  float dif=max(dot(n,lz),0.),e=pow(max(dot(n,normalize(lz+vec3(0.,0.,1.))),0.),22.);
  vec3 suelta=base*(.10+1.05*dif)+vec3(.75,.85,1.)*e*.55;
  // ya posada toma el color exacto de lo que habrá ahí: la pantalla con el logo o el metal del borde
  vec2 uv=pB.xy/vec2(2.68,5.78)+.5;float pant=step(.5,nB.z)*step(abs(uv.x-.5),.49)*step(abs(uv.y-.5),.49);
  vec3 tx=texture2D(m,uv).rgb;vec3 puesta=mix(vec3(.02,.025,.05)*(1.+2.*dif)+e*.18,tx*tx,pant);
  col=mix(suelta,puesta,smoothstep(.72,1.,q));
  col+=vec3(.25,.45,1.)*v*.28+vec3(.3,.5,1.)*smoothstep(.10,0.,abs(frente-h+.03))*step(.001,nace)*.22;
  float lejos=smoothstep(-27.,-15.,mv.z);col=mix(col*.12,col,max(lejos,q));col=mix(col,vec3(1.),cerca*.6);
  col*=mix(1.,smoothstep(-.66,-.2,o.y/o.w),step(.01,k)*step(asp,1.));
}`,
      fragmentShader: 'varying vec3 col;void main(){vec2 d=gl_PointCoord-.5;float r=dot(d,d);if(r>.25)discard;gl_FragColor=vec4(sqrt(max(col*(1.12-r*2.4),0.)),1.);}' }));
    p.frustumCulled = false; escena.add(p); return { p, u };
  })();
  const gHelice = new T.Group(); cuentas.u.mA.value = gHelice.matrixWorld; escena.add(gHelice);

  /* ---------- piezas básicas ---------- */
  const forma = (w, h, R) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(0, y); s.lineTo(x + w - R, y); s.absarc(x + w - R, y + R, R, -Math.PI / 2, 0); s.lineTo(x + w, y + h - R); s.absarc(x + w - R, y + h - R, R, 0, Math.PI / 2); s.lineTo(x + R, y + h); s.absarc(x + R, y + h - R, R, Math.PI / 2, Math.PI); s.lineTo(x, y + R); s.absarc(x + R, y + R, R, Math.PI, Math.PI * 1.5); s.closePath(); return s; };
  const bloque = (w, h, R, d, m, b = .06) => { const g = new T.ExtrudeGeometry(forma(w - 2 * b, h - 2 * b, Math.max(.01, R - b)), { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 14 }); g.translate(0, 0, -(d - 2 * b) / 2); return new T.Mesh(g, m); };
  const lamina = (w, h, R, m, z) => { const g = new T.ShapeGeometry(forma(w, h, R), 14), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); const o = new T.Mesh(g, m); o.position.z = z; return o; };
  const imagen = (src, listo) => { const t = new T.Texture(), i = new Image(); t.generateMipmaps = false; t.minFilter = T.LinearFilter; i.onload = () => { t.image = i; t.needsUpdate = true; t.lista = true; if (listo) listo(i); }; i.src = src; return t; };

  /* ---------- el nombre, enorme, detrás de la hélice ---------- */
  const mLogo = new T.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false, depthWrite: false }), nombre = new T.Mesh(new T.PlaneGeometry(1, 202 / 605), mLogo);
  nombre.renderOrder = -5; escena.add(nombre);
  mLogo.map = imagen(logo, () => { mLogo.needsUpdate = true; });

  /* ---------- teléfono ---------- */
  const tel = new T.Group(), uN = { nace: { value: 0 }, piso: { value: new T.Vector2(0, 6) } }, uP = { m: { value: null }, luz: { value: 0 }, brillo: { value: -1 }, ...uN };
  // el teléfono aparece por donde ya pasó el frente, con un borde irregular y encendido que se cierra solo
  const FRENTE = `varying vec3 vQ;uniform float nace;uniform vec2 piso;
float az3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float ru3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(az3(i),az3(i+vec3(1,0,0)),f.x),mix(az3(i+vec3(0,1,0)),az3(i+vec3(1,1,0)),f.x),f.y),mix(mix(az3(i+vec3(0,0,1)),az3(i+vec3(1,0,1)),f.x),mix(az3(i+vec3(0,1,1)),az3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float frente(){return nace>=1.?1.:nace*1.5-.25-((vQ.y-piso.x)/piso.y+.5)+(ru3(vQ*3.1)*.62+ru3(vQ*8.3+4.)*.38-.5)*.30;}
vec3 borde(float d){return nace>=1.?vec3(0.):vec3(.30,.5,1.)*(smoothstep(.10,0.,d)*.5+smoothstep(.022,0.,d)*1.1);}
`;
  const naceConmigo = (m) => { m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uN);
    s.vertexShader = 'varying vec3 vQ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = FRENTE + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat dF=frente();if(dF<0.)discard;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb+=borde(dF);'); }; return m; };
  {
    const cuerpo = naceConmigo(new T.MeshPhysicalMaterial({ color: '#10131f', metalness: .9, roughness: .3, clearcoat: .5, clearcoatRoughness: .25 }));
    const atras = naceConmigo(new T.MeshPhysicalMaterial({ color: '#0b1230', metalness: .25, roughness: .42, clearcoat: .8, clearcoatRoughness: .4 }));
    const boton = (x, y, h) => { const b = bloque(.07, h, .03, .13, cuerpo, .015); b.position.set(x, y, 0); return b; };
    const pantalla = lamina(2.68, 5.78, .4, new T.ShaderMaterial({ uniforms: uP, vertexShader: 'varying vec2 v;varying vec3 vQ;void main(){v=uv;vQ=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: FRENTE + 'varying vec2 v;uniform sampler2D m;uniform float luz,brillo;void main(){float dF=frente();if(dF<0.)discard;vec3 c=texture2D(m,v).rgb*luz;float s=exp(-pow((v.x*.8+v.y*.5-brillo)*7.,2.));gl_FragColor=vec4(c+s*.09+borde(dF),1.);}' }), .2);
    const dorso = new T.Group(), mMarca = naceConmigo(new T.MeshBasicMaterial({ map: mLogo.map, transparent: true, opacity: .92 })), marca = new T.Mesh(new T.PlaneGeometry(1.7, 1.7 * 202 / 605), mMarca);
    marca.position.z = .015; dorso.add(lamina(2.74, 5.84, .43, atras, 0), marca);
    const isla = bloque(2.3, .74, .37, .14, cuerpo, .04); isla.position.set(0, 2.25, .06); dorso.add(isla);
    const lente = naceConmigo(new T.MeshPhysicalMaterial({ color: '#03050c', roughness: .05, clearcoat: 1 }));
    for (const x of [-.72, 0, .72]) { const o = new T.Mesh(new T.CylinderGeometry(.25, .25, .05, 36), lente); o.rotation.x = Math.PI / 2; o.position.set(x, 2.25, .14); dorso.add(o); }
    dorso.rotation.y = Math.PI; dorso.position.z = -.195;
    tel.add(bloque(TEL.w, TEL.h, TEL.r, TEL.d, cuerpo, .09), lamina(2.8, 5.9, .45, naceConmigo(new T.MeshPhysicalMaterial({ color: '#000', roughness: .1, clearcoat: 1 })), .194), pantalla, dorso, boton(1.462, .8, .9), boton(-1.462, 1.3, .5), boton(-1.462, .65, .5));
    escena.add(tel); cuentas.u.mB.value = tel.matrixWorld;
  }
  // lo que se ve en la pantalla: el logo, los cuatro videos y las dos capturas de entrenador
  const tLogo = (() => { const c = document.createElement('canvas'); c.width = 536; c.height = 1156; const t = new T.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = T.LinearFilter;
    const x = c.getContext('2d'), g = x.createRadialGradient(268, 578, 20, 268, 578, 620); g.addColorStop(0, '#2440c8'); g.addColorStop(.55, '#0a1038'); g.addColorStop(1, '#02030a'); x.fillStyle = g; x.fillRect(0, 0, 536, 1156); t.needsUpdate = true;
    const i = new Image(); i.onload = () => { x.drawImage(i, 88, 518, 360, 120); t.needsUpdate = true; }; i.src = logo; return t; })();
  cuentas.u.m.value = tLogo;
  const clips = videos.map((v) => ({ v, foto: null, tex: null, corre: false }));
  clips.forEach((c) => c.v.addEventListener('playing', () => { c.corre = true; if (!c.tex) { c.tex = new T.VideoTexture(c.v); c.tex.generateMipmaps = false; } }));
  let capturas = null, activo = -1;
  const cerca = (i) => { const c = clips[i]; if (!c) return; if (!c.foto) c.foto = imagen(c.v.poster); if (c.v.preload !== 'auto') { c.v.preload = 'auto'; c.v.load(); } };
  const corre = (i) => { // solo corre el que está de frente, siempre desde el principio
    if (i === activo) return; if (clips[activo]) clips[activo].v.pause(); activo = i;
    const c = clips[i]; if (!c) return; cerca(i); cerca(i + 1); try { c.v.currentTime = 0; } catch (e) { /* aún sin datos */ } c.v.play().catch(() => {});
  };
  const cara = (i) => { const c = clips[i]; return c.corre && c.tex ? c.tex : c.foto && c.foto.lista ? c.foto : tLogo; };

  /* ---------- barra y discos ---------- */
  const barra = new T.Group(), dobla = { value: 0 }, discos = [];
  const acero = new T.MeshPhysicalMaterial({ color: '#c9ced8', metalness: 1, roughness: .24 }), aceroEje = acero.clone();
  aceroEje.onBeforeCompile = (s) => { s.uniforms.dobla = dobla; s.vertexShader = 'uniform float dobla;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y-=dobla*transformed.x*transformed.x;'); };
  const cil = (R, l, m, seg = 1) => { const g = new T.CylinderGeometry(R, R, l, 40, seg); g.rotateZ(Math.PI / 2); return new T.Mesh(g, m); };
  barra.add(cil(.085, 4.5, aceroEje, 40)); escena.add(barra);
  const lados = [1, -1].map((s) => { const g = new T.Group(), m = cil(.165, 2.3, acero), c = cil(.29, .16, acero), tapa = cil(.18, .05, new T.MeshPhysicalMaterial({ color: '#0a0a0e', roughness: .3, clearcoat: 1 })); m.position.x = s * 1.15; tapa.position.x = s * 2.32; g.add(m, c, tapa); barra.add(g); return { s, g }; });
  const rotulo = (() => { const c = document.createElement('canvas'); c.width = c.height = 768; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
    const pinta = () => { const x = c.getContext('2d'); x.clearRect(0, 0, 768, 768); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 112px Titulos, sans-serif';
      for (const base of [0, Math.PI]) [...'LODE'].forEach((l, i) => { x.save(); x.translate(384, 384); x.rotate(base + (i - 1.5) * .37); x.translate(0, -262); x.fillText(l, 0, 0); x.restore(); }); t.needsUpdate = true; };
    pinta(); document.fonts.load('900 112px Titulos', 'LODE').then(pinta).catch(() => {}); return t; })();
  const DISCOS = [[1.62, .3, '#0826d8'], [1.62, .3, '#c00418'], [1.62, .3, '#3c08ae'], [1.36, .26, '#e0086e'], [1.1, .24, '#07080c'], [.84, .2, '#c9cedb'], [.64, .18, '#0826d8']];
  let sitio = .24;
  DISCOS.forEach(([R, g, color], j) => {
    const h = g / 2, perfil = [[.17, -h], [.4, -h], [.46, -h * .5], [R - .3, -h * .5], [R - .22, -h], [R - .05, -h], [R, -h * .7], [R, h * .7], [R - .05, h], [R - .22, h], [R - .3, h * .5], [.46, h * .5], [.4, h], [.17, h]].map(([a, b]) => new T.Vector2(R < .8 ? Math.max(a, a > .4 ? .47 : a) : a, b));
    const geo = new T.LatheGeometry(perfil, 72); geo.rotateZ(-Math.PI / 2); geo.computeVertexNormals();
    const mat = new T.MeshPhysicalMaterial({ color, roughness: .5, metalness: 0, clearcoat: .55, clearcoatRoughness: .22, envMapIntensity: .55, side: T.DoubleSide }), aro = cil(.4, g + .02, acero);
    const mR = new T.MeshBasicMaterial({ map: rotulo, transparent: true, depthWrite: false, color: j === 5 ? '#0b1030' : '#fff', polygonOffset: true, polygonOffsetFactor: -2 });
    sitio += h; lados.forEach(({ s, g: lado }) => {
      const d = new T.Group(), cara2 = new T.Mesh(new T.PlaneGeometry((R - .26) * 2, (R - .26) * 2), mR); cara2.rotation.y = s * Math.PI / 2; cara2.position.x = s * (h * .5 + .008);
      d.add(new T.Mesh(geo, mat), aro.clone()); if (R > 1) d.add(cara2); lado.add(d); discos.push({ d, j, s, x: sitio });
    }); sitio += h + .02;
  });

  /* ---------- estado ---------- */
  const luces = [new T.Color(AZUL), new T.Color(ROJO), new T.Color('#2a10a0')], meta = luces.map((c) => c.clone());
  const PAL = { inicio: [AZUL, ROJO, '#2a10a0'], v: [[AZUL, VIOLETA, '#1230c0'], [MAGENTA, VIOLETA, AZUL], [ROJO, '#1d2dff', '#b00a1e'], [VIOLETA, MAGENTA, AZUL]], d: [[AZUL, '#0a1a7a', '#1030d0'], [ROJO, '#5a0410', '#c00a20'], [VIOLETA, '#1d2dff', '#5a16d6'], [MAGENTA, '#5a16d6', '#d0127a'], [AZUL, ROJO, '#1a1a40'], ['#9fb4ff', AZUL, '#3040a0'], [AZUL, VIOLETA, '#1030d0']], ent: [ROJO, '#8a0a4a', '#c00a20'], fin: [VIOLETA, MAGENTA, AZUL] };
  const dedo = { x: 9, y: 9, f: 0, lx: 0, ly: 0 }, salto = { y: 0, v: 0, golpe: 0, n: 0 };
  let hueco = [{ y: 1.3, e: .98 }, { y: 1.3, e: .98 }], lento = 0, cuantos = 0, encendido = 0;
  const aplicaDpr = () => { r.setPixelRatio(dpr); r.setSize(wPx, hPx, false); cuentas.u.px.value = hPx * dpr * 1.866; };

  return {
    ambiente,
    mide(w, h, libre) { wPx = w; hPx = h; cam.aspect = w / h; cam.updateProjectionMatrix(); W = 10 * w / h; ancha = w >= 900 && w > h; uf.asp.value = w / h; uf.n.value = Math.round(ancha ? w / 30 : 19); uf.ancha.value = ancha ? 1 : 0; cuentas.u.asp.value = w / h;
      // el teléfono ocupa justo el hueco entre la marca y el texto más largo de su capítulo
      hueco = ['tel', 'ent'].map((q) => { const arriba = 5 - 62 / h * 10, abajo = 5 - (libre[q] - 16) / h * 10, alto = arriba - abajo; return ancha ? { y: 0, e: 1.32 } : { y: (arriba + abajo) / 2, e: cl(Math.min(alto / 6.25, W / 3.5), .45, 1.05) }; }); if (!ancha && w < 900) dpr = Math.min(dpr, 2); aplicaDpr(); },
    toca(x, y, f) { dedo.x = x / wPx * 2 - 1; dedo.y = 1 - y / hPx * 2; dedo.f = Math.max(dedo.f, f); },
    despierta() { const c = clips[activo]; if (c && c.v.paused) c.v.play().catch(() => {}); },
    calla() { clips.forEach((c) => c.v.pause()); activo = -1; },
    pinta(t, dt, { p, sube, cierre, tel: iT, disco, ent, vel }) {
      const ini = sua(p.historia, -.28, 0), quien = p.barra < -.05 ? 'tel' : p.entrenadores < -.12 ? 'bar' : p.final < -.12 ? 'ent' : 'fin';
      encendido = Math.min(1, encendido + dt / 1.1);
      dedo.f *= Math.exp(-dt * 1.7); dedo.lx += ((dedo.f > .02 ? cl(dedo.x, -1, 1) : 0) - dedo.lx) * (1 - Math.exp(-dt * 4)); dedo.ly += ((dedo.f > .02 ? cl(dedo.y, -1, 1) : 0) - dedo.ly) * (1 - Math.exp(-dt * 4));

      /* hélice → teléfono */
      const arma = sua(p.historia, .5, 1.12), k = cl((p.historia - .52) / .44), nace = cl((p.historia - .76) / .36), solido = nace >= 1;
      gHelice.position.set(ancha ? W * .2 : .1, ancha ? 0 : mez(-.75, 1.5, ini), mez(1.2, -1.5, ini));
      gHelice.rotation.set(.32, 0, mez(-.62, -1.05, ini)); gHelice.scale.setScalar(ancha ? 1.25 : 1); gHelice.updateMatrixWorld();
      // en la cuenta regresiva regresa la hélice y la página termina donde empezó
      if (cierre > 0) { gHelice.position.set(ancha ? W * .36 : .1, (ancha ? .9 : 2.5) - (1 - cierre) * 10, -1.2); gHelice.rotation.set(.32, 0, -.95); gHelice.updateMatrixWorld(); }
      const c = cuentas.u; c.giro.value = t * .32 + p.historia * 3; c.k.value = cierre > 0 ? 0 : k; c.nace.value = cierre > 0 ? 0 : nace; c.fuerza.value = dedo.f; c.dedo.value.set(dedo.x, dedo.y); c.t.value = t;
      cuentas.p.visible = !solido || cierre > 0; cuentas.p.scale.setScalar(1);
      // el nombre se encoge hacia la esquina, donde queda la marca
      const kn = sua(p.historia, -.28, -.1), an = ancha ? W * .46 : W * .9; nombre.visible = kn < 1;
      nombre.scale.setScalar(mez(an, an * .4, kn) * 1.16); nombre.position.set(ancha ? mez(-W * .2, -W * .4, kn) * 1.1 : mez(0, -W * .26, kn), mez(ancha ? 2.4 : 3.75, 5.2, kn), -3); mLogo.opacity = encendido * (1 - sua(kn, .55, 1));

      /* teléfono */
      const baseX = ancha ? W * .22 : 0;
      const enEnt = quien === 'ent' || quien === 'fin' || (quien === 'bar' && p.entrenadores > -.5), { y: baseY, e: esc } = hueco[enEnt ? 1 : 0], gira = (x) => sua(x, -.36, .06);
      let vueltas = 0, ver = -1, entra = 1, sale2 = 0;
      if (!enEnt) { for (let i = 0; i < 4; i++) vueltas += gira(iT - i); ver = Math.round(vueltas) - 1; entra = arma; sale2 = sua(p.barra, -.2, -.01); }
      else { for (let i = 0; i < 2; i++) vueltas += gira(ent - i); ver = Math.round(vueltas) - 1; entra = sua(p.entrenadores, -.22, -.01); sale2 = sua(p.final, -.77, -.1); }
      const medio = Math.sin((vueltas % 1) * Math.PI), quieto = 1 - medio;
      tel.visible = (nace > 0 || enEnt) && sale2 < .999 && (enEnt ? entra > .001 : true);
      tel.position.set(baseX + (enEnt ? (1 - entra) * W * .9 : 0) - sale2 * W * (ancha ? .5 : 1.1), baseY + sube[enEnt ? 'entrenadores' : 'telefono'] * 10 + sale2 * 1.5 + Math.sin(t * .9) * .05 - (enEnt ? 0 : (1 - entra) * .6), medio * -1.6 - sale2 * 2);
      tel.rotation.set(.05 - dedo.ly * .14 + medio * .12 + cl(vel, -.5, .5) * .5, vueltas * PI2 + (enEnt ? (1 - entra) * -2.2 : (1 - entra) * -.9) - sale2 * 2.4 + (Math.sin(t * .55) * .13 + (ancha ? -.2 : 0)) * quieto + dedo.lx * .28, medio * .1 + sale2 * .3);
      tel.scale.setScalar(esc); tel.updateMatrixWorld(); uN.nace.value = enEnt ? 1 : nace; uN.piso.value.set(tel.position.y, 6 * esc);
      if (!enEnt) { if (p.historia > .2) cerca(0); corre(tel.visible && sale2 < .8 ? ver : -1); } else corre(-1);
      if (p.barra > .4 && !capturas) capturas = fotos.map((f) => imagen(f.currentSrc || f.src));
      uP.m.value = ver < 0 ? tLogo : enEnt ? (capturas && capturas[ver].lista ? capturas[ver] : tLogo) : cara(ver);
      uP.luz.value = 1; uP.brillo.value = mez(-.6, 2, cl((vueltas % 1) * 2 - 1) || ((t * .16) % 1.6));

      /* barra */
      const fin = quien === 'fin' || (quien === 'ent' && p.final > -.6), puestos = fin ? 9 : disco;
      let sentados = 0;
      discos.forEach((o) => { const q = cl((puestos - o.j + .3) / .5), e = sale(q); o.d.visible = q > 0; o.d.position.x = o.s * (o.x + (1 - e) * (1 - e * .2) * 6.5); o.d.rotation.x = (1 - e) * 7 + o.j * .35; if (q >= .93) sentados = Math.max(sentados, o.j + 1); });
      if (sentados > salto.n && !fin) { salto.v = -3.4 - sentados * .25; salto.golpe = 1; } salto.n = sentados;
      salto.v += (-salto.y * 190 - salto.v * 11) * dt; salto.y += salto.v * dt; salto.golpe *= Math.exp(-dt * 5);
      let doblez = .006 + cl(puestos / 7) * .012 - salto.y * .06;
      if (fin) {
        // sube al pecho, se detiene, y se empuja sobre la cabeza
        const f = p.final, sube = sua(f, -.55, .02), empuja = sua(f, .16, .58), prisa = Math.sin(cl((f - .16) / .42) * PI2); barra.visible = f > -.56 && f < 2.2;
        const s = ancha ? 1.02 : W * 1.0 / 8.1, alto = ancha ? 1.9 : 2.3;
        barra.position.set(0, mez(-7.5, ancha ? -2.2 : -.6, sube) + empuja * (alto - (ancha ? -2.2 : -.6)) + Math.sin(t * 1.3) * .04 + Math.max(0, f - 1) * 11, 0); barra.scale.setScalar(s);
        barra.rotation.set(0, mez(.95, -.62, sua(f, -.4, .95)) + dedo.lx * .2, Math.sin(t * .8) * .012); doblez = .02 + (f < 1 ? prisa * .03 : 0) + Math.sin(t * 2.6) * .0015;
      } else {
        const llega = sua(p.barra, -.19, .03), va = sua(p.entrenadores, -.31, -.03), ang = mez(-1.18, ancha ? -1.02 : -.8, cl(disco / 7)) + dedo.lx * .16; barra.visible = llega > .001 && va < .999;
        const s = ancha ? 1.25 : 1.02 * Math.min(1, W / 4.4), cx = 3.1 * s; // el lado cercano queda al centro
        barra.scale.setScalar(s); barra.rotation.set(.1 - dedo.ly * .08, ang, -.05);
        barra.position.set((ancha ? W * .27 : .12) - Math.cos(ang) * cx - va * W, (ancha ? .1 : 1.75) - (1 - llega) * 8 + salto.y * .5 + sube.barra * 10 + va * 1.5, Math.sin(ang) * cx + .3 + va * 2);
      }
      dobla.value = doblez;
      lados.forEach(({ s, g }) => { const x = 2.25; g.position.set(s * x, -doblez * x * x, 0); g.rotation.z = -s * Math.atan(2 * doblez * x); });

      /* luz de cada capítulo */
      const pal = cierre > .35 ? PAL.inicio : quien === 'fin' ? PAL.fin : quien === 'ent' ? PAL.ent : quien === 'bar' ? PAL.d[cl(Math.floor(disco), 0, 6)] : ver >= 0 && p.telefono > -.2 ? PAL.v[cl(ver, 0, 3)] : PAL.inicio;
      const kc = 1 - Math.exp(-dt * 3.4); luces.forEach((l, i) => l.lerp(meta[i].set(pal[i]), kc));
      uf.c1.value.copy(luces[0]); uf.c2.value.copy(luces[1]); uf.c3.value.copy(luces[2]); l1.color.copy(luces[0]); l2.color.copy(luces[1]);
      uf.t.value = t; uf.y.value = scrollY / Math.max(1, hPx); uf.vel.value += (cl(vel, -.4, .4) - uf.vel.value) * (1 - Math.exp(-dt * 8)); uf.golpe.value = salto.golpe; uf.foco.value.set(ancha ? .7 : .5, ancha ? .5 : .64);
      cam.position.y = salto.golpe * Math.sin(t * 70) * .03; r.render(escena, cam);

      /* si el teléfono no alcanza la fluidez, baja la nitidez */
      lento += dt; if (++cuantos === 45) { if (lento / 45 > 1 / 42 && dpr > 1) { dpr = Math.max(1, dpr - .3); aplicaDpr(); } lento = cuantos = 0; }
    }
  };
}
