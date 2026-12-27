"""Desenha as texturas do laboratório: quadro branco, cartazes e tela do notebook.
uso: python cartazes.py <pasta_fontes> <pasta_saida>  (fontes: russo.ttf, rhd.ttf, mao.ttf)"""
import sys, math
from PIL import Image, ImageDraw, ImageFont
F, S = sys.argv[1:3]
def fo(n, t, w=800):
    f = ImageFont.truetype(f'{F}/{n}.ttf', t)
    if n == 'rhd': f.set_variation_by_axes([w])
    return f
def seta(d, a, b, cor, w=8, p=26):
    d.line([a, b], fill=cor, width=w); an = math.atan2(b[1]-a[1], b[0]-a[0])
    for s in (-1, 1): d.line([b, (b[0]-p*math.cos(an+s*.5), b[1]-p*math.sin(an+s*.5))], fill=cor, width=w)
def redondo(d, c, r, **k): d.rounded_rectangle(c, r, **k)
# quadro branco 1800x1100
W = Image.new('RGB', (1800, 1100), '#f4f6f6'); d = ImageDraw.Draw(W); az, ve, vm, pr = '#1f55c4', '#1b8a4b', '#cf3030', '#23262b'
d.text((70, 40), 'Como o Blokito enxerga?', font=fo('mao', 120), fill=pr); d.line([(75, 178), (930, 170)], fill=vm, width=8)
x, y = 120, 330   # carrinho rabiscado
d.line([(x, y+190), (x, y+90), (x+90, y+80), (x+140, y), (x+300, y), (x+345, y+85), (x+470, y+100), (x+480, y+190), (x, y+190)], fill=az, width=9, joint='curve')
d.line([(x+160, y+20), (x+155, y+75), (x+310, y+75), (x+285, y+20), (x+160, y+20)], fill=az, width=6)
for cx in (x+100, x+370): d.ellipse([cx-62, y+130, cx+62, y+254], outline=pr, width=10, fill='#f4f6f6'); d.ellipse([cx-20, y+172, cx+20, y+212], outline=pr, width=7)
for k in range(4): d.arc([x+440-k*52, y+10-k*42, x+560+k*62, y+220+k*42], -38, 38, fill=vm, width=8)
d.rectangle([900, y-30, 950, y+260], outline=pr, width=9)
for k in range(6): d.line([(900, y+20+k*42), (950, y-20+k*42)], fill=pr, width=5)
seta(d, (740, y+320), (895, y+320), ve); seta(d, (740, y+320), (610, y+320), ve); d.text((675, y+325), '20 cm', font=fo('mao', 92), fill=ve)
d.text((110, 760), 'eco vai, eco volta...', font=fo('mao', 84), fill=vm); d.text((110, 860), 'tempo', font=fo('mao', 96), fill=az); seta(d, (320, 922), (440, 922), az); d.text((475, 860), 'distância!', font=fo('mao', 96), fill=az); d.text((110, 975), '(igual ao morcego)', font=fo('mao', 70), fill=pr)
redondo(d, [1190, 70, 1610, 190], 60, outline=ve, width=9); d.text((1400, 128), 'começar', font=fo('mao', 82), fill=ve, anchor='mm')
seta(d, (1400, 195), (1400, 285), pr)
d.polygon([(1400, 290), (1690, 455), (1400, 620), (1110, 455)], outline=az, width=9); d.text((1400, 420), 'distância', font=fo('mao', 82), fill=az, anchor='mm'); d.text((1400, 495), '< 20 ?', font=fo('mao', 86), fill=az, anchor='mm')
seta(d, (1230, 545), (1180, 745), pr); seta(d, (1570, 545), (1620, 745), pr); d.text((1100, 610), 'sim', font=fo('mao', 74), fill=vm); d.text((1640, 610), 'não', font=fo('mao', 74), fill=ve)
redondo(d, [1040, 755, 1330, 890], 18, outline=vm, width=9); d.text((1185, 822), 'parar', font=fo('mao', 88), fill=vm, anchor='mm')
redondo(d, [1470, 755, 1760, 890], 18, outline=ve, width=9); d.text((1615, 822), 'andar', font=fo('mao', 88), fill=ve, anchor='mm')
W.save(f'{S}/quadro.png')
# cartazes 700x1000
def cartaz(n, fundo, tinta, linhas, desenho):
    im = Image.new('RGB', (700, 1000), fundo); d = ImageDraw.Draw(im); desenho(d, tinta, fundo); y = 640
    for t, s in linhas: d.text((60, y), t, font=fo('russo', s), fill=tinta); y += int(s*1.08)
    im.save(f'{S}/{n}.png')
