"""Modela o carrinho Blokito (unidade: 1 = 1 cm, frente = +X, cima = +Z) e exporta GLB.
uso: python carro.py <fonte.ttf> <saida.glb> <previa.png|-> [bake]"""
import bpy, bmesh, sys, math, os
from math import radians as rad, cos, sin, pi
from mathutils import Vector, Matrix
FONTE, SAIDA, PREVIA = sys.argv[1:4]; BAKE = 'bake' in sys.argv
bpy.ops.wm.read_factory_settings(use_empty=True)
col = bpy.context.collection

# ---------- materiais ----------
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return [x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
M = {}
def mat(nome, cor, rug=.5, metal=0, emis=0, verniz=0, alfa=1):
    m = bpy.data.materials.new(nome); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(cor); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    if emis: b.inputs['Emission Color'].default_value = srgb(cor); b.inputs['Emission Strength'].default_value = emis
    if verniz: b.inputs['Coat Weight'].default_value = verniz; b.inputs['Coat Roughness'].default_value = .06
    M[nome] = m
mat('pintura', '#1668e8', .34, 0, 0, 1); mat('pintura2', '#ffb703', .36, 0, 0, 1); mat('teto', '#eef3f8', .35, 0, 0, 1)
mat('grafite', '#24282f', .55); mat('preto', '#101216', .6); mat('borracha', '#17181a', .86); mat('metal', '#c9ced6', .28, 1)
mat('metal_escuro', '#6b727d', .36, 1); mat('vidro', '#0d1722', .06, 0, 0, 1); mat('luz_farol', '#fff0c2', .3, 0, 2.2); mat('luz_teto', '#fff0c2', .3, 0, 2.2)
mat('luz_tras', '#ff2d2d', .3, 0, 1.6); mat('olho_anel', '#58e6ff', .3, 0, 3); mat('olho_malha', '#0c1116', .5, .3); mat('tela', '#04121a', .12)
mat('pcb', '#0b7a75', .42); mat('pcb_vermelha', '#c0262d', .42); mat('chip', '#15171b', .4); mat('dourado', '#e2b64a', .3, 1); mat('branco', '#f7f9fc', .4)
mat('fio_vermelho', '#e02b2b', .4); mat('fio_amarelo', '#ffc21a', .4); mat('fio_verde', '#22b455', .4); mat('fio_azul', '#2f7bff', .4); mat('fio_laranja', '#ff7a1a', .4)
mat('mola', '#ff7a1a', .35, .2); mat('pilha', '#18a558', .4); mat('led_placa', '#3dff7a', .3, 0, 3)

# ---------- ferramentas ----------
def objeto(nome, me, m):
    o = bpy.data.objects.new(nome, me); col.objects.link(o)
    if m: me.materials.append(M[m])
    return o
def malha(nome, vs, fs, m):
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(v) for v in vs], [], fs); me.update()
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return objeto(nome, me, m)
def chanfro(o, w=.3, seg=3, ang=28):
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = rad(ang); b.use_clamp_overlap = True
    n = o.modifiers.new('n', 'WEIGHTED_NORMAL'); n.keep_sharp = True; n.weight = 80
    for p in o.data.polygons: p.use_smooth = True
    return o
def suave(o, ang=40):
    for p in o.data.polygons: p.use_smooth = True
    o.data.set_sharp_from_angle(angle=rad(ang)); return o
