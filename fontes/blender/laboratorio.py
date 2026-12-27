"""Monta o laboratório maker (metros; tampo da arena em z=0; +Y = fundo), calcula a luz e exporta.
uso: python laboratorio.py <pasta_assets> <saida> previa|bake <grupo>|pano|glb
pasta_assets: ph/m (modelos), ph/t (texturas), ph/h (céu), tex/ (cartazes), *.ttf"""
import bpy, bmesh, sys, os, math, random
from math import radians as rad, pi, cos, sin
from mathutils import Vector, Matrix
A, OUT, MODO = sys.argv[1:4]; ALVO = sys.argv[4] if len(sys.argv) > 4 else ''
A = os.path.abspath(A); OUT = os.path.abspath(OUT); random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; col = sc.collection
X0, X1, Y0, Y1, ZP, ZT = -4.2, 4.2, -3.5, 3.6, -.78, 2.45     # paredes, piso, teto
GR = {k: [] for k in ('chao', 'paredes', 'teto', 'moveis', 'objetos', 'plantas', 'arena', 'luzes')}

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]; return [x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
M = {}
def mat(n, cor, rug=.5, emis=0, metal=0):
    if n in M: return M[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = srgb(cor); b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    if emis: b.inputs['Emission Color'].default_value = srgb(cor); b.inputs['Emission Strength'].default_value = emis
    M[n] = m; return m
def tex(n, pasta, esc=1.0, rot=0, tinta=None, forca=.6, ganho=1, sat=1, img=None, emis=0):
    """textura por coordenadas de mundo (caixa) ou imagem por UV"""
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; L = nt.links
    def im(arq, cs='sRGB'):
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(arq, check_existing=True); t.image.colorspace_settings.name = cs; return t
    if img: t = im(f'{A}/tex/{img}.png'); L.new(t.outputs[0], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .4
    if img and emis: L.new(t.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emis
    if not img:
        g = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1/esc,)*3; mp.inputs['Rotation'].default_value = [rad(a) for a in (rot if isinstance(rot, tuple) else (0, 0, rot))]; L.new(g.outputs['Object'], mp.inputs[0])
        def cx(arq, cs):
            t = im(arq, cs); t.projection = 'BOX'; t.projection_blend = .02; L.new(mp.outputs[0], t.inputs[0]); return t
        c = cx(f'{A}/ph/t/{pasta}/Diffuse.jpg', 'sRGB').outputs[0]
        h = nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat; h.inputs['Value'].default_value = ganho; L.new(c, h.inputs['Color']); c = h.outputs[0]
        if tinta:
            x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; L.new(c, x.inputs[6]); x.inputs[7].default_value = srgb(tinta); c = x.outputs[2]
        L.new(c, b.inputs['Base Color']); b.inputs['Roughness'].default_value = .6
        p = f'{A}/ph/t/{pasta}/nor_gl.jpg'
        if os.path.exists(p) and forca: bu = nt.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = forca; bu.inputs['Distance'].default_value = .004; L.new(cx(f'{A}/ph/t/{pasta}/Diffuse.jpg', 'Non-Color').outputs[0], bu.inputs['Height']); L.new(bu.outputs[0], b.inputs['Normal'])
    M[n] = m; return m
tex('m_chao', 'concrete_floor_worn_001', 2.6, 0, '#fff6ea', .15, 1.75, .5); tex('m_tijolo', 'whitewashed_brick', 2.4, 0, '#fbf7f0', .7, 1.45, .55); tex('m_reboco', 'painted_plaster_wall', 2.6, 0, '#1f4e63', .15, 1.35, .2)
tex('m_reboco_claro', 'painted_plaster_wall', 2.6, 0, '#fff8ee', .12, 1.35, .3); tex('m_comp', 'white_oak_veneer', 1.1, 0, '#ffe3bd', .1, 1.75, 1.1); tex('m_comp_v', 'white_oak_veneer', 1.1, 0, '#ffe3bd', .1, 1.75, 1.1)
tex('m_carvalho', 'oak_veneer_01', 1.2, 0, '#fff0dc', .1, 1.35); tex('m_viga', 'oak_veneer_01', 1.2, 90, '#e9c79a', .2, 1.0); tex('m_osb', 'oriented_strand_board', 1.2, 0, None, .2, 1.2)
for k in ('quadro', 'cartaz1', 'cartaz2', 'cartaz3'): tex('m_'+k, None, img=k)
tex('m_tela', None, img='tela', emis=1.6)
mat('aco', '#23272d', .4); mat('aco_claro', '#8b939e', .35); mat('branco', '#f1f1ee', .5); mat('teto', '#f3f1ec', .9); mat('azul', '#1668e8', .4); mat('amarelo', '#ffb703', .4); mat('coral', '#e8573a', .4); mat('verde', '#1aa36a', .4); mat('preto', '#15171a', .5); mat('cinza', '#4d545e', .5)
mat('vidro_pote', '#cfe3e6', .1); mat('fil_az', '#1f7cf2', .45); mat('fil_am', '#ffb703', .45); mat('fil_la', '#ff6b3d', .45); mat('neon', '#ffd166', .4, 9); mat('neon2', '#5ad7ff', .4, 7); mat('led_tira', '#fff1d8', .5, 12); mat('lamp', '#fff0d2', .5, 14); mat('rolo', '#efe9dd', .7)

def ob(nome, me, m, g):
    o = bpy.data.objects.new(nome, me); col.objects.link(o)
    if m: me.materials.append(M[m])
    GR[g].append(o); return o
def malha(n, v, f, m, g):
    me = bpy.data.meshes.new(n); me.from_pydata([tuple(p) for p in v], [], f); me.update(); b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); return ob(n, me, m, g)
def cx(c, t, m, g='moveis', w=.004, rz=0, n='cx'):
    x, y, z = [k/2 for k in t]; R = Matrix.Rotation(rad(rz), 3, 'Z')
    o = malha(n, [R@Vector((a*x, b*y, d*z))+Vector(c) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, g)
    if w: b = o.modifiers.new('b', 'BEVEL'); b.width = min(w, min(t)*.4); b.segments = 2
    return o
def plano(P, m, g, n='pl', uv=True):   # P: bl, br, tr, tl vistos de frente
    me = bpy.data.meshes.new(n); me.from_pydata([tuple(p) for p in P], [], [(0, 1, 2, 3)]); u = me.uv_layers.new(name='UVMap')
    for l, c in zip(u.data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = c
    return ob(n, me, m, g)
def cil(c, r, h, m, g='objetos', eixo='z', n=20, r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h, location=(0, 0, 0)); o = bpy.context.object
    R = {'x': Matrix.Rotation(pi/2, 4, 'Y'), 'y': Matrix.Rotation(-pi/2, 4, 'X'), 'z': Matrix.Identity(4)}[eixo]; o.data.transform(R); o.location = c; o.data.materials.append(M[m])
    for p in o.data.polygons: p.use_smooth = len(p.vertices) == 4
    GR[g].append(o); return o
def tubo(pts, r, m, g, ciclo=False, bez=False, res=2):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True; cu.resolution_u = 8
    s = cu.splines.new('BEZIER' if bez else 'POLY'); q = s.bezier_points if bez else s.points; q.add(len(pts)-1)
    for a, p in zip(q, pts):
        a.co = p if bez else (*p, 1)
        if bez: a.handle_left_type = a.handle_right_type = 'AUTO'
    s.use_cyclic_u = ciclo; t = bpy.data.objects.new('t', cu); col.objects.link(t); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); me.materials.clear()
    for p in me.polygons: p.use_smooth = True
    return ob('tubo', me, m, g)
CACHE = {}
META = {'potted_plant_01': 16000, 'potted_plant_02': 7000, 'potted_plant_04': 2200, 'metal_tool_chest': 5000, 'industrial_storage_cart': 5000, 'steel_frame_shelves_03': 4000, 'drawer_cabinet': 5000, 'cardboard_box_01': 1500, 'plastic_crate_01': 4500, 'plastic_crate_03': 4500, 'plastic_crate_02': 3500, 'metal_stool_01': 2500, 'metal_stool_03': 2500, 'circuit_board': 5000, 'industrial_microscope': 4000, 'boombox': 3000, 'desk_lamp_arm_01': 3500, 'metal_toolbox': 3500, 'handsaw_wood': 1500}
def simplifica(me, i, partes):
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.triangulate(bm, faces=bm.faces); n = len(bm.faces); bm.to_mesh(me); bm.free()
    if me.has_custom_normals: me.attributes.remove(me.attributes['custom_normal']) if 'custom_normal' in me.attributes else None
    q = min(1, META.get(i, 1400)/max(1, partes)**.6/max(n, 1))
    if q < .95:
        o = bpy.data.objects.new('d', me); col.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = q; me2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me = me2
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=rad(42)); return me
def poe(i, loc, rz=0, esc=1, g='objetos', partes=None, rx=0, ry=0, fora=(), centro=True):
    """importa um modelo CC0 da Poly Haven, junta as partes e apoia a base em loc"""
    ch = (i, partes, fora)
    if ch not in CACHE:
        d = f'{A}/ph/m/{i}'; ant = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{d}/'+[f for f in os.listdir(d) if f.endswith('.gltf')][0]); bpy.context.view_layer.update()
        nov = [o for o in bpy.data.objects if o not in ant]; ms = [o for o in nov if o.type == 'MESH' and (not partes or any(p in o.name for p in partes)) and not any(p in o.name for p in fora)]
        if MODO == 'lista': print(i, [(o.name, [round(x, 2) for x in o.dimensions], [round(x, 2) for x in o.matrix_world.translation]) for o in nov if o.type == 'MESH'])
        dados = []
        for o in ms: me = o.data.copy(); me.transform(o.matrix_world); dados.append(me)
        for o in nov: bpy.data.objects.remove(o)
        CACHE[ch] = dados = [simplifica(me, i, len(ms)) for me in dados]
        for me in dados:
            for m in me.materials:
                if not m: continue
                for q in m.node_tree.nodes:
                    if q.type == 'BSDF_PRINCIPLED':
                        for l in list(q.inputs['Metallic'].links): m.node_tree.links.remove(l)
                        q.inputs['Metallic'].default_value = 0
    R = Matrix.Rotation(rad(rz), 4, 'Z')@Matrix.Rotation(rad(ry), 4, 'Y')@Matrix.Rotation(rad(rx), 4, 'X')@Matrix.Scale(esc, 4); cop = [me.copy() for me in CACHE[ch]]
    for me in cop: me.transform(R)
    P = [v.co for me in cop for v in me.vertices]; lo = [min(p[k] for p in P) for k in range(3)]; hi = [max(p[k] for p in P) for k in range(3)]
    d = Vector(loc)-(Vector(((lo[0]+hi[0])/2, (lo[1]+hi[1])/2, lo[2])) if centro else Vector())
    for me in cop:
        me.transform(Matrix.Translation(d))
        while len(me.uv_layers) > 1: me.uv_layers.remove(me.uv_layers[-1])
        if me.uv_layers: me.uv_layers[0].name = 'UVMap'
        o = bpy.data.objects.new(i, me); col.objects.link(o); GR[g].append(o)
    return [h-l for h, l in zip(hi, lo)]

# ================= sala =================
plano([(X0, Y0, ZP), (X1, Y0, ZP), (X1, Y1, ZP), (X0, Y1, ZP)], 'm_chao', 'chao')
plano([(X0, Y1, ZP), (X1, Y1, ZP), (X1, Y1, ZT), (X0, Y1, ZT)], 'm_tijolo', 'paredes')          # fundo
plano([(X1, Y1, ZP), (X1, Y0, ZP), (X1, Y0, ZT), (X1, Y1, ZT)], 'm_reboco', 'paredes')          # direita
plano([(X1, Y0, ZP), (X0, Y0, ZP), (X0, Y0, ZT), (X1, Y0, ZT)], 'm_reboco_claro', 'paredes')     # frente
# parede esquerda com três janelas
JAN = [(-2.75, -1.05), (-.75, .95), (1.25, 2.95)]; JB, JT = .0, 2.05; ys = [Y0]+[y for j in JAN for y in j]+[Y1]
def pe(y0, y1, z0, z1): plano([(X0, y0, z0), (X0, y1, z0), (X0, y1, z1), (X0, y0, z1)], 'm_reboco_claro', 'paredes')
pe(Y0, Y1, ZP, JB); pe(Y0, Y1, JT, ZT)
for a, b in ((Y0, JAN[0][0]), (JAN[0][1], JAN[1][0]), (JAN[1][1], JAN[2][0]), (JAN[2][1], Y1)): pe(a, b, JB, JT)
for a, b in JAN:
    e = .16      # vão
    for P in ([(X0-e, a, JB), (X0-e, b, JB), (X0, b, JB), (X0, a, JB)], [(X0, a, JT), (X0, b, JT), (X0-e, b, JT), (X0-e, a, JT)], [(X0-e, a, JT), (X0-e, a, JB), (X0, a, JB), (X0, a, JT)], [(X0, b, JT), (X0, b, JB), (X0-e, b, JB), (X0-e, b, JT)]):
        plano(P, 'm_reboco_claro', 'paredes')
    x = X0-.07; cx((X0+.02, (a+b)/2, JB+.0), (.26, b-a+.12, .035), 'm_comp', 'paredes', .006)
    for y in (a+.025, b-.025): cx((x, y, (JB+JT)/2), (.05, .05, JT-JB), 'aco', 'paredes', 0)
    for z in (JB+.045, JT-.025): cx((x, (a+b)/2, z), (.05, b-a, .05), 'aco', 'paredes', 0)
    for k in (1, 2): cx((x, a+(b-a)*k/3, (JB+JT)/2), (.03, .025, JT-JB), 'aco', 'paredes', 0)
    for k in (1, 2, 3): cx((x, (a+b)/2, JB+(JT-JB)*k/4), (.03, b-a, .025), 'aco', 'paredes', 0)
for P in (((X0, Y1-.008), (X1, Y1-.008)), ((X0, Y0+.008), (X1, Y0+.008)), ((X1-.008, Y0), (X1-.008, Y1)), ((X0+.008, Y0), (X0+.008, Y1))):
    (a, b), (c, d) = P; cx(((a+c)/2, (b+d)/2, ZP+.05), (abs(c-a) or .016, abs(d-b) or .016, .1), 'cinza', 'paredes', 0)
# teto, vigas, luminárias
plano([(X0, Y1, ZT), (X1, Y1, ZT), (X1, Y0, ZT), (X0, Y0, ZT)], 'teto', 'teto')
for y in (-2.6, -.95, .95, 2.6): cx((0, y, ZT-.08), (X1-X0, .12, .16), 'm_viga', 'teto', .006)
cil((0, 2.0, ZT-.27), .11, X1-X0, 'aco_claro', 'teto', 'x', 28)
for x in (-.85, .85):
    tubo([(x, 0, ZT), (x, 0, 1.92)], .006, 'preto', 'teto'); cil((x, 0, 1.9), .035, .1, 'preto', 'teto'); cil((x, 0, 1.76), .27, .2, 'azul' if x < 0 else 'amarelo', 'teto', 'z', 48, .05); cil((x, 0, 1.654), .1, .012, 'lamp', 'teto', 'z', 24)

# ================= mesa da arena =================
AX, AY = 1.2, .8
for a, b, c, d in ((-AX-.05, 0, .1, 2*AY+.2), (AX+.05, 0, .1, 2*AY+.2)): cx((a, 0, -.005), (.06, 2*AY+.16, .11), 'm_carvalho', 'arena', .008)
for y in (-AY-.05, AY+.05): cx((0, y, -.005), (2*AX+.04, .06, .11), 'm_carvalho', 'arena', .008)
plano([(-AX-.02, -AY-.02, -.001), (AX+.02, -AY-.02, -.001), (AX+.02, AY+.02, -.001), (-AX-.02, AY+.02, -.001)], 'preto', 'arena')
cx((0, 0, -.09), (2*AX+.1, 2*AY+.1, .05), 'm_osb', 'moveis')
for x in (-1.12, 1.12):
    for y in (-.72, .72): cx((x, y, (ZP-.115)/2), (.07, .07, -ZP-.115), 'aco', 'moveis')
    cx((x, 0, ZP+.16), (.05, 1.44, .05), 'aco', 'moveis')
cx((0, 0, ZP+.16), (2.24, .05, .05), 'aco', 'moveis'); cx((0, 0, ZP+.2), (2.24, 1.3, .025), 'm_comp', 'moveis')

# ================= bancada do fundo =================
BX0, BX1, BZ = -3.3, 2.5, .14; BY = 3.24
cx(((BX0+BX1)/2, BY, BZ-.022), (BX1-BX0, .7, .044), 'm_comp', 'moveis', .006); cx(((BX0+BX1)/2, BY+.02, ZP+.22), (BX1-BX0-.1, .6, .03), 'm_comp', 'moveis')
for x in (BX0+.08, -1.4, .55, BX1-.08):
    for y in (BY-.3, BY+.3): cx((x, y, (ZP+BZ-.044)/2), (.05, .05, BZ-.044-ZP), 'aco', 'moveis', 0)
    cx((x, BY, BZ-.07), (.05, .6, .05), 'aco', 'moveis', 0)
z = ZP+.236
poe('plastic_crate_02', (-2.95, BY, z), 0, .95, 'moveis'); poe('industrial_pastic_container', (-2.35, BY, z), 90, .78, 'moveis', ('01',) if False else None); poe('plastic_crate_03', (-1.75, BY, z), 0, 1, 'moveis'); poe('plastic_crate_03', (-1.75, BY, z+.268), 3, 1, 'moveis')
poe('plastic_container', (-.75, BY, z), 0, .82, 'moveis'); poe('cardboard_box_01', (.05, BY, z), 80, .95, 'moveis'); poe('plastic_crate_02', (.98, BY, z), 0, .95, 'moveis'); poe('plastic_crate_02', (.98, BY, z+.245), 2, .95, 'moveis'); poe('cardboard_box_01', (1.75, BY, z), 95, 1.05, 'moveis')
# impressora 3D (modelo próprio)
def impressora(x, y, z):
    g = 'objetos'; cx((x, y, z+.035), (.42, .42, .07), 'preto', g, .012)
    for s in (-1, 1): cx((x+s*.19, y+.05, z+.3), (.035, .035, .5), 'cinza', g, .004)
    cx((x, y+.05, z+.55), (.42, .035, .035), 'cinza', g, .004); cx((x, y+.03, z+.3), (.38, .03, .03), 'aco_claro', g, .003); cx((x, y-.02, z+.09), (.27, .27, .012), 'aco_claro', g, .003)
    cx((x+.02, y-.005, z+.285), (.07, .06, .09), 'amarelo', g, .008); cil((x+.02, y-.02, z+.232), .008, .03, 'aco_claro', g, r2=.012)
    cx((x, y-.215, z+.04), (.12, .01, .045), 'neon2', g, .003); cil((x, y+.1, z+.645), .1, .07, 'fil_az', g, 'y', 40)
    for s in (-.04, .04): cil((x, y+.1+s, z+.645), .115, .006, 'preto', g, 'y', 40)
    tubo([(x+.09, y+.08, z+.66), (x+.16, y+.02, z+.62), (x+.08, y, z+.42), (x+.02, y-.005, z+.33)], .003, 'fil_az', g, bez=True)
    cx((x+.01, y-.02, z+.125), (.13, .075, .06), 'fil_az', g, .012); cx((x-.005, y-.02, z+.17), (.06, .06, .04), 'fil_az', g, .01)
    for a in (-1, 1):
        for b in (-1, 1): cil((x+.01+a*.042, y-.02+b*.042, z+.116), .021, .016, 'fil_az', g, 'y')
impressora(-2.75, BY+.02, BZ)
for k, c in enumerate(('fil_am', 'fil_la', 'verde', 'branco')):
    y = BY+.2; x = -2.28+.09*k; cil((x, y, BZ+.1), .085, .058, c, 'objetos', 'x', 36)
    for s in (-.033, .033): cil((x+s, y, BZ+.1), .1, .005, 'preto', 'objetos', 'x', 36)
# notebook
def note(x, y, z, rz):
    R = Matrix.Translation((x, y, z))@Matrix.Rotation(rad(rz), 4, 'Z'); f = lambda *p: R@Vector(p); g = 'objetos'
    o = cx((0, 0, .009), (.36, .25, .016), 'aco_claro', g, .005); o.data.transform(R); o = cx((0, .012, .0178), (.31, .115, .002), 'preto', g, 0); o.data.transform(R); o = cx((0, -.083, .0178), (.11, .065, .0015), 'cinza', g, 0); o.data.transform(R)
    a = rad(18); up = lambda u, v, d: f(u, .125+v*sin(a)-d*cos(a), .018+v*cos(a)+d*sin(a)*0)
    malha('tampa', [up(u, v, d) for d in (0, .008) for u, v in ((-.18, 0), (.18, 0), (.18, .24), (-.18, .24))], [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'aco_claro', g); plano([up(-.172, .008, .0088), up(.172, .008, .0088), up(.172, .232, .0088), up(-.172, .232, .0088)], 'm_tela', g)
note(.18, BY-.06, BZ, 6)
poe('desk_lamp_arm_01', (.72, BY+.16, BZ), 200, .72); poe('retro_multimeter', (-.52, BY-.08, BZ), 8, .75); poe('circuit_board', (-.98, BY-.05, BZ), 20, .62); poe('Drill_01', (1.18, BY-.1, BZ), -25, 1.15); poe('metal_toolbox', (1.72, BY+.08, BZ), 0, .95); poe('industrial_microscope', (-1.5, BY+.08, BZ), 160, .85)
poe('rubber_duck_toy', (.58, BY-.17, BZ), 25, .42); poe('screwdrivers_02', (-.2, BY-.2, BZ), 75, 1); poe('measuring_tape_01', (-1.18, BY-.24, BZ), 60, 1); poe('lubricant_spray', (1.42, BY+.12, BZ), 0, 1); poe('spray_paint_bottles', (2.22, BY+.18, BZ), 10, 1); poe('pliers', (.95, BY-.24, BZ+.0), 70, 1, rx=90); poe('potted_plant_04', (2.2, BY-.08, BZ), 0, .9, 'plantas'); poe('binder_notebook', (-.55, BY+.2, BZ), 4, .55)
# potes com parafusos
for k, c in enumerate(('aco_claro', 'amarelo', 'coral', 'verde')): cil((-1.98+.1*k, BY-.12-.02*(k % 2), BZ+.045), .04, .075, c, 'objetos'); cil((-1.98+.1*k, BY-.12-.02*(k % 2), BZ+.095), .042, .022, 'preto', 'objetos')
# painel de ferramentas (compensado furado)
PX0, PX1, PZ0, PZ1 = -1.5, 1.35, .5, 1.42; py = Y1-.035; cx(((PX0+PX1)/2, py, (PZ0+PZ1)/2), (PX1-PX0, .022, PZ1-PZ0), 'm_comp_v', 'paredes', .004)
fu = []; ff = []
for i in range(int((PX1-PX0)/.06)-1):
    for j in range(int((PZ1-PZ0)/.06)-1):
        c = Vector((PX0+.06*(i+1), py-.0125, PZ0+.06*(j+1))); b = len(fu); fu += [c+Vector((.007*cos(a*pi/3), 0, .007*sin(a*pi/3))) for a in range(6)]; ff.append(tuple(range(b, b+6)))
me = bpy.data.meshes.new('furos'); me.from_pydata([tuple(v) for v in fu], [], ff); ob('furos', me, 'preto', 'paredes')
def pend(i, x, zt, **k):     # pendura pela altura do topo
    n = len(GR['objetos']); t = poe(i, (x, py-.03, 0), **k); d = zt-t[2]
    for o in GR['objetos'][n:]: o.data.transform(Matrix.Translation((0, -t[1]/2+.012, d)))
    for s in (-.02, .02): cil((x+s, py-.03, zt-.03), .004, .05, 'aco_claro', 'objetos', 'y', 8)
pend('cross_pein_hammer', -1.32, 1.33, rz=90 if False else 0); pend('wooden_hammer_01', -1.12, 1.33); pend('pipe_wrench', -.9, 1.36); pend('adjustable_wrench', -.7, 1.33); pend('ratchet_wrench', -.52, 1.33); pend('combination_wrench', -.38, 1.36, rx=90); pend('tongue_groove_pliers', -.22, 1.33, rx=90); pend('pliers', -.06, 1.3); pend('screwdriver', .08, 1.3); pend('flathead_screwdriver', .18, 1.33); pend('handsaw_wood', .92, 1.33, rz=90); pend('hand_plane_no4', .5, 1.33, esc=.8)
for k, c in enumerate(('azul', 'amarelo', 'coral', 'verde', 'azul', 'amarelo', 'coral')):      # caixinhas de componentes
    x = -1.3+.2*k; b = .58; malha('gav', [(x-.08, py-.02, b), (x+.08, py-.02, b), (x+.08, py-.15, b), (x-.08, py-.15, b), (x-.085, py-.02, b+.13), (x+.085, py-.02, b+.13), (x+.085, py-.18, b+.075), (x-.085, py-.18, b+.075)], [(3, 2, 1, 0), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7)], c, 'objetos')
for i in range(3): tubo([(x0 := .55+.11*i, py-.03, .98), (x0+.04, py-.04, .84), (x0, py-.04, .7), (x0-.04, py-.04, .84)], .008, ('coral', 'amarelo', 'azul')[i], 'objetos', True, True)
# prateleira longa e fita de LED
cx((-.1, Y1-.14, 1.58), (3.6, .26, .035), 'm_comp', 'moveis', .005); cx((-.1, Y1-.2, 1.558), (3.4, .02, .008), 'led_tira', 'luzes', 0)
for x in (-1.75, -.1, 1.55): cx((x, Y1-.12, 1.5), (.02, .22, .13), 'aco', 'moveis', 0)
zz = 1.598; poe('boombox', (-.95, Y1-.14, zz), 0, .72); poe('potted_plant_02', (-1.62, Y1-.15, zz), 30, .52, 'plantas'); poe('plastic_crate_01', (.72, Y1-.14, zz), 90, .62); poe('potted_plant_04', (.32, Y1-.14, zz), 90, .9, 'plantas'); poe('television_02', (1.32, Y1-.15, zz), 0, .62)
for k, (c, w, h) in enumerate((('azul', .045, .24), ('coral', .035, .22), ('branco', .05, .25), ('amarelo', .04, .23), ('verde', .035, .21), ('cinza', .05, .25), ('azul', .03, .22))): cx((-.42+.05*k, Y1-.14, zz+h/2), (w*.95, .17, h), c, 'objetos', .003)
# letreiro de neon
fonte = bpy.data.fonts.load(f'{A}/russo.ttf')
def letreiro(s, tam, c, m, prof):
    cu = bpy.data.curves.new('n', 'FONT'); cu.body = s; cu.font = fonte; cu.size = tam; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = prof; cu.space_character = 1.08; cu.resolution_u = 5; t = bpy.data.objects.new('t', cu); col.objects.link(t); me = bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); me.materials.clear()
    me.transform(Matrix.Translation(c)@Matrix.Rotation(pi/2, 4, 'X')); return me
ob('letreiro', letreiro('BLOKITO', .34, (2.78, Y1-.05, 1.32), 0, .012), 'neon', 'luzes'); ob('letreiro_f', letreiro('BLOKITO', .345, (2.78, Y1-.025, 1.315), 0, .02), 'aco', 'paredes'); ob('letreiro2', letreiro('LABORATÓRIO MAKER', .118, (2.78, Y1-.04, 1.06), 0, .008), 'neon2', 'luzes')
poe('wall_clock', (-2.55, Y1-.03, 1.25), 0, 1.25)
# carrinho vermelho de ferramentas à direita da bancada
cx((3.3, BY, ZP+.36), (.8, .5, .72), 'coral', 'moveis', .012)
for k in range(4): cx((3.3, BY-.255, ZP+.13+.165*k), (.72, .015, .145), 'coral', 'moveis', .006); cx((3.3, BY-.275, ZP+.17+.165*k), (.5, .018, .016), 'aco_claro', 'moveis', .004)
poe('metal_tool_chest', (3.3, BY+.02, ZP+.72), 0, 1.0, 'moveis')

# ================= parede direita =================
xq = X1-.02; cx((xq, .75, .86), (.03, 1.9, 1.17), 'aco_claro', 'paredes', .006); plano([(xq-.017, 1.66, .315), (xq-.017, -.16, .315), (xq-.017, -.16, 1.405), (xq-.017, 1.66, 1.405)], 'm_quadro', 'paredes'); cx((xq-.05, .75, .275), (.09, 1.2, .018), 'aco_claro', 'paredes', .003)
for k, c in enumerate(('azul', 'coral', 'verde', 'preto')): cil((xq-.05, .4+.16*k, .293), .009, .13, c, 'objetos', 'y', 10)
for k, y in enumerate((-.75, -1.4, -2.05)): cx((X1-.012, y, 1.4), (.02, .56, .8), 'branco', 'paredes', .003); plano([(X1-.0235, y+.265, 1.02), (X1-.0235, y-.265, 1.02), (X1-.0235, y-.265, 1.78), (X1-.0235, y+.265, 1.78)], f'm_cartaz{k+1}', 'paredes')
cx((3.86, .75, -.08), (.6, 1.7, .04), 'm_comp', 'moveis', .006); cx((3.86, .75, ZP+.2), (.54, 1.6, .03), 'm_comp', 'moveis')
for y in (-.04, 1.54):
    for x in (3.62, 4.1): cx((x, y, (ZP-.1)/2), (.045, .045, -ZP-.1), 'aco', 'moveis', 0)
poe('classic_laptop', (3.86, 1.2, -.06), -80, .55); poe('stationery_supplies', (3.95, .75, -.06), -90, 1.1, fora=()); poe('gamepad', (3.74, .32, -.06), -60, .5); poe('cardboard_box_01', (3.86, 1.15, ZP+.215), 0, .85, 'moveis'); poe('plastic_crate_01', (3.86, .55, ZP+.215), 90, 1, 'moveis'); poe('plastic_crate_01', (3.86, .2, ZP+.215), 90, 1, 'moveis')
poe('metal_stool_01', (3.05, .95, ZP), 30, .82, 'moveis'); poe('metal_stool_03', (3.0, .2, ZP), -70, .8, 'moveis')
poe('steel_frame_shelves_03', (3.95, -1.95, ZP), -90, .62, 'moveis')
poe('pachira_aquatica_01', (3.65, 2.35, ZP+.3), 0, .95, 'plantas', ('_d',) if False else None) if False else None
# ================= frente =================
poe('drawer_cabinet', (-1.0, Y0+.27, ZP), 180, 1.0, 'moveis'); poe('industrial_storage_cart', (1.6, Y0+.62, ZP), 180, .85, 'moveis'); poe('standing_chalkboard_01', (.3, Y0+.45, ZP), 172, .9, 'moveis'); poe('painted_wooden_cabinet', (-2.6, Y0+.33, ZP), 180, 1, 'moveis'); poe('cardboard_box_01', (-2.85, Y0+.33, ZP+1.18), 200, .8); poe('potted_plant_02', (-2.35, Y0+.33, ZP+1.18), 0, .75, 'plantas'); poe('wooden_stool_01', (2.75, Y0+.5, ZP), 10, 1.1, 'moveis')
# plantas perto da janela
def vaso(x, y, r, h, m): cil((x, y, ZP+h/2), r*.78, h, m, 'moveis', 'z', 32, r); cil((x, y, ZP+h-.004), r*.93, .012, 'preto', 'moveis', 'z', 32)
poe('potted_plant_01', (-3.75, 3.1, ZP), 40, 1.15, 'plantas'); poe('potted_plant_02', (-3.78, -3.0, ZP), 80, 1.2, 'plantas'); poe('potted_plant_04', (-4.12, -1.6, JB+.018), 0, .8, 'plantas'); poe('potted_plant_04', (-4.12, 1.75, JB+.018), 120, .8, 'plantas')
poe('potted_plant_02', (3.75, -3.0, ZP), 10, 1.1, 'plantas')
# faixa de segurança no piso
for x, y, a, b in ((0, -1.55, 3.7, .05), (0, 1.55, 3.7, .05), (-1.85, 0, .05, 3.05), (1.85, 0, .05, 3.05)): plano([(x-a/2, y-b/2, ZP+.0015), (x+a/2, y-b/2, ZP+.0015), (x+a/2, y+b/2, ZP+.0015), (x-a/2, y+b/2, ZP+.0015)], 'amarelo', 'chao')
# embaixo da arena
zs = ZP+.215; poe('plastic_container', (-.62, .1, zs), 5, .72, 'moveis'); poe('cardboard_box_01', (.1, .15, zs), 84, .85, 'moveis'); poe('plastic_crate_02', (.72, .05, zs), 90, .9, 'moveis'); cx((.72, .05, zs+.17), (.22, .3, .12), 'azul', 'moveis', .01)
# estante da direita: caixas de kits
for k, (y, z, w, h, c) in enumerate(((-2.45, .355, .2, .17, 'azul'), (-2.2, .355, .2, .17, 'amarelo'), (-1.95, .355, .2, .17, 'coral'), (-1.62, .355, .28, .12, 'branco'))): pass
E_ = [o for o in GR['moveis'] if o.name.startswith('steel_frame_shelves_03')]; zt = max(v.co.z for o in E_ for v in o.data.vertices); ye = [v.co.y for o in E_ for v in o.data.vertices]
for k, c in enumerate(('azul', 'amarelo', 'coral')): cx((3.95, max(ye)-.14-.2*k, zt+.075), (.24, .17, .15), c, 'objetos', .008); cx((3.825, max(ye)-.14-.2*k, zt+.08), (.004, .1, .06), 'branco', 'objetos', 0)
poe('plastic_crate_03', (3.95, min(ye)+.3, zt), 90, .7); poe('potted_plant_04', (3.95, (min(ye)+max(ye))/2-.02, zt), 0, 1.1, 'plantas')
# mural de circuito na parede da frente
yv = Y0+.006
def trilha(P, c, r=.022):
    for (a, b), (d, e) in zip(P, P[1:]):
        v = Vector((d-a, 0, e-b)); L = v.length; n_ = Vector((-v.z, 0, v.x))/L*r; A0, B0 = Vector((a, yv, b)), Vector((d, yv, e)); plano([B0-n_, A0-n_, A0+n_, B0+n_], c, 'paredes')
    for (a, b) in P[1:-1]: cil((a, yv-.004, b), r, .01, c, 'paredes', 'y', 16)
    for (a, b) in (P[0], P[-1]): cil((a, yv, b), r*2.4, .008, c, 'paredes', 'y', 24); cil((a, yv+.004, b), r*1.2, .006, 'teto', 'paredes', 'y', 20)
trilha([(-3.6, 1.9), (-2.4, 1.9), (-1.9, 1.4), (.4, 1.4), (.9, 1.9), (3.4, 1.9)], 'azul'); trilha([(-3.3, 1.65), (-2.5, 1.65), (-2.0, 1.15), (-.1, 1.15)], 'amarelo'); trilha([(3.7, 1.65), (1.2, 1.65), (.7, 1.15), (.35, 1.15)], 'coral'); trilha([(3.3, 1.4), (1.5, 1.4), (1.1, 1.0), (1.1, .6)], 'verde'); trilha([(3.5, 1.1), (2.0, 1.1), (1.75, .85), (1.75, .5)], 'azul')
if MODO == 'lista': sys.exit()

# ================= luz =================
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']
env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(f'{A}/ph/h/suburban_garden.hdr'); mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value = (0, 0, rad(118))
nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], env.inputs[0]); cl = nt.nodes.new('ShaderNodeVectorMath'); cl.operation = 'MINIMUM'; cl.inputs[1].default_value = (3, 3, 3); nt.links.new(env.outputs[0], cl.inputs[0]); nt.links.new(cl.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.5
def luz(tipo, p, alvo, e, cor=(1, 1, 1), **k):
    l = bpy.data.lights.new('L', tipo); l.energy = e; l.color = cor
    for a, b in k.items(): setattr(l, a, b)
    o = bpy.data.objects.new('L', l); o.location = p; o.rotation_euler = (Vector(alvo)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); col.objects.link(o); return o
luz('SUN', (-6, -1.2, 5), (-2.6, -.2, ZP), 7.5, (1, .86, .68), angle=rad(1.2))
for a, b in JAN: o = luz('AREA', (X0+.02, (a+b)/2, 1.02), (0, (a+b)/2, .6), 46, (.86, .93, 1), shape='RECTANGLE', size=b-a, size_y=2.0); o.visible_camera = False
for x in (-.85, .85): luz('SPOT', (x, 0, 1.62), (x, 0, 0), 70, (1, .86, .66), spot_size=rad(125), spot_blend=.6, shadow_soft_size=.09)
luz('AREA', (-.1, Y1-.2, 1.545), (-.1, Y1-.3, 0), 16, (1, .88, .7), shape='RECTANGLE', size=3.4, size_y=.03); luz('POINT', (.72, BY-.12, .62), (0, 0, 0), 4, (1, .8, .55), shadow_soft_size=.05)
o = luz('AREA', (.5, -.4, ZT-.2), (.5, -.4, 0), 70, (1, .95, .88), shape='RECTANGLE', size=5.5, size_y=4.5); o.visible_camera = False
sc.render.engine = 'CYCLES'; c = sc.cycles; c.max_bounces = 6; c.diffuse_bounces = 5; c.glossy_bounces = 2; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.use_denoising = True; sc.view_settings.view_transform = 'AgX'
for g, l in GR.items(): print(g, len(l), sum(len(o.data.polygons) for o in l))
def camera(p, alvo, lente):
    cam = bpy.data.cameras.new('c'); cam.lens = lente; q = bpy.data.objects.new('c', cam); q.location = p; q.rotation_euler = (Vector(alvo)-Vector(p)).to_track_quat('-Z', 'Y').to_euler(); col.objects.link(q); sc.camera = q; return cam
if MODO == 'previa':
    c.samples = 24; sc.render.resolution_x, sc.render.resolution_y = 960, 600
    for k, (p, a, l) in enumerate((((.7, -3.1, 1.25), (.1, .6, .1), 24), ((-3.2, -2.6, 1.5), (1.6, 1.4, .1), 22), ((3.4, 2.7, 1.5), (-1.6, -1.6, .1), 22))[:int(ALVO or 3)]): camera(p, a, l); sc.render.filepath = f'{OUT}/lab{k}.png'; bpy.ops.render.render(write_still=True)

if MODO == 'pano':
    c.samples = 160; cam = camera((0, 0, .16), (1, 0, .16), 20); cam.type = 'PANO'; cam.panorama_type = 'EQUIRECTANGULAR'; sc.render.resolution_x, sc.render.resolution_y = 1024, 512
    im = sc.render.image_settings; im.file_format = 'HDR'; sc.render.filepath = f'{OUT}/pano.hdr'; bpy.ops.render.render(write_still=True)

def juntar(g):
    dg = bpy.context.evaluated_depsgraph_get(); obs = GR[g]; nov = []
    for o in obs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); q = bpy.data.objects.new(o.name, me); col.objects.link(q); nov.append(q)
        if not me.uv_layers: me.uv_layers.new(name='UVMap')
        me.uv_layers[0].name = 'UVMap'
    for o in obs: bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT')
    for q in nov: q.select_set(True)
    bpy.context.view_layer.objects.active = nov[0]
    if len(nov) > 1: bpy.ops.object.join()
    r = bpy.context.view_layer.objects.active; r.name = r.data.name = g; GR[g] = [r]; return r
