#!/usr/bin/env python3
"""Cut the blue player slime (assets/source/blue_slime_sheet1.png) into assets/slime.png + slime_flash.png.

  python3 tools/build_player.py assets/source/blue_slime_sheet1.png assets

Rows written: 0 = idle, 1 = walk/hop. The art is a side-less dome, so all four facings share the walk row.
The first frame of each source row is a differently coloured "key" frame and is skipped.
This replaces the green slime made by build_characters.py (that script also rebuilds the enemies).
"""
import sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

CW = CH = 40; AX, AY = 20, 31; S = 0.21
BANDS = [(110, 235), (340, 450)]          # idle, walk (y ranges on the 1800x1200 sheet)

def frames(a, y0, y1):
    reg = a[y0:y1, 200:]
    fg = (reg.max(2).astype(int) - reg.min(2)) > 25
    lab, _ = ndi.label(ndi.binary_dilation(fg, iterations=4))
    out = []
    for i, s in enumerate(ndi.find_objects(lab), 1):
        m = fg[s] & (lab[s] == i)
        if m.sum() > 400: out.append((s, m))
    out.sort(key=lambda o: o[0][1].start)
    return out

def cell(a, y0, s, m):
    h, w = m.shape
    rgba = np.dstack([a[y0 + s[0].start:y0 + s[0].stop, 200 + s[1].start:200 + s[1].stop], (m * 255).astype(np.uint8)])
    im = Image.fromarray(rgba, 'RGBA').convert('RGBa').resize((max(1, round(w * S)), max(1, round(h * S))), Image.BOX).convert('RGBA')
    px = np.array(im); px[..., 3] = np.where(px[..., 3] >= 120, 255, 0)
    body = Image.fromarray(px, 'RGBA')
    c = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    sh = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); sw = int(body.width * .95)
    ImageDraw.Draw(sh).ellipse([AX - sw // 2, AY - 2, AX + sw // 2, AY + 3], fill=(0, 0, 0, 85))
    c.alpha_composite(sh)
    c.alpha_composite(body, (AX - body.width // 2, AY + 1 - body.height))
    flash = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    wh = Image.new('RGBA', body.size, (255, 255, 255, 255)); wh.putalpha(body.getchannel('A'))
    flash.alpha_composite(wh, (AX - body.width // 2, AY + 1 - body.height))
    return c, flash

def main(src, out):
    a = np.array(Image.open(src).convert('RGB'))
    rows = []
    for y0, y1 in BANDS:
        fr = frames(a, y0, y1); assert len(fr) == 8, len(fr)
        rows.append([cell(a, y0, s, m) for s, m in fr[1:]])
    sheet = Image.new('RGBA', (CW * 7, CH * 2)); fl = Image.new('RGBA', sheet.size)
    for r, row in enumerate(rows):
        for i, (c, f) in enumerate(row):
            sheet.paste(c, (i * CW, r * CH)); fl.paste(f, (i * CW, r * CH))
    sheet.save(out + '/slime.png'); fl.save(out + '/slime_flash.png'); print('slime.png', sheet.size, 'rows=idle:7, walk:7')

if __name__ == '__main__': main(*sys.argv[1:3])