def caixa(nome, c, t, m, w=.2, seg=2, rot=None):
    x, y, z = [k/2 for k in t]
    vs = [Vector((sx*x, sy*y, sz*z)) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    if rot: R = Matrix.Rotation(rad(rot[0]), 3, rot[1]); vs = [R@v for v in vs]
    o = malha(nome, [v+Vector(c) for v in vs], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m)
    return chanfro(o, w, seg) if w else o
def perfil(nome, pts, y0, y1, m, w=.2, seg=3):      # polígono no plano XZ, extrudado em Y
    n = len(pts); vs = [(p[0], y0, p[1]) for p in pts]+[(p[0], y1, p[1]) for p in pts]
    fs = [tuple(range(n)), tuple(range(2*n-1, n-1, -1))]+[(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]
    o = malha(nome, vs, fs, m); return chanfro(o, w, seg) if w else o
def camadas(nome, cs, m, w=.4, seg=4, ang=28):      # empilha retângulos/anéis de mesmo nº de pontos
    n = len(cs[0]); vs = [p for c in cs for p in c]
    fs = [tuple(range(n)), tuple(range((len(cs)-1)*n+n-1, (len(cs)-1)*n-1, -1))]
    for k in range(len(cs)-1): fs += [(k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i) for i in range(n)]
    return chanfro(malha(nome, vs, fs, m), w, seg, ang)
EIXO = {'x': Matrix.Rotation(rad(90), 3, 'Y'), 'y': Matrix.Rotation(rad(-90), 3, 'X'), 'z': Matrix.Identity(3)}
def torno(nome, per, c, eixo, m, n=40, ang=35, fecha=False):   # per: [(raio, altura)] girado no eixo
    vs, fs = [], []; k = len(per); R = EIXO[eixo] if isinstance(eixo, str) else eixo
    for i in range(n):
        a = 2*pi*i/n; vs += [R@Vector((r*cos(a), r*sin(a), h))+Vector(c) for r, h in per]
    for i in range(n):
        j = (i+1) % n; fs += [(i*k+q, j*k+q, j*k+q+1, i*k+q+1) for q in range(k-1)]
        if fecha: fs.append((i*k+k-1, j*k+k-1, j*k, i*k))
    me = bpy.data.meshes.new(nome); me.from_pydata([tuple(v) for v in vs], [], fs)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return suave(objeto(nome, me, m), ang)
def disco(nome, c, eixo, r, h, m, n=32, w=.08):
    return torno(nome, [(0, -h/2), (r-w, -h/2), (r, -h/2+w), (r, h/2-w), (r-w, h/2), (0, h/2)], c, eixo, m, n)
def tubo(nome, pts, r, m, res=3, ciclo=False, seg=8, bez=True):
    cu = bpy.data.curves.new(nome, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.resolution_u = seg; cu.use_fill_caps = True
    if bez:
        s = cu.splines.new('BEZIER'); s.bezier_points.add(len(pts)-1)
        for b, p in zip(s.bezier_points, pts): b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'
    else:
        s = cu.splines.new('POLY'); s.points.add(len(pts)-1)
        for b, p in zip(s.points, pts): b.co = (*p, 1)
    s.use_cyclic_u = ciclo
    t = bpy.data.objects.new('t', cu); col.objects.link(t); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t)
    me.materials.clear(); return suave(objeto(nome, me, m), 50)
def dobrado(pts, r=.8, n=5):                        # arredonda os cantos de uma polilinha
    P = [Vector(p) for p in pts]; out = [P[0]]
    for a, b, c in zip(P, P[1:], P[2:]):
        d1 = (a-b); d2 = (c-b); k = min(r, d1.length*.45, d2.length*.45); p1 = b+d1.normalized()*k; p2 = b+d2.normalized()*k
        out += [(p1*(1-t)**2+b*2*t*(1-t)+p2*t*t) for t in [i/n for i in range(n+1)]]
    return out+[P[-1]]
def cano(nome, pts, r, m, dobra=.8): return tubo(nome, dobrado(pts, dobra), r, m, bez=False)
def painel(nome, Q, u0, v0, u1, v1, m, esp=.12, raio=.35, afunda=.02, inc=0):   # placa colada sobre um quadrilátero Q=(bl,br,tr,tl)
    Q = [Vector(q) for q in Q]; f = lambda u, v: (Q[0]*(1-u)+Q[1]*u)*(1-v)+(Q[3]*(1-u)+Q[2]*u)*v
    N = (Q[1]-Q[0]).cross(Q[3]-Q[0]).normalized(); lu = (Q[1]-Q[0]).length; lv = (Q[3]-Q[0]).length
    c = [f(u0, v0), f(u1, v0), f(u1-inc, v1), f(u0+inc, v1)]; ps = []
    for i in range(4):
        a, b, d = c[i-1], c[i], c[(i+1) % 4]; k = min(raio, (a-b).length*.45, (d-b).length*.45); p1 = b+(a-b).normalized()*k; p2 = b+(d-b).normalized()*k
        ps += [(p1*(1-t)**2+b*2*t*(1-t)+p2*t*t) for t in (0, .25, .5, .75, 1)]
    n = len(ps); vs = [p-N*afunda for p in ps]+[p+N*esp for p in ps]
    fs = [tuple(range(n-1, -1, -1)), tuple(range(n, 2*n))]+[(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]
    return chanfro(malha(nome, vs, fs, m), min(.07, esp*.45), 2, 50)
fonte = bpy.data.fonts.load(os.path.abspath(FONTE))
def texto(nome, s, tam, M4, m, esp=.05, esp_letra=1):
    cu = bpy.data.curves.new(nome, 'FONT'); cu.body = s; cu.font = fonte; cu.size = tam; cu.extrude = esp; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.space_character = esp_letra; cu.resolution_u = 4
    t = bpy.data.objects.new('t', cu); col.objects.link(t); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t)
    me.transform(M4); me.materials.clear(); o = objeto(nome, me, m); return o
def base(origem, dirx, cima):                      # matriz: texto corre em dirx, "cima" para cima
    x = Vector(dirx).normalized(); z = x.cross(Vector(cima)).normalized(); y = z.cross(x)
    R = Matrix((x, y, z)).transposed().to_4x4(); R.translation = Vector(origem); return R
def parafuso(c, eixo, r=.2):
    s = -1 if eixo[0] == '-' else 1; e = eixo[-1]; R = EIXO[e]
    if s < 0: R = R@Matrix.Rotation(pi, 3, 'X')
    torno('parafuso', [(0, .12), (r*.45, .12), (r*.5, .05), (r*.95, .1), (r*1.05, .02), (r*1.05, -.05)], c, R, 'metal', 12, 50)

# ---------- chassi ----------
perfil('chassi', [(-10.6, 3.1), (-9.6, 2.1), (9.4, 2.1), (10.8, 3.1), (10.8, 4.2), (-10.6, 4.2)], -5, 5, 'grafite', .25)
for s in (-1, 1):
    for x in (-3.2, 0, 3.2): parafuso((x, s*5.02, 3.1), 'y' if s > 0 else '-y', .24)
    # motores amarelos e eixos
    for x in (-7, 7):
        caixa('motor', (x-(1.2 if x > 0 else -1.2), s*4.6, 3.6), (4.6, 1.6, 1.9), 'pintura2', .2)
        disco('eixo', (x, s*5.6, 3.7), 'y', .35, 2.2, 'metal', 16)
        # mola
        n = 60; h0 = Vector((x-(1.5 if x > 0 else -1.5), s*5.75, 4.2)); h1 = Vector((x-(2.5 if x > 0 else -2.5), s*5.75, 7.6)); d = h1-h0
        e1 = Vector((0, 1, 0)); e2 = d.normalized().cross(e1)
        tubo('mola', [h0+d*(i/n)+(e1*cos(2*pi*6*i/n)+e2*sin(2*pi*6*i/n))*.5 for i in range(n+1)], .1, 'mola', 1, bez=False)
        tubo('amortecedor', [h0-d*.05, h1+d*.05], .2, 'metal', 2, bez=False)

# ---------- carroceria ----------
def anel(x, wb, wm, wt, zb, zm, zt): return [(x, -wb, zb), (x, wb, zb), (x, wm, zm), (x, wt, zt), (x, -wt, zt), (x, -wm, zm)]
camadas('capo', [anel(2.6, 5.2, 5.5, 5.0, 3.4, 7.0, 8.7), anel(6.5, 5.2, 5.4, 4.8, 3.4, 6.8, 8.35), anel(10.1, 5.0, 5.1, 4.5, 3.4, 6.3, 7.75), anel(11.0, 4.7, 4.8, 4.2, 3.7, 6.1, 7.2)], 'pintura', .42, 4, 24)
def ret(z, x0, x1, y, r=0): return [(x1, -y, z), (x1, y, z), (x0, y, z), (x0, -y, z)]
Zc, Zr = 8.5, 12.5
camadas('cabine', [ret(3.4, -4.4, 3.3, 5.3), ret(6.6, -4.5, 3.6, 5.62), ret(Zc, -4.5, 3.5, 5.55), ret(Zr, -3.7, 1.2, 4.55)], 'pintura', .5, 5, 20)
cA, cB = ret(Zc, -4.5, 3.5, 5.55), ret(Zr, -3.7, 1.2, 4.55)
# teto claro
painel('teto_placa', [(-3.7, 4.55, Zr), (-3.7, -4.55, Zr), (1.2, -4.55, Zr), (1.2, 4.55, Zr)], .07, .07, .93, .93, 'teto', .16, .5)
# vidros: moldura + vidro
para = [cA[0], cA[1], cB[1], cB[0]]; esq = [cA[1], cA[2], cB[2], cB[1]]; dire = [cA[3], cA[0], cB[0], cB[3]]; tras = [cA[2], cA[3], cB[3], cB[2]]
for nome, Q, js in (('para', para, [(.07, .1, .93, .9)]), ('esq', esq, [(.1, .1, .5, .86), (.56, .1, .92, .86)]), ('dir', dire, [(.08, .1, .44, .86), (.5, .1, .9, .86)]), ('tras', tras, [(.14, .2, .86, .84)])):
    for k, (a, b, c, d) in enumerate(js):
        painel(f'moldura_{nome}{k}', Q, a, b, c, d, 'preto', .1, .55); painel(f'vidro_{nome}{k}', Q, a+.022, b+.05, c-.022, d-.05, 'vidro', .15, .45)
# retrovisores, maçanetas e frisos das portas
for s in (-1, 1):
    cano('haste_retro', [(2.7, s*5.5, 8.7), (3.0, s*6.4, 9.0)], .13, 'preto'); caixa('retro', (3.05, s*6.75, 9.35), (.55, 1.0, 1.3), 'grafite', .2, 3)
    caixa('macaneta', (-2.9, s*5.68, 7.35), (1.2, .22, .34), 'metal', .08)
    o = caixa('friso', (.1, s*5.62, 4.0), (6.4, .3, .5), 'pintura2', .12)
    texto('numero', '01', 2.9, base((-1.15, s*5.655, 6.0), (-s, 0, 0), (0, -.1*0, 1)), 'branco', .04)
# faixa e tomada de ar do capô
zcap = lambda x: 8.7+(8.35-8.7)*(x-2.6)/3.9 if x < 6.5 else 8.35+(7.75-8.35)*(x-6.5)/3.6
for s in (-1, 1):
    xs = [10.0, 9.4, 8, 6.5, 5, 3.2]; vs = [(x, s*y*(1-(x-3.2)*.012), zcap(x)+h) for x in xs for y, h in ((1.75, -.05), (1.75, .055), (3.35, .055), (3.35, -.05))]
    suave(malha('faixa', vs, [(0, 1, 2, 3), (20, 23, 22, 21)]+[(4*k+i, 4*k+(i+1) % 4, 4*k+4+(i+1) % 4, 4*k+4+i) for k in range(5) for i in range(4)], 'pintura2'), 30)
perfil('tomada_ar', [(7.6, 8.1), (7.3, 9.05), (4.8, 9.35), (4.2, 8.4)], -1.35, 1.35, 'grafite', .25)
caixa('tomada_boca', (7.42, 0, 8.63), (.3, 2.0, .46), 'preto', .06, 2, (-12, 'Y'))
for s in (-1, 1):
    for x in (4.2, 9.2): parafuso((x, s*4.05, zcap(x)+.02), 'z', .16)

# para-lamas
def arco(cx, cz, r0, r1, a0, a1, n=16): return [(cx+r1*cos(rad(a0+(a1-a0)*i/n)), cz+r1*sin(rad(a0+(a1-a0)*i/n))) for i in range(n+1)]+[(cx+r0*cos(rad(a1-(a1-a0)*i/n)), cz+r0*sin(rad(a1-(a1-a0)*i/n))) for i in range(n+1)]
for s in (-1, 1):
    for x, a0, a1 in ((7, 24, 172), (-7, 10, 157)):
        o = perfil('paralama', arco(x, 3.75, 4.35, 4.95, a0, a1), min(s*5.0, s*9.15), max(s*5.0, s*9.15), 'pintura2', .26, 4)
        perfil('borracha_paralama', arco(x, 3.75, 4.3, 5.02, a0+3, a1-3), min(s*8.75, s*9.3), max(s*8.75, s*9.3), 'grafite', .12, 2)
        for a in (35, 65, 95, 125, 155):
            if a0+8 < a < a1-6: parafuso((x+4.66*cos(rad(a)), s*9.3, 3.75+4.66*sin(rad(a))), 'y' if s > 0 else '-y', .15)
    # estribo com sensores laterais
    perfil('estribo', [(-2.9, 2.5), (2.9, 2.5), (3.3, 3.5), (-3.3, 3.5)], min(s*5, s*7.5), max(s*5, s*7.5), 'pintura2', .3)
    caixa('sonar_lat_placa', (0, s*6.9, 4.15), (4.6, .3, 2.0), 'fio_azul', .08)
    for x in (-1.15, 1.15):
        R = 'y' if s > 0 else Matrix.Rotation(rad(90), 3, 'X')
        torno('sonar_lat', [(0, .86), (.62, .86), (.62, 1.0), (.8, 1.0), (.88, .92), (.88, 0)], (x, s*7.0, 4.2), R, 'metal', 28); torno('sonar_lat_malha', [(0, .9), (.6, .88)], (x, s*7.0, 4.2), R, 'olho_malha', 24)

# ---------- cara: sensor ultrassônico ----------
fr = [(11.0, -4.8, 3.7), (11.0, 4.8, 3.7), (11.0, 4.4, 7.0), (11.0, -4.4, 7.0)]
painel('grade', fr, .05, .1, .95, .93, 'preto', .22, .7)
caixa('sonar_placa', (11.3, 0, 5.4), (.2, 7.4, 2.5), 'fio_azul', .08)
for y in (-3.45, 3.45):
    for z in (4.4, 6.4): parafuso((11.42, y, z), 'x', .13)
for k in range(4): caixa('pino', (11.42, -.45+.3*k, 4.5), (.12, .12, .5), 'dourado', 0)
for s in (-1, 1):
    c = (11.35, s*2.05, 5.45)
    torno('olho_corpo', [(1.0, 1.32), (1.0, 1.5), (1.18, 1.56), (1.36, 1.5), (1.42, 1.38), (1.42, 0)], c, 'x', 'metal', 44)
    torno('olho_fundo', [(0, 1.36), (.5, 1.38), (1.02, 1.34)], c, 'x', 'olho_malha', 40)
    torno('olho_anel', [(1.44, .16), (1.72, .16), (1.78, .3), (1.72, .42), (1.44, .42)], c, 'x', 'olho_anel', 44)
    # brilho do olho
    disco('olho_brilho', (11.35+1.41, s*2.05+.42, 5.45+.42), 'x', .22, .05, 'branco', 16, .01)
# faróis quadrados sobre os para-lamas
for s in (-1, 1):
    caixa('farol_caixa', (10.55, s*7.3, 8.3), (1.1, 1.9, 1.5), 'grafite', .22, 3); caixa('farol_luz', (11.08, s*7.3, 8.3), (.16, 1.5, 1.1), 'luz_farol', .06)
    for d in (-.38, .38): caixa('farol_grade', (11.18, s*7.3+d, 8.3), (.08, .1, 1.15), 'preto', 0)
    caixa('farol_grade', (11.18, s*7.3, 8.3), (.08, 1.55, .1), 'preto', 0); cano('farol_haste', [(10.4, s*7.3, 7.6), (10.0, s*7.3, 7.0)], .16, 'preto')

# para-choque com o nome
pc = [(-7.7, 2.3), (-6.9, 1.75), (6.9, 1.75), (7.7, 2.3), (7.4, 3.7), (-7.4, 3.7)]
n = len(pc); vs = [(11.0, y, z) for y, z in pc]+[(12.35-(.5 if abs(y) > 7 else 0), y, z) for y, z in pc]
chanfro(malha('parachoque', vs, [tuple(range(n)), tuple(range(2*n-1, n-1, -1))]+[(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)], 'grafite'), .22, 3)
texto('nome', 'BLOKITO', 1.5, base((12.36, 0, 2.72), (0, 1, 0), (0, 0, 1)), 'branco', .05, 1.12)
cano('quebra_mato', [(11.9, -5.2, 3.5), (12.1, -5.2, 7.3), (12.1, 5.2, 7.3), (11.9, 5.2, 3.5)], .24, 'metal', 1.0)
for s in (-1, 1): cano('quebra_mato_apoio', [(12.1, s*4.0, 7.3), (10.2, s*4.0, 7.6)], .18, 'metal')

# barra de sensores de chão (cor no meio, linha nas pontas)
for s in (-1, 1): cano('sensor_haste', [(11.4, s*2.6, 2.0), (12.9, s*2.6, 1.6)], .16, 'metal')
caixa('sensor_placa', (13.1, 0, 1.5), (1.5, 6.8, .2), 'pcb_vermelha', .06)
for y in (-2.2, 2.2): caixa('sensor_linha', (13.1, y, 1.12), (.9, 1.1, .6), 'chip', .08); caixa('sensor_led', (13.1, y, 1.66), (.4, .4, .16), 'led_placa', .04)
caixa('sensor_cor', (13.1, 0, 1.1), (1.1, 1.4, .7), 'chip', .08); caixa('sensor_cor_chip', (13.1, 0, 1.68), (.7, .7, .18), 'branco', .04)
for y in (-3.1, 3.1): parafuso((13.1, y, 1.62), 'z', .16)

# ---------- teto: barra de luzes e telinha ----------
cano('barra_teto', [(1.0, -4.0, 12.5), (1.0, -4.0, 13.2), (1.0, 4.0, 13.2), (1.0, 4.0, 12.5)], .18, 'grafite', .5)
for y in (-2.85, -.95, .95, 2.85):
    torno('luz_corpo', [(0, -.75), (.5, -.7), (.8, -.3), (.86, .25), (.86, .5), (.72, .52), (.72, .36)], (1.05, y, 13.75), 'x', 'grafite', 28); torno('luz_teto', [(0, .5), (.4, .47), (.73, .36)], (1.05, y, 13.75), 'x', 'luz_teto', 28)
caixa('tela_moldura', (-1.75, 0, 12.78), (3.3, 6.2, .42), 'grafite', .16, 3)
o = malha('tela', [(-3.2, -2.85, 13.02), (-.3, -2.85, 13.02), (-.3, 2.85, 13.02), (-3.2, 2.85, 13.02)], [(0, 1, 2, 3)], 'tela')
uv = o.data.uv_layers.new(name='UVMap')   # texto lido por quem está atrás do carro
for l in o.data.loops: v = o.data.vertices[l.vertex_index].co; uv.data[l.index].uv = ((2.85-v.y)/5.7, (v.x+3.2)/2.9)

# ---------- caçamba com a eletrônica ----------
cac = [[(-4.2, -5.4, 4.0), (-4.2, 5.4, 4.0), (-10.9, 5.2, 4.0), (-10.9, -5.2, 4.0)], [(-4.2, -5.5, 8.2), (-4.2, 5.5, 8.2), (-11.1, 5.3, 8.0), (-11.1, -5.3, 8.0)]]
o = camadas('cacamba', cac, 'pintura', .01, 1); o.modifiers.clear()
corte = caixa('corte', (-7.65, 0, 8.6), (5.9, 9.5, 4.4), 'grafite', 0); b = o.modifiers.new('c', 'BOOLEAN'); b.object = corte; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'
bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; bpy.data.objects.remove(corte)
me.materials.clear(); me.materials.append(M['pintura']); chanfro(o, .2, 3)
caixa('cacamba_fundo', (-7.65, 0, 6.45), (5.8, 9.4, .15), 'grafite', .02)
B = Vector((-6.9, -1.9, 7.35))
caixa('placa', B, (4.6, 5.0, .18), 'pcb', .06)
for x in (-2, 2):
    for y in (-2.2, 2.2): disco('espacador', B+Vector((x, y, -.45)), 'z', .16, .8, 'dourado', 10); parafuso(B+Vector((x, y, .1)), 'z', .15)
caixa('usb', B+Vector((-1.7, -1.2, .5)), (1.3, 1.2, .8), 'metal', .08); caixa('fonte', B+Vector((-1.7, 1.2, .42)), (1.2, .9, .7), 'chip', .08)
caixa('chip1', B+Vector((.7, .1, .24)), (1.4, 1.4, .24), 'chip', .05); caixa('chip2', B+Vector((-.5, .4, .2)), (.6, .8, .18), 'chip', .04)
for y in (-2.05, 2.05): caixa('barra_pinos', B+Vector((.4, y, .45)), (3.2, .4, .75), 'chip', .04)
for k, p in enumerate([(1.75, .9), (1.75, .4), (1.75, -.1)]): caixa('led', B+Vector((*p, .17)), (.22, .3, .14), 'led_placa' if k < 2 else 'luz_tras', .03)
for y in (-1.0, -.55): disco('capacitor', B+Vector((-.6, y, .4)), 'z', .2, .6, 'metal', 14)
D = Vector((-6.9, 2.9, 7.2)); caixa('driver', D, (3.4, 3.0, .16), 'pcb_vermelha', .06); caixa('dissipador', D+Vector((.4, 0, .62)), (1.6, 1.5, 1.1), 'metal_escuro', .04)
for k in range(5): caixa('aleta', D+Vector((-.28+.34*k, 0, 1.25)), (.1, 1.5, .5), 'metal_escuro', 0)
caixa('borne', D+Vector((-1.25, 0, .4)), (.7, 2.4, .7), 'fio_azul', .06)
for y in (-.8, 0, .8): parafuso(D+Vector((-1.25, y, .76)), 'z', .16)
for x in (-9.95,): 
    caixa('suporte_pilha', (x, 0, 6.95), (1.6, 9.0, .8), 'chip', .12)
    for y in (-2.15, 2.15): torno('pilha', [(0, -2.05), (.72, -2.05), (.78, -1.98), (.78, 1.9), (.7, 1.98), (0, 1.98)], (x, y, 7.55), 'y', 'pilha', 26); disco('polo', (x, y+2.05, 7.55), 'y', .3, .2, 'metal', 14, .03)
# fios
def fio(pts, cor, r=.13): tubo('fio', pts, r, 'fio_'+cor, 2, seg=7)
P = lambda k, lado: B+Vector((-1.0+.36*k, 2.05*lado, .8))
for k, cor in enumerate(('vermelho', 'laranja', 'amarelo', 'verde', 'azul')):
    a = P(k, 1); fio([a, a+Vector((0, .25, 1.0+.12*k)), D+Vector((-.9+.3*k, -1.0, 1.5+.1*k)), D+Vector((-.6+.42*k, -1.25, .1))], cor)
for k, cor in enumerate(('amarelo', 'vermelho', 'preto' if False else 'verde')):
    a = P(k+4, -1); fio([a, a+Vector((.3, -.5, 1.3)), (-4.6, -4.2+.25*k, 9.4+.1*k), (-4.35, -3.6+.25*k, 11.4), (-3.4, -3.2+.25*k, 12.85), (-2.6, -3.0+.2*k, 12.8)], cor, .12)
for s in (-1, 1):
    for k, cor in enumerate(('laranja', 'azul')):
        a = P(1+k, s) if s < 0 else D+Vector((-1.25, .8-.5*k, .8)); fio([a, a+Vector((-.2, s*.8, 1.2)), (-6.6-.35*k, s*5.4, 9.1), (-6.3-.35*k, s*6.0, 8.6), (-5.0-.3*k, s*5.75, 6.6), (-4.0-.3*k, s*5.4, 4.4)], cor, .12)
fio([(-9.95, 4.3, 7.6), (-9.6, 4.6, 8.7), (-8.6, 4.2, 8.8), D+Vector((-1.25, .8, .8))], 'vermelho', .14)
# barra de proteção e aerofólio
for s in (-1, 1): cano('santantonio', [(-4.7, s*4.9, 8.1), (-4.9, s*4.5, 11.7), (-10.4, s*4.7, 8.1)], .26, 'grafite', 1.2)
cano('santantonio_t', [(-4.9, -4.5, 11.55), (-4.9, 4.5, 11.55)], .24, 'grafite')
for s in (-1, 1): perfil('asa_apoio', [(-10.9, 8.0), (-10.0, 8.0), (-10.5, 12.4), (-11.5, 12.4)], min(s*3.4, s*3.8), max(s*3.4, s*3.8), 'grafite', .08)
perfil('asa', [(-13.0, 12.95), (-12.5, 12.35), (-9.6, 12.05), (-9.2, 12.25), (-9.6, 12.5), (-12.7, 13.2)], -6.9, 6.9, 'pintura', .14)
for s in (-1, 1): perfil('asa_ponta', [(-13.5, 11.9), (-13.6, 13.9), (-12.9, 14.0), (-8.9, 12.9), (-8.8, 11.6), (-9.6, 11.2)], min(s*6.9, s*7.35), max(s*6.9, s*7.35), 'pintura2', .16)
asaN = Vector((-.22, 0, 1)).normalized(); texto('asa_nome', 'BLOKITO', 1.7, base((-11.15, 0, 12.885), (0, -1, 0), (.975, 0, -.22)), 'branco', .04, 1.15)

# traseira
painel('tampa', [(-11.05, 5.25, 4.3), (-11.05, -5.25, 4.3), (-11.1, -5.3, 7.9), (-11.1, 5.3, 7.9)], .24, .14, .76, .8, 'pintura2', .14, .4)
texto('tampa_txt', 'MAKER', 1.15, base((-11.24, 0, 6.05), (0, -1, 0), (0, 0, 1)), 'grafite', .04, 1.1)
for s in (-1, 1): caixa('lanterna_caixa', (-11.15, s*4.15, 6.2), (.5, 1.7, 2.0), 'grafite', .14); caixa('lanterna', (-11.4, s*4.15, 6.55), (.14, 1.3, 1.0), 'luz_tras', .05); caixa('lanterna_re', (-11.4, s*4.15, 5.65), (.14, 1.3, .55), 'branco', .05)
perfil('parachoque_t', [(-12.3, 2.5), (-10.6, 2.3), (-10.6, 3.8), (-12.3, 3.6)], -6.6, 6.6, 'grafite', .25)
for s in (-1, 1): cano('gancho', [(-12.2, s*2.2, 3.2), (-13.0, s*2.2, 3.2), (-13.0, s*1.3, 3.2), (-12.2, s*1.3, 3.2)], .18, 'mola', .4); parafuso((-12.32, s*5.2, 3.05), Matrix and '-x', .24)
disco('antena_base', (-9.6, -5.0, 8.3), 'z', .4, .6, 'preto', 18); tubo('antena', [(-9.6, -5.0, 8.4), (-9.9, -5.05, 13), (-10.7, -5.1, 18.5)], .085, 'preto', 2); torno('antena_bola', [(0, -.45), (.3, -.35), (.45, 0), (.3, .35), (0, .45)], (-10.72, -5.1, 18.7), 'z', 'mola', 20)

# ---------- roda (centrada na origem, eixo Y, face para +Y) ----------
estaticos = [o for o in col.objects]
R, L = 3.7, 1.7
torno('r_pneu', [(2.25, -L*.8), (2.5, -L*.96), (3.0, -L), (3.35, -L*.9), (3.5, -L*.68), (3.52, 0), (3.5, L*.68), (3.35, L*.9), (3.0, L), (2.5, L*.96), (2.25, L*.8), (2.2, 0)], (0, 0, 0), 'y', 'borracha', 56, 60, True)
N = 18
for k in range(N):
    for lado in (-1, 0, 1):
        a = 2*pi*(k+(.5 if lado == 0 else 0))/N; w = 1.05 if lado else 1.15; comp = .82
        vs = []
        for z, e in ((3.40, 1), (3.72, .84)):
            for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                x = sx*comp/2*e; y = lado*1.17+sy*w/2*e; x += .22*lado*(y-lado*1.17)*2 if lado else .3*y
                zz = z-(.16 if lado and abs(y) > 1.45 else 0); vs.append(Matrix.Rotation(a, 3, 'Y')@Vector((x, y, zz)))
        o = malha('r_garra', vs, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'borracha'); chanfro(o, .07, 1)
torno('r_friso', [(2.62, L*.95), (2.68, L+.05), (2.85, L+.06), (2.92, L*.97)], (0, 0, 0), 'y', 'teto', 56, 50)
torno('r_aro', [(2.3, -L*.82), (2.3, L*.72), (2.42, L*.95), (2.36, L*1.02), (2.22, L*1.0), (2.05, L*.8), (1.95, .35), (1.85, .2)], (0, 0, 0), 'y', 'pintura2', 56, 35)
# raios
for k in range(5):
    a = 2*pi*k/5; vs = []
    for r, w, h0, h1 in ((.55, .55, .3, 1.35), (1.4, .44, .3, 1.15), (2.12, .7, .3, 1.2)):
        vs.append([Matrix.Rotation(a, 3, 'Y')@Vector(p) for p in ((-w, h0, r), (w, h0, r), (w*.75, h1, r), (-w*.75, h1, r))])
    camadas('r_raio', vs, 'pintura2', .12, 2, 30)
torno('r_fundo', [(0, -.1), (2.2, -.1), (2.2, -.25)], (0, 0, 0), 'y', 'metal_escuro', 40)
torno('r_cubo', [(0, 1.45), (.7, 1.45), (.86, 1.32), (.92, .3)], (0, 0, 0), 'y', 'grafite', 30)
torno('r_porca', [(0, 1.78), (.34, 1.78), (.42, 1.7), (.42, 1.4)], (0, 0, 0), 'y', 'metal', 6, 25)
for k in range(5): a = 2*pi*(k+.5)/5; disco('r_paraf', Matrix.Rotation(a, 3, 'Y')@Vector((0, 1.46, .62)), 'y', .1, .14, 'metal', 8, .02)

# ---------- juntar ----------
def juntar(obs, nome):
    dg = bpy.context.evaluated_depsgraph_get(); novos = []
    for o in obs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); q = bpy.data.objects.new(o.name, me); col.objects.link(q); novos.append(q)
        if not me.uv_layers: me.uv_layers.new(name='UVMap')
    for o in obs: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for q in novos: q.select_set(True)
    bpy.context.view_layer.objects.active = novos[0]
    if len(novos) > 1: bpy.ops.object.join()
    r = bpy.context.view_layer.objects.active; r.name = r.data.name = nome; return r
bpy.context.view_layer.update()
roda_p = [o for o in col.objects if o.name.startswith('r_')]; tela = [o for o in estaticos if o.name == 'tela']
corpo = juntar([o for o in estaticos if o.name != 'tela'], 'corpo'); roda = juntar(roda_p, 'roda'); tela = juntar(tela, 'tela')
tri = lambda o: (o.data.calc_loop_triangles(), len(o.data.loop_triangles))[1]
print('TRIANGULOS corpo', tri(corpo), 'roda', tri(roda))

def bake(o, tam, nome, spp=64):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=rad(66), island_margin=.002, area_weight=.2, correct_aspect=True); bpy.ops.object.mode_set(mode='OBJECT')
    im = bpy.data.images.new(nome, tam, tam); im.colorspace_settings.name = 'Non-Color'
    for s in o.material_slots:
        nt = s.material.node_tree; nd = nt.nodes.get('ALVO') or nt.nodes.new('ShaderNodeTexImage'); nd.name = 'ALVO'; nd.image = im; nt.nodes.active = nd
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.world.light_settings.distance = 6; sc.render.bake.margin = 6
    bpy.ops.object.bake(type='AO'); im.filepath_raw = os.path.splitext(SAIDA)[0]+f'_{nome}.png'; im.file_format = 'PNG'; im.save()
