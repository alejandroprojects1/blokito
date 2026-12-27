// O modelo 3D do Blokito: materiais, rodas, luzes, olhos, telinha e raios dos sensores.
import * as T from '../lib/three.js';
import { CARRO } from './mundo.js';
const COR_LED = { vermelho: '#ff2a1f', amarelo: '#ffb400', verde: '#23e05a', ciano: '#1fe0ff', azul: '#2b6bff', roxo: '#9a3dff', rosa: '#ff3fa0', branco: '#ffffff' }, BASE_LUZ = '#fff0c8';
export const PINTURAS = [['Clássico', '#1261e6', '#ffb000', '#eef2f6'], ['Lagoa', '#0fb5bd', '#ffd21c', '#e9fbfb'], ['Turbo', '#ee2f8b', '#17b9a4', '#fff0f7'], ['Marte', '#e9ebee', '#ff6a2a', '#ffffff'], ['Jaca', '#2f9e44', '#ffe066', '#f4ffe9'], ['Noturno', '#20242c', '#c6f135', '#3a404b'], ['Pitanga', '#e03131', '#fff4e0', '#ffd8d8'], ['Açaí', '#5f2ec4', '#ff9f1c', '#efe6ff']];
export class Carro3D {
  constructor(cena) { this.g = new T.Group(); this.cena = cena; this.t = 0; this.inc = { x: 0, vx: 0, z: 0, vz: 0, v: 0, w: 0 }; this.xis = false; this.usoD = { frente: -9, esquerda: -9, direita: -9 }; }
  async carrega(loader, tx) {
    const [glb, ao, aoR] = await Promise.all([loader.loadAsync('recursos/carro.glb'), tx('ao_corpo'), tx('ao_roda')]);
    for (const t of [ao, aoR]) { t.flipY = false; t.colorSpace = T.NoColorSpace; }
    this.mats = {}; const verniz = (c, r = .3) => new T.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 1, clearcoatRoughness: .08 }), st = (c, r, m = 0, e) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...(e && { emissive: c, emissiveIntensity: e }) });
    const DEF = { pintura: verniz('#1261e6'), pintura2: verniz('#ffb000'), teto: verniz('#eef2f6'), grafite: st('#262a31', .55), preto: st('#121418', .6), borracha: st('#1b1c1f', .88), metal: st('#d3d8df', .24, 1), metal_escuro: st('#6b727d', .36, 1), vidro: new T.MeshPhysicalMaterial({ color: '#0b141d', roughness: .05, clearcoat: 1, clearcoatRoughness: .02 }),
      luz_farol: st('#fff0c8', .3, 0, .35), luz_teto: st('#fff0c8', .3, 0, .35), luz_tras: st('#ff2020', .3, 0, .5), olho_anel: st('#4fe3ff', .3, 0, 1.6), olho_malha: st('#0c1116', .5, .3), tela: st('#04121a', .2), pcb: st('#0b7a75', .42), pcb_vermelha: st('#c0262d', .42), chip: st('#15171b', .4), dourado: st('#e2b64a', .3, 1), branco: st('#f7f9fc', .4),
      fio_vermelho: st('#e02b2b', .4), fio_amarelo: st('#ffc21a', .4), fio_verde: st('#22b455', .4), fio_azul: st('#2f7bff', .4), fio_laranja: st('#ff7a1a', .4), mola: st('#ff7a1a', .35, .2), pilha: st('#18a558', .4), led_placa: st('#3dff7a', .3, 0, 2) };
    this.corpo = new T.Group(); this.g.add(this.corpo); this.rodas = []; const dentro = new T.Group(); this.corpo.add(dentro);
    // peças miúdas (fios, chips, luzes) não projetam sombra: não mudam o desenho dela e custam caro
    const troca = (o, mapa, tag) => o.traverse(m => { if (!m.isMesh) return; const n = m.material.name, k = n + tag; if (!this.mats[k]) { const q = (DEF[n] || st('#888', .5)).clone(); q.name = n; if (n !== 'tela') { q.aoMap = mapa; q.aoMapIntensity = n.startsWith('pintura') || n === 'teto' ? 1 : .85; } this.mats[k] = q; } m.material = this.mats[k]; m.castShadow = tag ? /borracha|pintura2/.test(n) : !/^(fio_|luz_|olho_|led_|chip|dourado|pcb|tela|pilha)/.test(n); m.receiveShadow = true; });
    for (const o of [...glb.scene.children]) {
      if (o.name.startsWith('roda')) { const p = new T.Group(); p.position.copy(o.position); o.position.set(0, 0, 0); p.add(o); this.g.add(p); troca(o, aoR, '_r'); this.rodas.push({ p, esq: o.name.includes('_de') || o.name.includes('_te') }); }
      else { dentro.add(o); troca(o, ao, ''); }
    }
    // telinha no teto
    this.cv = document.createElement('canvas'); this.cv.width = 256; this.cv.height = 130; this.tt = new T.CanvasTexture(this.cv); this.tt.colorSpace = T.SRGBColorSpace; this.tt.flipY = false; const tl = this.mats.tela; tl.emissive = new T.Color('#fff'); tl.emissiveMap = this.tt; tl.emissiveIntensity = 1.1; this.escreve(null);
    // sombra de contato
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.shadowColor = '#000'; x.shadowBlur = 20; x.shadowOffsetX = 400; x.fillStyle = '#000'; x.beginPath(); x.roundRect(-380, 24, 88, 80, 14); x.fill(); x.fill(); const s = new T.CanvasTexture(c);
    this.sombra = new T.Mesh(new T.PlaneGeometry(37, 30), new T.MeshBasicMaterial({ map: s, transparent: true, opacity: .62, depthWrite: false, color: 0 })); this.sombra.rotation.x = -Math.PI / 2; this.sombra.position.y = .12; this.sombra.renderOrder = 1; this.g.add(this.sombra);
    // brilho dos sensores de chão
    const b = document.createElement('canvas'); b.width = b.height = 64; const y = b.getContext('2d'), gr = y.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); y.fillStyle = gr; y.fillRect(0, 0, 64, 64); const bt = new T.CanvasTexture(b);
    this.pontos = [CARRO.sensorY, 0, -CARRO.sensorY].map((l, i) => { const m = new T.Mesh(new T.PlaneGeometry(i === 1 ? 3.6 : 2.8, i === 1 ? 3.6 : 2.8), new T.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .55, color: '#9ff' })); m.rotation.x = -Math.PI / 2; m.position.set(CARRO.sensorX, .16, -l); m.renderOrder = 2; this.g.add(m); return m; });
    // leques do ultrassom
    const fs = `varying vec2 v;uniform float d,t,o;uniform vec3 c;void main(){float r=length(v);if(r>d)discard;float a=abs(atan(v.y,v.x))/.158;float w=smoothstep(1.,.55,a);float onda=pow(.5+.5*sin((r*.42-t*9.)),6.);float f=(.10+.5*onda)*(1.-r/(d+30.))*w;float fim=smoothstep(d-1.6,d-.3,r)*.9*w;gl_FragColor=vec4(c,(f+fim)*o);}`;
    this.leques = Object.entries({ frente: [CARRO.sonarX + .9, 0, 0, 5.45], esquerda: [0, CARRO.sonarY, Math.PI / 2, 4.2], direita: [0, -CARRO.sonarY, -Math.PI / 2, 4.2] }).map(([k, [px, py, a, h]]) => { const g = new T.CircleGeometry(200, 10, -.16, .32), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { d: { value: 50 }, t: { value: 0 }, o: { value: 0 }, c: { value: new T.Color('#5fe6ff') } }, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: fs }), q = new T.Mesh(g, m); const eixo = new T.Group(); eixo.position.set(px, h, -py); eixo.rotation.y = a; q.rotation.x = -Math.PI / 2; eixo.add(q); this.g.add(eixo); q.renderOrder = 3; q.frustumCulled = false; return { k, q, m }; });
    this.foco = new T.SpotLight('#ffe9b8', 0, 170, .42, .7, 1.1); this.foco.position.set(11, 8.3, 0); this.foco.target.position.set(60, -3, 0); this.g.add(this.foco, this.foco.target);
  }
  pinta(a, b, c) { for (const [k, h] of [['pintura', a], ['pintura2', b], ['teto', c]]) for (const t of ['', '_r']) this.mats[k + t]?.color.set(h); this.cores = [a, b, c]; }
  escreve(txt, cara = 'feliz') {
    const k = (txt ?? '') + '|' + cara; if (k === this.ult) return; this.ult = k; const x = this.cv.getContext('2d'), W = 256, H = 130; x.fillStyle = '#03141d'; x.fillRect(0, 0, W, H); x.fillStyle = x.strokeStyle = '#6cf0ff'; x.lineWidth = 9; x.lineCap = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (txt != null) { let t = 74; do { x.font = `800 ${t}px 'Red Hat Display', sans-serif`; t -= 4; } while (x.measureText(txt).width > W - 24 && t > 18); x.fillText(txt, W / 2, H / 2 + 4); }
    else for (const s of [-1, 1]) { const cx = W / 2 + s * 46; x.beginPath(); if (cara === 'feliz') { x.arc(cx, 72, 20, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); } else if (cara === 'tonto') { x.moveTo(cx - 15, 50); x.lineTo(cx + 15, 80); x.moveTo(cx + 15, 50); x.lineTo(cx - 15, 80); x.stroke(); } else { x.roundRect(cx - 14, cara === 'pisca' ? 60 : 42, 28, cara === 'pisca' ? 8 : 46, 12); x.fill(); } }
    this.tt.needsUpdate = true;
  }
  atualiza(m, dt, rodando) {
    this.t += dt; this.g.position.set(m.r.x, 0, -m.r.y); this.g.rotation.y = m.r.a; for (const r of this.rodas) r.p.rotation.z = -(r.esq ? m.giroE : m.giroD);
    // suspensão: inclina com aceleração e curva
    const I = this.inc, v = (m.vE + m.vD) / 2, w = m.vD - m.vE, h = Math.min(dt, .05); const ac = (v - I.v) / Math.max(h, .001); I.v += (v - I.v) * Math.min(1, h * 9); I.w += (w - I.w) * Math.min(1, h * 9); const az = Math.max(-1, Math.min(1, (v - I.v) / 25)) * .035, ax = Math.max(-1, Math.min(1, I.w * Math.sign(v || 1) / 40)) * .022;
    I.vz += (az - I.z) * 160 * h - I.vz * 13 * h; I.z += I.vz * h; I.vx += (ax - I.x) * 160 * h - I.vx * 13 * h; I.x += I.vx * h; this.corpo.rotation.set(I.x, 0, I.z); this.corpo.position.y = Math.abs(v) + Math.abs(w) > 1 ? Math.sin(this.t * 38) * .025 : 0;
    // luzes
    const L = this.mats.luz_teto; if (m.led) { L.color.set(COR_LED[m.led]); L.emissive.set(COR_LED[m.led]); L.emissiveIntensity = 3.4; } else { L.color.set(BASE_LUZ); L.emissive.set(BASE_LUZ); L.emissiveIntensity = .3; }
    this.mats.luz_farol.emissiveIntensity = m.farol ? 4.5 : .3; this.foco.intensity = m.farol ? 900 : 0; const freia = rodando && m.velocidade() < .5; this.mats.luz_tras.emissiveIntensity = freia ? 2.6 : .5;
    const d = m.distancia('frente'), anel = this.mats.olho_anel, alvo = d < 12 ? '#ff5a3c' : d < 30 ? '#ffc53d' : '#4fe3ff'; anel.color.lerp(this._c ||= new T.Color(), 0); this._c.set(alvo); anel.color.lerp(this._c, Math.min(1, dt * 10)); anel.emissive.copy(anel.color); anel.emissiveIntensity = 1.5 + .5 * Math.sin(this.t * 3);
    if (m.tela != null) this.escreve(m.tela); else this.escreve(null, m.t - m.tBateu < 1.2 && m.batidas ? 'tonto' : m.fim?.ok ? 'feliz' : this.t % 4.2 < .13 ? 'pisca' : rodando ? 'olho' : 'olho');
    // sensores
    if (m.usou.dist > m.t - .25) this.usoD[m.usou.lado] = this.t; for (const q of this.leques) { const on = this.xis || this.t - this.usoD[q.k] < .3; q.m.uniforms.o.value += ((on ? .9 : 0) - q.m.uniforms.o.value) * Math.min(1, dt * 9); q.q.visible = q.m.uniforms.o.value > .02; if (q.q.visible) { const x = m.distancia(q.k); q.m.uniforms.d.value = x; q.m.uniforms.t.value = this.t; q.m.uniforms.c.value.set(x < 12 ? '#ff7a4d' : x < 30 ? '#ffd45e' : '#6fe8ff'); } }
    const S = ['esquerda', 'meio', 'direita']; this.pontos.forEach((p, i) => { const l = i !== 1 && m.linha(S[i]); p.material.color.set(i === 1 ? '#ffffff' : l ? '#ff5533' : '#58ffd0'); p.material.opacity = l ? .95 : .42; });
  }
}
