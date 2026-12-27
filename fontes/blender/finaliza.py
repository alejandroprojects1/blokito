# uso: python finaliza.py <pasta lab> <recursos> <hdri 1k>   (precisa de numpy, pillow e oidn)
# Junta albedo × luz + brilho próprio, tira o ruído e grava as texturas da sala em WebP.
import sys, os, json, numpy as np, oidn
from PIL import Image
import ctypes, glob; HDR = ctypes.CDLL(glob.glob(os.path.dirname(oidn.__file__) + '/lib.linux.x64/libOpenImageDenoise*')[0]).oidnSetFilter1b; HDR.argtypes = [ctypes.c_void_p, ctypes.c_char_p, ctypes.c_bool]; HDR.restype = None
L, R, H = sys.argv[1:4]; K = 2.4; G = ['chao', 'paredes', 'teto', 'moveis', 'objetos', 'plantas']; os.makedirs(R + '/tex', exist_ok=True)
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 1e-9, None) ** (1 / 2.4) - .055)
def limpa(a):
    a = np.ascontiguousarray(a, np.float32); o = np.zeros_like(a); d = oidn.NewDevice(); oidn.CommitDevice(d); f = oidn.NewFilter(d, 'RT'); h, w = a.shape[:2]
    oidn.SetSharedFilterImage(f, 'color', a, oidn.FORMAT_FLOAT3, w, h); oidn.SetSharedFilterImage(f, 'output', o, oidn.FORMAT_FLOAT3, w, h); HDR(f, b'hdr', True)
    oidn.CommitFilter(f); oidn.ExecuteFilter(f); print('   oidn', oidn.GetDeviceError(d)); oidn.ReleaseFilter(f); oidn.ReleaseDevice(d); return o
def amplia(a, n):
    h = a.shape[0]
    if h == n: return a
    return np.stack([np.asarray(Image.fromarray(a[..., c].astype(np.float32), 'F').resize((n, n), Image.LANCZOS if n < h else Image.BICUBIC)) for c in range(a.shape[2])], -1)
def preenche(a, m):                      # espalha as cores para fora das ilhas (evita riscos pretos nas emendas)
    a = a.copy(); m = m.copy()
    for _ in range(24):
        s = np.zeros_like(a); n = np.zeros(m.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): k = np.roll(m, (dy, dx), (0, 1)); s += np.roll(a, (dy, dx), (0, 1)) * k[..., None]; n += k
        v = (~m) & (n > 0); a[v] = s[v] / n[v][:, None]; m |= v
    return a
def grava(a, nome, q): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{R}/tex/{nome}.webp', quality=q, method=6); print(nome, a.shape, os.path.getsize(f'{R}/tex/{nome}.webp') // 1024, 'KB')
so = [g for g in sys.argv[4].split(',') if g in G] if len(sys.argv) > 4 else G
for g in so:
    if not os.path.exists(f'{L}/{g}_irr.npy'): print('falta', g); continue
    c, i, e = [np.load(f'{L}/{g}_{k}.npy') for k in ('cor', 'irr', 'emi')]; ir = np.nan_to_num(i[..., :3].astype(np.float32)); ir = preenche(ir, i[..., 3] > .5) if i.shape[2] > 3 else ir; ir = limpa(np.clip(ir, 0, 30))
    al = c[..., :3].astype(np.float32); al = preenche(al, c[..., 3] > .5); n = al.shape[0]; f = al * np.clip(amplia(ir, n), 0, None) + np.clip(amplia(e[..., :3].astype(np.float32), n), 0, None) * 1.0
    print(g, 'p50 %.3f p99 %.3f' % tuple(np.percentile(f, [50, 99]))); f = srgb(np.clip(f / K, 0, 1)); grava(f, g, 82)
    if n > 2048: grava(amplia(f, n // 2), g + '_m', 78)
    elif g == 'chao': grava(amplia(f, 1024), g + '_m', 80)
sys.path.insert(0, L + '/..'); from hdr import le
h = le(H); h2, w2 = h.shape[:2]; W, A = 1536, 768; D = 6.4      # vista da janela, vista do centro da sala olhando para −x (mesma conta do Blender, com giro de 118°)
x, y = np.meshgrid(np.linspace(-9.5, 9.5, W), np.linspace(6.05, -3.45, A)); fi = np.arctan2(x, -D) + np.deg2rad(118); el = np.arctan2(y, np.hypot(x, D)); u = ((.5 - fi / (2 * np.pi)) % 1) * w2; v = (.5 - el / np.pi) * h2
u0, v0 = np.floor(u).astype(int), np.clip(np.floor(v).astype(int), 0, h2 - 2); fu, fv = (u - u0)[..., None], (v - v0)[..., None]; g_ = lambda a, b: h[b, a % w2]
o = (g_(u0, v0) * (1 - fu) + g_(u0 + 1, v0) * fu) * (1 - fv) + (g_(u0, v0 + 1) * (1 - fu) + g_(u0 + 1, v0 + 1) * fu) * fv; KF = float(np.percentile(o, 98))
for cx, cy in ((858, 448), (1345, 448)):                        # apaga duas placas laranja do muro, copiando o vizinho
    m = np.clip(1.6 - np.hypot(np.arange(-22, 23)[None], np.arange(-22, 23)[:, None]) / 14, 0, 1)[..., None]; r = (slice(cy - 22, cy + 23), slice(cx - 22, cx + 23)); o[r] = o[r] * (1 - m) + o[r[0], cx + 24:cx + 69] * m
grava(srgb(np.clip(o / KF, 0, 1)), 'fora', 76); json.dump({'k': K, 'kf': min(3.2, KF * 2.4)}, open(R + '/luz.json', 'w')); print('kf', KF)