w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .62, .75, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
if BAKE: roda.hide_render = True; bake(corpo, 2048, 'ao_corpo'); roda.hide_render = False; corpo.hide_render = tela.hide_render = True; bake(roda, 512, 'ao_roda'); corpo.hide_render = tela.hide_render = False

# rodas no lugar
pos = {'roda_de': (7, 7.45, 3.72), 'roda_dd': (7, -7.45, 3.72), 'roda_te': (-7, 7.45, 3.72), 'roda_td': (-7, -7.45, 3.72)}
rodas = []
for nome, p in pos.items():
    q = bpy.data.objects.new(nome, roda.data); col.objects.link(q); q.location = p; rodas.append(q)
    if p[1] < 0: q.rotation_euler = (0, 0, pi)
bpy.data.objects.remove(roda)
if BAKE:
    for m in bpy.data.materials:
        a = m.node_tree and m.node_tree.nodes.get('ALVO')
        if a: m.node_tree.nodes.remove(a)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=SAIDA, use_selection=True, export_apply=False, export_yup=True, export_materials='EXPORT', export_animations=False)
if PREVIA != '-':
    bpy.ops.mesh.primitive_plane_add(size=300); ch = bpy.context.object; mat('chao', '#2b3350', .7); ch.data.materials.append(M['chao'])
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    def area(p, e, t, alvo=(0, 0, 5)):
        l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = t; q = bpy.data.objects.new('a', l); q.location = p; q.rotation_euler = (Vector(alvo)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); col.objects.link(q)
    area((30, 25, 55), 60000, 30); area((-40, -30, 35), 26000, 40); area((40, -40, 25), 15000, 25)
    cam = bpy.data.cameras.new('c'); cam.lens = 60; c = bpy.data.objects.new('c', cam); col.objects.link(c); sc.camera = c; sc.render.resolution_x = 960; sc.render.resolution_y = 720
    for k, p in enumerate([(48, 30, 30), (-50, 26, 34)]):
        c.location = p; c.rotation_euler = (Vector((0, 0, 6.6))-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{os.path.splitext(PREVIA)[0]}{k}.png'; bpy.ops.render.render(write_still=True)
