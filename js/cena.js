// Cena 3D: laboratório com luz pré-calculada, mesa da arena, câmeras e qualidade gráfica.
import * as T from '../lib/three.js';
import { MESA } from './mundo.js';
import { Carro3D } from './carro3d.js';
import { preparaObjetos, criaObjeto, animaObjeto, caixaRed } from './objetos3d.js';
const ESTUDIO = 7;
export class Cena {
  constructor(canvas, q) {
    this.q = q; const alta = q === 'alta'; this.r = new T.WebGLRenderer({ canvas, antialias: !alta, powerPreference: 'high-performance' }); this.dpr = Math.min(devicePixelRatio || 1, { alta: 2, media: 1.6, leve: 1 }[q]); this.r.setPixelRatio(this.dpr); this.r.toneMapping = T.NeutralToneMapping; this.r.toneMappingExposure = 1.08; this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap; this.r.shadowMap.autoUpdate = false;
    this.s = new T.Scene(); this.s.background = new T.Color('#cfd6da'); this.c = new T.PerspectiveCamera(38, 1, 3, 3000); this.c.position.set(60, 150, 270); this.o = new T.OrbitControls(this.c, canvas); Object.assign(this.o, { enableDamping: true, dampingFactor: .08, minDistance: 40, maxDistance: 1100, maxPolarAngle: 1.5, enablePan: false, rotateSpeed: .7, zoomSpeed: .8 }); this.modo = 'livre'; this.t = 0; this.objs = new T.Group(); this.s.add(this.objs); this.area = null; this.alvo = new T.Vector3(); this.o.addEventListener('start', () => { this.mexeu = true; this.voo = null; });
    if (alta) { const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }); this.comp = new T.EffectComposer(this.r, rt); this.comp.addPass(new T.RenderPass(this.s, this.c)); this.bloom = new T.UnrealBloomPass(new T.Vector2(4, 4), .16, .5, 2.1); this.comp.addPass(this.bloom); this.comp.addPass(new T.OutputPass()); }
  }
  async carrega(avisa = () => {}) {
    const L = new T.GLTFLoader().setMeshoptDecoder(T.MeshoptDecoder), TL = new T.TextureLoader(), suf = this.q === 'alta' ? '' : '_m'; let feito = 0, total = 0; const ok = p => { total++; return p.then(x => { avisa(++feito / total); return x; }); }, jaTem = {};
    const tx = n => jaTem[n] ||= ok(TL.loadAsync(`recursos/tex/${n}.webp`).then(async t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = this.q === 'alta' ? 8 : 4; try { await t.image.decode?.(); } catch { /* decodifica na hora de usar */ } return t; })); this.carro = new Carro3D(this);
    const G = ['chao', 'paredes', 'teto', 'moveis', 'objetos', 'plantas'], [sala, pano, fora, ...tex] = await Promise.all([ok(L.loadAsync('recursos/sala.glb')), ok(new T.HDRLoader().loadAsync('recursos/pano.hdr')), tx('fora'), ...G.map(g => tx(g + (['teto', 'plantas'].includes(g) ? '' : suf))), this.carro.carrega(L, tx), preparaObjetos(L, tx)]);
    pano.mapping = T.EquirectangularReflectionMapping; const pm = new T.PMREMGenerator(this.r); this.estudio(pano); this.s.environment = pm.fromEquirectangular(pano).texture; this.s.environmentIntensity = 1.0; pano.dispose(); pm.dispose();
    // sala: luz já calculada no Blender, só mostramos a textura
    const luz = await fetch('recursos/luz.json').then(r => r.json()); this.sala = {}; sala.scene.scale.setScalar(100); this.s.add(sala.scene); sala.scene.traverse(m => {
      if (!m.isMesh) return; const n = m.name.replace(/_\d+$/, '').split('_')[0], pai = G.includes(m.name) ? m.name : G.includes(m.parent?.name) ? m.parent.name : m.name.startsWith('luzes') || m.parent?.name === 'luzes' ? 'luzes' : n; const i = G.indexOf(pai);
      if (i >= 0) { const t = tex[i]; t.flipY = false; if (pai === 'chao') m.material = new T.MeshStandardMaterial({ color: 0, emissive: '#fff', emissiveMap: t, emissiveIntensity: luz.k, roughness: .42, envMapIntensity: .55 }); else m.material = new T.MeshBasicMaterial({ map: t, color: new T.Color(luz.k, luz.k, luz.k), side: pai === 'plantas' ? T.DoubleSide : T.FrontSide }); (this.sala[pai] ||= []).push(m); m.receiveShadow = false; }
      else { const c = { neon: ['#fff0c4', 4], neon2: ['#f2fdff', 4], led_tira: ['#fff1d8', 5], led: ['#fff1d8', 5], lamp: ['#fff0d2', 5] }[m.material.name] || ['#fff', 3]; m.material = new T.MeshBasicMaterial({ color: new T.Color(c[0]).multiplyScalar(c[1]) }); (this.sala[m.material.name === 'lamp' ? 'teto' : 'luzes'] ||= []).push(m); }
    });
    const jan = new T.Mesh(new T.PlaneGeometry(1900, 950), new T.MeshBasicMaterial({ map: fora, color: new T.Color(luz.kf, luz.kf, luz.kf) })); jan.position.set(-640, -10, 0); jan.rotation.y = Math.PI / 2; this.s.add(jan);
    this.mesa(await tx('madeira')); this.s.add(this.carro.g); await this.aquece([...tex.slice(0, G.length), fora]); return this;
  }
  borracha() { const c = document.createElement('canvas'), n = 256; c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n); for (let i = 0; i < n * n; i++) { const X = i % n, Y = i / n | 0, v = 128 + (Math.random() - .5) * 150; d.data.set([v, v, v, 255], i * 4); } x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(MESA.L / 12, MESA.A / 12); t.anisotropy = 4; return t; }
  // acrescenta ao ambiente duas faixas de luz no alto, como em foto de carro: dá brilho à pintura
  estudio(p) {
    const { width: w, height: h, data: d } = p.image, f = T.DataUtils, som = (u0, u1, v0, v1, k) => { for (let j = Math.round(v0 * h); j < v1 * h; j++) for (let i = Math.round(u0 * w); i < u1 * w; i++) { const b = Math.min(1, 14 * Math.min(i / w - u0, u1 - i / w) / (u1 - u0), 5 * Math.min(j / h - v0, v1 - j / h) / (v1 - v0)), q = ((j * w + i) * 4); for (let c = 0; c < 3; c++) d[q + c] = f.toHalfFloat(f.fromHalfFloat(d[q + c]) + Math.max(0, b) * k * [1, .97, .92][c]); } };
    const alto = p.flipY ? v => v : v => 1 - v; for (const u of [.08, .58]) som(u, u + .34, Math.min(alto(.2), alto(.27)), Math.max(alto(.2), alto(.27)), ESTUDIO); p.needsUpdate = true;
  }
  mesa(mad) {
    mad.colorSpace = T.SRGBColorSpace; mad.wrapS = mad.wrapT = T.RepeatWrapping; mad.anisotropy = 8; const mt = new T.MeshPhysicalMaterial({ map: mad, roughness: .5, clearcoat: .25, clearcoatRoughness: .4, color: '#f2f0f2', envMap: this.s.environment, envMapIntensity: .8 }), L = MESA.L / 2, A = MESA.A / 2; const pe = (w, d, x, z) => { const m = new T.Mesh(caixaRed(w, 11, d, .9, 110), mt); m.position.set(x, -.5, z); m.castShadow = m.receiveShadow = true; this.s.add(m); };
    pe(6, MESA.A + 12, -L - 3, 0); pe(6, MESA.A + 12, L + 3, 0); pe(MESA.L, 6, 0, -A - 3); pe(MESA.L, 6, 0, A + 3);
    const S = this.q === 'alta' ? 16 : this.q === 'media' ? 11 : 7; this.S = S; this.tapete = new T.Mesh(new T.PlaneGeometry(MESA.L, MESA.A), new T.MeshStandardMaterial({ roughness: .74, metalness: 0, envMap: this.s.environment, envMapIntensity: .6, ...(this.q !== 'leve' && { bumpMap: this.borracha(), bumpScale: .8 }) })); this.tapete.rotation.x = -Math.PI / 2; this.tapete.receiveShadow = true; this.s.add(this.tapete);
    const k = this.k = new T.DirectionalLight('#fff4e6', 2.5); k.position.set(-150, 260, 95); k.castShadow = true; const n = this.q === 'alta' ? 4096 : 2048; k.shadow.mapSize.set(n, n); Object.assign(k.shadow.camera, { left: -150, right: 150, top: 125, bottom: -125, near: 60, far: 560 }); k.shadow.bias = -.0004; k.shadow.normalBias = .12; k.shadow.radius = this.q === 'alta' ? 5 : 3; this.s.add(k, k.target);
  }
  usaTapete(T2) { const m = this.tapete.material; if (m.map?.image !== T2.cv) { m.map?.dispose(); m.map = new T.CanvasTexture(T2.cv); m.map.colorSpace = T.SRGBColorSpace; m.map.anisotropy = this.q === 'alta' ? 16 : 8; m.needsUpdate = true; } m.map.needsUpdate = true; this.sujo = true; }
  usaMundo(m) { this.m = m; if (this.papel) { this.papel = null; this.conf.visible = false; } for (const g of [...this.objs.children]) this.joga(g); for (const o of m.objetos) this.objs.add(criaObjeto(o)); this.sujo = true; this.apagaRastro(); }
  joga(g) { this.objs.remove(g); g.traverse(x => { if (!x.isMesh) return; if (!x.geometry.userData.fica) x.geometry.dispose(); if (x.material.userData.so) x.material.dispose(); }); this.sujo = true; }
  novoObjeto(o) { this.objs.add(criaObjeto(o)); this.sujo = true; }
  tiraObjeto(o) { const g = this.objs.children.find(g => g.userData.o === o); if (g) this.joga(g); }
  // x, y, w, h: área livre, onde a mesa fica centralizada. cw, ch: tamanho do desenho (o que fica atrás do editor nem é desenhado)
  mostraEm(x, y, w, h, cw = innerWidth, ch = innerHeight) { this.area = { x, y, w, h, cw: Math.min(innerWidth, Math.ceil(cw)), ch: Math.min(innerHeight, Math.ceil(ch)) }; this.ajusta(); }
  ajusta() {
    const W = innerWidth, H = innerHeight, a = this.area || { x: 0, y: 0, w: W, h: H, cw: W, ch: H }, k = [a.cw, a.ch, this.dpr, !!this.comp].join(); this.cw = a.cw; this.ch = a.ch;
    if (k !== this.tam) { this.tam = k; Object.assign(this.r.domElement.style, { width: a.cw + 'px', height: a.ch + 'px' }); this.r.setPixelRatio(this.dpr); this.r.setSize(a.cw, a.ch, false); if (this.comp) { this.comp.setPixelRatio(this.dpr); this.comp.setSize(a.cw, a.ch); } }
    this.c.aspect = W / H; this.c.setViewOffset(W, H, W / 2 - (a.x + a.w / 2), H / 2 - (a.y + a.h / 2), a.cw, a.ch); this.c.updateProjectionMatrix(); this.sujo = true;
    const tv = Math.tan(this.c.fov * Math.PI / 360), th = tv * a.w / H, t2 = tv * a.h / H; this.dist = Math.min(1100, Math.max(146 / th, 96 / t2)); this.tv = t2; this.th = th;
  }
  camera(modo, seco) {
    this.modo = modo; this.mexeu = false; const D = this.dist || 300, p = new T.Vector3(), a = new T.Vector3(0, 0, 0); this.c.near = modo === 'carro' ? .8 : 3; this.o.enabled = modo === 'livre' || modo === 'seguir' || modo === 'casa'; this.o.autoRotate = modo === 'casa'; this.o.autoRotateSpeed = .55; this.o.minDistance = modo === 'casa' ? 36 : 40;
    if (modo === 'livre') { p.set(0, .8, .64).normalize().multiplyScalar(D); p.z = Math.min(p.z, 327); a.set(0, 0, 4); } if (modo === 'topo') { const d = Math.max(MESA.L / 2 + 10, (MESA.A / 2 + 10) * this.th / this.tv) / this.th; p.set(0, d, .01); } if (modo === 'casa') { const m = this.m.r; a.set(m.x, 7, -m.y); p.set(30, 13.5, 42).normalize().multiplyScalar(Math.max(62, 21 / this.th)).add(a); }
    if (modo === 'seguir') { const m = this.m.r, d = Math.max(95, 34 / this.th); a.set(m.x, 5, -m.y); p.set(m.x - Math.cos(m.a) * d * .8, d * .62, -m.y + Math.sin(m.a) * d * .8); this.ultA = m.a; }
    if (modo === 'carro') return this.c.updateProjectionMatrix(); this.voo = { t: 0, p0: this.c.position.clone(), a0: this.o.target.clone(), p, a, d: seco ? 0 : .9 }; this.c.updateProjectionMatrix();
  }
  quadro(dt, rodando) {
    this.t += dt; const m = this.m; if (!m) return false; this.carro.atualiza(m, dt, rodando); for (const g of this.objs.children) { if (g.userData.jan) g.userData.aceso = m.dados.entregas?.has(g.userData.o.cor); animaObjeto(g, this.t, dt, m); }
    if (this.voo) { const v = this.voo; v.t += dt; const k = v.d ? Math.min(1, v.t / v.d) : 1, e = k * k * (3 - 2 * k); this.c.position.lerpVectors(v.p0, v.p, e); this.o.target.lerpVectors(v.a0, v.a, e); if (k >= 1) this.voo = null; }
    else if (this.modo === 'seguir' || this.modo === 'casa') { const d = new T.Vector3(m.r.x, 5, -m.r.y).sub(this.o.target).multiplyScalar(Math.min(1, dt * 5)); this.o.target.add(d); this.c.position.add(d); if (!this.mexeu && this.modo === 'seguir') { let g = m.r.a - this.ultA; g = Math.atan2(Math.sin(g), Math.cos(g)) * Math.min(1, dt * 2); this.ultA += g; this.c.position.sub(this.o.target).applyAxisAngle(new T.Vector3(0, 1, 0), g).add(this.o.target); } }
    { const P = this.c.position; P.x = Math.max(-398, Math.min(398, P.x)); P.z = Math.max(-338, Math.min(328, P.z)); P.y = Math.max(4, P.y); }
    if (this.modo === 'carro') { const [x, y] = m.emMundo(1, 0), [ax, ay] = m.emMundo(60, 0); this.c.position.set(x, 19, -y); this.c.lookAt(ax, 1, -ay); } else if (this.modo === 'topo') { this.c.up.set(0, 0, -1); this.c.lookAt(0, 0, 0); this.c.up.set(0, 1, 0); } else this.o.update(dt);
    const P = this.c.position, alto = P.y > 205; for (const x of this.sala.teto || []) x.visible = !alto;
    this.chuva(dt); this.deixaRastro(m, rodando);
    // só desenha quando algo mudou; parado, fica num ritmo lento que basta para a bandeira e os olhos
    const q = this.c.quaternion, cam = P.x + P.y * 2.3 + P.z * 3.1 + (q.x + q.y * 2.1 + q.z * 3.7) * 400, andou = this.mudou(m), vivo = this.objs.children.some(g => g.userData.pano || g.userData.gira || g.userData.pato || g.userData.feixes) || this.carro.leques.some(l => l.q.visible); const agita = this.sujo || rodando || andou || this.papel || this.voo || Math.abs(cam - this.cam0) > 1e-3;
    this.folga = (this.folga || 0) + dt; if (!agita && this.folga < (vivo ? .03 : .064)) return false; this.folga = 0; this.cam0 = cam; this.vez = (this.vez || 0) + 1; if (this.sujo || andou || this.papel || vivo && this.vez % 3 === 0) this.r.shadowMap.needsUpdate = true; this.sujo = false;
    if (this.comp) this.comp.render(dt); else this.r.render(this.s, this.c); return agita;
  }
  mudou(m) { const i = this.carro.inc; let s = m.r.x + m.r.y * 3 + m.r.a * 7 + m.giroE + m.giroD * 1.7 + Math.round(i.x * 4e3) + Math.round(i.z * 4e3) * 3; for (const o of m.objetos) s += o.x * 1.3 + o.y * 2.1 + (o.a || 0) * 5 + (o.aberta || 0) * 9 + (o.sumiu ? 11 : 0) + (o.cor?.length || 0) * 13; const x = s !== this.sig; this.sig = s; return x; }
  // sobe texturas e compila materiais ainda na tela de carga: a primeira missão abre sem engasgo
  async aquece(tex) {
    for (const t of tex) { this.r.initTexture(t); await new Promise(k => setTimeout(k)); } const g = new T.Group(), P = { x: 0, y: 0, a: 0, id: 0 }; for (const o of [{ tipo: 'caixa', w: 9, h: 9 }, { tipo: 'parede', w: 9, h: 4 }, { tipo: 'lata', r: 3 }, { tipo: 'cone', r: 3 }, { tipo: 'bateria' }, { tipo: 'bandeira' }, { tipo: 'casa', w: 9, h: 9, cor: 0 }, { tipo: 'cancela' }, { tipo: 'placa', w: 9, h: 9, cor: 'verde' }, { tipo: 'semaforo', cor: 'verde' }, { tipo: 'torre' }, { tipo: 'tunel', w: 9, h: 40 }, { tipo: 'portico', h: 9 }, { tipo: 'pato', r: 3 }, { tipo: 'bola', r: 4 }, { tipo: 'gol', h: 9 }, { tipo: 'pedra', w: 9, h: 9 }, { tipo: 'castelo', w: 30, h: 30 }, { tipo: 'rival', w: 9, h: 9 }, { tipo: 'bau' }]) g.add(criaObjeto({ ...P, ...o })); this.criaPapel(); this.criaRastro(); this.objs.add(g); this.ajusta();
    try { if (this.comp) this.r.setRenderTarget(this.comp.renderTarget1); await this.r.compileAsync(this.s, this.c); } catch { /* compila na hora de usar */ } finally { this.r.setRenderTarget(null); } this.joga(g);
  }
  // pontinhos por onde o carrinho passou
  criaRastro() { const N = 700, m = this.rastro = new T.InstancedMesh(new T.CircleGeometry(.62, 14).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#18d2ff', transparent: true, opacity: .95, depthWrite: false }), N); m.count = 0; m.frustumCulled = false; m.renderOrder = 1; this.s.add(m); this.nR = 0; }
  apagaRastro() { if (this.rastro) { this.rastro.count = 0; this.nR = 0; this.pR = null; } }
  deixaRastro(m, rodando) { if (!this.comRastro || !rodando || !this.rastro) return; const { x, y } = m.r, u = this.pR; if (u && Math.hypot(x - u[0], y - u[1]) < 3) return; this.pR = [x, y]; const N = this.rastro.instanceMatrix.count; this.rastro.setMatrixAt(this.nR % N, (this._r ||= new T.Matrix4()).makeTranslation(x, .13, -y)); this.nR++; this.rastro.count = Math.min(N, this.nR); this.rastro.instanceMatrix.needsUpdate = true; }
  // confete quando a missão termina
  criaPapel() { const N = this.q === 'leve' ? 90 : 190; this.conf = new T.InstancedMesh(new T.PlaneGeometry(1.9, 1.15), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .5 }), N); this.conf.castShadow = true; this.conf.frustumCulled = false; const c = new T.Color(); for (let i = 0; i < N; i++) this.conf.setColorAt(i, c.set(['#1261e6', '#ffb000', '#e5322d', '#17a34a', '#d9377f', '#7a4fe0'][i % 6])); this.conf.visible = false; this.s.add(this.conf); }
  festa(x, y) {
    const N = this.conf.count;
    this.papel = Array.from({ length: N }, (_, i) => { const a = Math.random() * 6.28, v = 20 + Math.random() * 75; return { p: [x, 12, -y], v: [Math.cos(a) * v, 110 + Math.random() * 120, Math.sin(a) * v], r: [Math.random() * 6, Math.random() * 6, 0], w: [Math.random() * 9 - 4, Math.random() * 9 - 4], y: .15 + i * .004 }; }); this.tFesta = 0; this.conf.visible = true;
  }
  chuva(dt) {
    if (!this.papel) return; this.tFesta += dt; const m = this._m ||= new T.Object3D(), h = Math.min(dt, .04), some = Math.max(0, Math.min(1, 7.5 - this.tFesta)); this.papel.forEach((q, i) => { if (q.p[1] > q.y) { q.v[1] -= 230 * h; for (let k = 0; k < 3; k++) { q.v[k] *= 1 - h * (k === 1 && q.v[1] < 0 ? 5 : 1.6); q.p[k] += q.v[k] * h; } q.r[0] += q.w[0] * h; q.r[1] += q.w[1] * h; if (q.p[1] <= q.y) { q.p[1] = q.y; q.r[0] = -Math.PI / 2; q.r[2] = q.r[1]; q.r[1] = 0; } } m.position.set(...q.p); m.rotation.set(...q.r); m.scale.setScalar(some || .001); m.updateMatrix(); this.conf.setMatrixAt(i, m.matrix); }); this.conf.instanceMatrix.needsUpdate = true; if (!some) { this.papel = null; this.conf.visible = false; }
  }
  // posição na tela de um ponto da mesa
  naTela(x, y, h = 0) { const v = new T.Vector3(x, h, -y).project(this.c); return [(v.x + 1) / 2 * this.cw, (1 - v.y) / 2 * this.ch]; }
  // onde o dedo toca no tapete (cm)
  toca(px, py) { const v = new T.Vector2(px / this.cw * 2 - 1, 1 - py / this.ch * 2), r = new T.Raycaster(); r.setFromCamera(v, this.c); const p = new T.Vector3(); return r.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), p) ? [p.x, -p.z] : null; }
}