def fator_uv(o, g):
    me = o.data; u = me.uv_layers.new(name='luz'); me.uv_layers.active = u; me.uv_layers['UVMap'].active_render = True
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=rad(66), island_margin=.0012, area_weight=0, correct_aspect=True); bpy.ops.object.mode_set(mode='OBJECT')
TAM = {'chao': (2048, 1536), 'paredes': (4096, 2048), 'teto': (1024, 768), 'moveis': (4096, 1536), 'objetos': (4096, 1536), 'plantas': (2048, 768)}
if MODO in ('bake', 'glb'):
    for g in list(TAM)+['arena', 'luzes']:
        o = juntar(g)
        if g in TAM: fator_uv(o, g)
        o.data.calc_loop_triangles(); print('TRI', g, len(o.data.loop_triangles))
if MODO == 'bake':
    import numpy as np, time
    for g in ALVO.split(','):
        o = GR[g][0]; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        def alvo(im):
            for s in o.material_slots:
                nt = s.material.node_tree; nd = nt.nodes.get('ALVO') or nt.nodes.new('ShaderNodeTexImage'); nd.name = 'ALVO'; nd.image = im; nt.nodes.active = nd
        for passo, tam, spp in (('cor', TAM[g][0], 4), ('emi', 1024, 1), ('irr', TAM[g][1], 112)):
            t0 = time.time(); im = bpy.data.images.new(passo, tam, tam, float_buffer=True, alpha=True); im.generated_color = (0, 0, 0, 0); im.colorspace_settings.name = 'Non-Color'; alvo(im); c.samples = spp; sc.render.bake.margin = 6 if tam > 1500 else 4
            if passo == 'emi': bpy.ops.object.bake(type='EMIT')
            else: bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'} if passo == 'cor' else {'DIRECT', 'INDIRECT'})
            v = np.empty(tam*tam*4, np.float32); im.pixels.foreach_get(v); np.save(f'{OUT}/{g}_{passo}.npy', v.reshape(tam, tam, 4)[::-1].astype(np.float16)); bpy.data.images.remove(im); print('BAKE', g, passo, round(time.time()-t0), 's', flush=True)
if MODO == 'glb':
    for g in TAM:
        me = GR[g][0].data; me.uv_layers.remove(me.uv_layers['UVMap']); me.materials.clear(); me.materials.append(mat('x_'+g, '#ffffff'))
    bpy.ops.object.select_all(action='DESELECT')
    for g in GR:
        for o in GR[g]: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/sala_bruta.glb', use_selection=True, export_yup=True, export_image_format='NONE', export_animations=False)
