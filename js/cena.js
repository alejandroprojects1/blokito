// Cena 3D: laboratório com luz pré-calculada, mesa da arena, câmeras e qualidade gráfica.
import * as T from '../lib/three.js';
import { MESA } from './mundo.js';
import { Carro3D } from './carro3d.js';
import { preparaObjetos, criaObjeto, animaObjeto, caixaRed } from './objetos3d.js';
export class Cena {
  constructor(canvas, q) {
    this.q = q; const alta = q === 'alta'; this.r = new T.WebGLRenderer({ canvas, antialias: !alta, powerPreference: 'high-performance' }); this.dpr = Math.min(devicePixelRatio || 1, { alta: 2, media: 1.6, leve: 1 }[q]); this.r.setPixelRatio(this.dpr); this.r.toneMapping = T.NeutralToneMapping; this.r.toneMappingExposure = 1.08; this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap;
    this.s = new T.Scene(); this.s.background = new T.Color('#cfd6da'); this.c = new T.PerspectiveCamera(38, 1, 3, 3000); this.c.position.set(60, 150, 270); this.o = new T.OrbitControls(this.c, canvas); Object.assign(this.o, { enableDamping: true, dampingFactor: .08, minDistance: 40, maxDistance: 1100, maxPolarAngle: 1.5, enablePan: false, rotateSpeed: .7, zoomSpeed: .8 }); this.modo = 'livre'; this.t = 0; this.objs = new T.Group(); this.s.add(this.objs); this.area = null; this.alvo = new T.Vector3(); this.o.addEventListener('start', () => { this.mexeu = true; this.voo = null; });
    if (alta) { const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); this.comp = new T.EffectComposer(this.r, rt); this.comp.addPass(new T.RenderPass(this.s, this.c)); this.bloom = new T.UnrealBloomPass(new T.Vector2(4, 4), .16, .5, 2.1); this.comp.addPass(this.bloom); this.comp.addPass(new T.OutputPass()); }
  }
  async carrega(avisa = () => {}) {
    const L = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder), TL = new T.TextureLoader(), suf = this.q === 'alta' ? '' : '_m'; let feito = 0; const total = 14, ok = x => { avisa(++feito / total); return x; };
    const tx = n => TL.loadAsync(`recursos/tex/${n}.webp`).then(t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = this.q === 'alta' ? 8 : 4; return ok(t); }); this.carro = new Carro3D(this);
    const G = ['chao', 'paredes', 'teto', 'moveis', 'objetos', 'plantas'], [sala, pano, fora, ...tex] = await Promise.all([L.loadAsync('recursos/sala.glb').then(ok), new T.HDRLoader().loadAsync('recursos/pano.hdr').then(ok), tx('fora'), ...G.map(g => tx(g + (['teto', 'plantas'].includes(g) ? '' : suf))), this.carro.carrega(L, tx), preparaObjetos(L, tx)]);
    pano.mapping = T.EquirectangularReflectionMapping; const pm = new T.PMREMGenerator(this.r); this.s.environment = pm.fromEquirectangular(pano).texture; this.s.environmentIntensity = 1.0; pano.dispose(); pm.dispose();
    // sala: luz já calculada no Blender, só mostramos a textura
    const luz = await fetch('recursos/luz.json').then(r => r.json()); this.sala = {}; sala.scene.scale.setScalar(100); this.s.add(sala.scene); sala.scene.traverse(m => {
      if (!m.isMesh) return; const n = m.name.replace(/_\d+$/, '').split('_')[0], pai = G.includes(m.name) ? m.name : G.includes(m.parent?.name) ? m.parent.name : m.name.startsWith('luzes') || m.parent?.name === 'luzes' ? 'luzes' : n; const i = G.indexOf(pai);
      if (i >= 0) { const t = tex[i]; t.flipY = false; if (pai === 'chao') m.material = new T.MeshStandardMaterial({ color: 0, emissive: '#fff', emissiveMap: t, emissiveIntensity: luz.k, roughness: .42, envMapIntensity: .55 }); else m.material = new T.MeshBasicMaterial({ map: t, color: new T.Color(luz.k, luz.k, luz.k), side: pai === 'plantas' ? T.DoubleSide : T.FrontSide }); (this.sala[pai] ||= []).push(m); m.receiveShadow = false; }
      else { const c = { neon: ['#fff0c4', 4], neon2: ['#f2fdff', 4], led_tira: ['#fff1d8', 5], led: ['#fff1d8', 5], lamp: ['#fff0d2', 5] }[m.material.name] || ['#fff', 3]; m.material = new T.MeshBasicMaterial({ color: new T.Color(c[0]).multiplyScalar(c[1]) }); (this.sala[m.material.name === 'lamp' ? 'teto' : 'luzes'] ||= []).push(m); }
    });
    const jan = new T.Mesh(new T.PlaneGeometry(1900, 950), new T.MeshBasicMaterial({ map: fora, color: new T.Color(luz.kf, luz.kf, luz.kf) })); jan.position.set(-640, 130, 0); jan.rotation.y = Math.PI / 2; this.s.add(jan);
    this.mesa(await TL.loadAsync('recursos/tex/madeira.webp')); this.s.add(this.carro.g); return this;
  }
  mesa(mad) {
    mad.colorSpace = T.SRGBColorSpace; mad.wrapS = mad.wrapT = T.RepeatWrapping; mad.anisotropy = 8; const mt = new T.MeshPhysicalMaterial({ map: mad, roughness: .5, clearcoat: .25, clearcoatRoughness: .4, color: '#f2f0f2' }), L = MESA.L / 2, A = MESA.A / 2; const pe = (w, d, x, z) => { const m = new T.Mesh(caixaRed(w, 11, d, .9, 110), mt); m.position.set(x, -.5, z); m.castShadow = m.receiveShadow = true; this.s.add(m); };
    pe(6, MESA.A + 12, -L - 3, 0); pe(6, MESA.A + 12, L + 3, 0); pe(MESA.L, 6, 0, -A - 3); pe(MESA.L, 6, 0, A + 3);
    const S = this.q === 'alta' ? 16 : this.q === 'media' ? 11 : 7; this.S = S; this.tapete = new T.Mesh(new T.PlaneGeometry(MESA.L, MESA.A), new T.MeshStandardMaterial({ roughness: .78, metalness: 0, envMapIntensity: .9 })); this.tapete.rotation.x = -Math.PI / 2; this.tapete.receiveShadow = true; this.s.add(this.tapete);
    const k = this.k = new T.DirectionalLight('#fff4e6', 2.5); k.position.set(-150, 260, 95); k.castShadow = true; const n = this.q === 'alta' ? 4096 : 2048; k.shadow.mapSize.set(n, n); Object.assign(k.shadow.camera, { left: -150, right: 150, top: 125, bottom: -125, near: 60, far: 560 }); k.shadow.bias = -.0004; k.shadow.normalBias = .12; k.shadow.radius = this.q === 'alta' ? 5 : 3; this.s.add(k, k.target);
  }
  usaTapete(T2) { const m = this.tapete.material; if (m.map?.image !== T2.cv) { m.map?.dispose(); m.map = new T.CanvasTexture(T2.cv); m.map.colorSpace = T.SRGBColorSpace; m.map.anisotropy = this.q === 'alta' ? 16 : 8; m.needsUpdate = true; } m.map.needsUpdate = true; }
  usaMundo(m) { this.m = m; if (this.papel) { this.papel = null; this.conf.visible = false; } for (const g of [...this.objs.children]) { g.traverse(x => { if (x.isMesh && x.geometry && x.geometry !== undefined && x.scale.x === 1) x.geometry.dispose(); }); this.objs.remove(g); } for (const o of m.objetos) this.objs.add(criaObjeto(o)); }
  novoObjeto(o) { this.objs.add(criaObjeto(o)); }
  tiraObjeto(o) { const g = this.objs.children.find(g => g.userData.o === o); if (g) this.objs.remove(g); }
  // área livre da tela (o resto fica embaixo do editor)
  mostraEm(x, y, w, h) { this.area = { x, y, w, h }; this.ajusta(); }
  ajusta() {
    const W = innerWidth, H = innerHeight, a = this.area || { x: 0, y: 0, w: W, h: H }; this.r.setPixelRatio(this.dpr); this.r.setSize(W, H, false); if (this.comp) { this.comp.setPixelRatio(this.dpr); this.comp.setSize(W, H); } this.c.aspect = W / H; this.c.setViewOffset(W, H, W / 2 - (a.x + a.w / 2), H / 2 - (a.y + a.h / 2), W, H); this.c.updateProjectionMatrix();
    const tv = Math.tan(this.c.fov * Math.PI / 360), th = tv * a.w / H, t2 = tv * a.h / H; this.dist = Math.min(1100, Math.max(146 / th, 96 / t2)); this.tv = t2; this.th = th;
  }
  camera(modo, seco) {
    this.modo = modo; this.mexeu = false; const D = this.dist || 300, p = new T.Vector3(), a = new T.Vector3(0, 0, 0); this.c.near = modo === 'carro' ? .8 : 3; this.o.enabled = modo === 'livre' || modo === 'seguir' || modo === 'casa'; this.o.autoRotate = modo === 'casa'; this.o.autoRotateSpeed = .55; this.o.minDistance = modo === 'casa' ? 36 : 40;
    if (modo === 'livre') { p.set(0, .8, .64).normalize().multiplyScalar(D); p.z = Math.min(p.z, 327); a.set(0, 0, 4); } if (modo === 'topo') { const d = Math.max(MESA.L / 2 + 10, (MESA.A / 2 + 10) * this.th / this.tv) / this.th; p.set(0, d, .01); } if (modo === 'casa') { const m = this.m.r; a.set(m.x, 7, -m.y); p.set(30, 13.5, 42).normalize().multiplyScalar(Math.max(62, 21 / this.th)).add(a); }
    if (modo === 'seguir') { const m = this.m.r, d = Math.max(95, 34 / this.th); a.set(m.x, 5, -m.y); p.set(m.x - Math.cos(m.a) * d * .8, d * .62, -m.y + Math.sin(m.a) * d * .8); this.ultA = m.a; }
    if (modo === 'carro') return this.c.updateProjectionMatrix(); this.voo = { t: 0, p0: this.c.position.clone(), a0: this.o.target.clone(), p, a, d: seco ? 0 : .9 }; this.c.updateProjectionMatrix();
  }
  quadro(dt, rodando) {
    this.t += dt; const m = this.m; if (!m) return; this.carro.atualiza(m, dt, rodando); for (const g of this.objs.children) { if (g.userData.jan) g.userData.aceso = m.dados.entregas?.has(g.userData.o.cor); animaObjeto(g, this.t); }
    if (this.voo) { const v = this.voo; v.t += dt; const k = v.d ? Math.min(1, v.t / v.d) : 1, e = k * k * (3 - 2 * k); this.c.position.lerpVectors(v.p0, v.p, e); this.o.target.lerpVectors(v.a0, v.a, e); if (k >= 1) this.voo = null; }
    else if (this.modo === 'seguir' || this.modo === 'casa') { const d = new T.Vector3(m.r.x, 5, -m.r.y).sub(this.o.target).multiplyScalar(Math.min(1, dt * 5)); this.o.target.add(d); this.c.position.add(d); if (!this.mexeu && this.modo === 'seguir') { let g = m.r.a - this.ultA; g = Math.atan2(Math.sin(g), Math.cos(g)) * Math.min(1, dt * 2); this.ultA += g; this.c.position.sub(this.o.target).applyAxisAngle(new T.Vector3(0, 1, 0), g).add(this.o.target); } }
    { const P = this.c.position; P.x = Math.max(-398, Math.min(398, P.x)); P.z = Math.max(-338, Math.min(328, P.z)); P.y = Math.max(4, P.y); }
    if (this.modo === 'carro') { const [x, y] = m.emMundo(1, 0), [ax, ay] = m.emMundo(60, 0); this.c.position.set(x, 19, -y); this.c.lookAt(ax, 1, -ay); } else if (this.modo === 'topo') { this.c.up.set(0, 0, -1); this.c.lookAt(0, 0, 0); this.c.up.set(0, 1, 0); } else this.o.update(dt);
    const P = this.c.position, alto = P.y > 205; for (const x of this.sala.teto || []) x.visible = !alto;
    this.chuva(dt); if (this.comp) this.comp.render(dt); else this.r.render(this.s, this.c);
  }
  // confete quando a missão termina
  festa(x, y) {
    const N = this.q === 'leve' ? 90 : 190; if (!this.conf) { this.conf = new T.InstancedMesh(new T.PlaneGeometry(1.9, 1.15), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .5 }), N); this.conf.castShadow = true; this.conf.frustumCulled = false; const c = new T.Color(); for (let i = 0; i < N; i++) this.conf.setColorAt(i, c.set(['#1261e6', '#ffb000', '#e5322d', '#17a34a', '#d9377f', '#7a4fe0'][i % 6])); this.s.add(this.conf); }
    this.papel = Array.from({ length: N }, (_, i) => { const a = Math.random() * 6.28, v = 20 + Math.random() * 75; return { p: [x, 12, -y], v: [Math.cos(a) * v, 110 + Math.random() * 120, Math.sin(a) * v], r: [Math.random() * 6, Math.random() * 6, 0], w: [Math.random() * 9 - 4, Math.random() * 9 - 4], y: .15 + i * .004 }; }); this.tFesta = 0; this.conf.visible = true;
  }
  chuva(dt) {
    if (!this.papel) return; this.tFesta += dt; const m = this._m ||= new T.Object3D(), h = Math.min(dt, .04), some = Math.max(0, Math.min(1, 7.5 - this.tFesta)); this.papel.forEach((q, i) => { if (q.p[1] > q.y) { q.v[1] -= 230 * h; for (let k = 0; k < 3; k++) { q.v[k] *= 1 - h * (k === 1 && q.v[1] < 0 ? 5 : 1.6); q.p[k] += q.v[k] * h; } q.r[0] += q.w[0] * h; q.r[1] += q.w[1] * h; if (q.p[1] <= q.y) { q.p[1] = q.y; q.r[0] = -Math.PI / 2; q.r[2] = q.r[1]; q.r[1] = 0; } } m.position.set(...q.p); m.rotation.set(...q.r); m.scale.setScalar(some || .001); m.updateMatrix(); this.conf.setMatrixAt(i, m.matrix); }); this.conf.instanceMatrix.needsUpdate = true; if (!some) { this.papel = null; this.conf.visible = false; }
  }
  // posição na tela de um ponto da mesa
  naTela(x, y, h = 0) { const v = new T.Vector3(x, h, -y).project(this.c); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
  // onde o dedo toca no tapete (cm)
  toca(px, py) { const v = new T.Vector2(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2), r = new T.Raycaster(); r.setFromCamera(v, this.c); const p = new T.Vector3(); return r.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), p) ? [p.x, -p.z] : null; }
}