def laco(d, t, f):
    d.arc([150, 110, 550, 510], -60, 250, fill=t, width=74); d.polygon([(400, 40), (400, 235), (545, 140)], fill=t)
def garfo(d, t, f):
    d.line([(350, 560), (350, 380)], fill=t, width=60); d.line([(350, 400), (170, 200)], fill=t, width=60); d.line([(350, 400), (530, 200)], fill=t, width=60)
    d.ellipse([320, 370, 380, 430], fill=t); d.polygon([(90, 235), (225, 105), (95, 85)], fill=t); d.polygon([(610, 235), (475, 105), (605, 85)], fill=t)
def inseto(d, t, f):
    d.ellipse([220, 160, 480, 520], fill=t); d.ellipse([270, 80, 430, 230], fill=t); d.line([(350, 210), (350, 520)], fill=f, width=14)
    for s in (-1, 1):
        for y0, y1 in ((250, 180), (340, 340), (430, 510)): d.line([(350+s*110, y0), (350+s*235, y1)], fill=t, width=24)
        d.line([(350+s*40, 100), (350+s*90, 30)], fill=t, width=16); d.ellipse([350+s*62-28, 270, 350+s*62+28, 326], fill=f); d.ellipse([350+s*56-22, 390, 350+s*56+22, 434], fill=f)
cartaz('cartaz1', '#ffb703', '#14213d', [('REPITA', 128), ('até dar certo', 66)], laco)
cartaz('cartaz2', '#1668e8', '#ffffff', [('SE... SENÃO', 86), ('todo robô decide', 60)], garfo)
cartaz('cartaz3', '#f4f1ea', '#e0452b', [('ACHOU BUG?', 92), ('Parabéns, conserte!', 54)], inseto)
# tela do notebook 1200x750
W = Image.new('RGB', (1200, 750), '#f5f7fb'); d = ImageDraw.Draw(W); d.rectangle([0, 0, 1200, 64], fill='#ffffff'); d.text((36, 32), 'BLOKITO', font=fo('russo', 34), fill='#1668e8', anchor='lm'); d.ellipse([1110, 14, 1146, 50], fill='#19b26b')
for i in range(0, 1200, 40):
    for j in range(84, 750, 40): d.ellipse([i-1, j-1, i+2, j+2], fill='#d5dbe6')
def bl(x, y, w, cor, t, h=64): redondo(d, [x, y, x+w, y+h], 16, fill=cor); d.text((x+24, y+h/2), t, font=fo('rhd', 30, 700), fill='#fff', anchor='lm')
bl(90, 110, 420, '#e8a200', 'quando começar'); redondo(d, [90, 178, 560, 660], 16, fill='#f07f13'); bl(90, 178, 470, '#f07f13', 'repita para sempre')
bl(130, 250, 520, '#7b4be0', 'se  distância  <  20'); bl(170, 318, 360, '#1f7cf2', 'virar à direita  90°'); bl(130, 386, 200, '#7b4be0', 'senão'); bl(170, 454, 420, '#1f7cf2', 'andar para frente  10'); bl(130, 522, 300, '#d93c8a', 'buzinar')
W.save(f'{S}/tela.png')
