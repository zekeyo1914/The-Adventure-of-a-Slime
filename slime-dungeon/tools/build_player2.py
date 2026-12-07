#!/usr/bin/env python3
"""Cut the 5-row blue slime sheet (assets/source/blue_slime_sheet3.png, grey backdrop) into assets/slime.png + slime_flash.png.

  python3 tools/build_player2.py assets/source/blue_slime_sheet3.png assets

Rows written (40x40 cells, feet anchor at (20,31)): 0 idle, 1 walk, 2 run, 3 run+attack (used for the dodge), 4 jump (used for the slam).
The first frame of each source row is a differently coloured "key" frame and is skipped. Frames keep their height above the
ground (jump frames float). No shadow is baked in: the game draws a live one so it can shrink while the slime hovers/jumps.
Run this last (build_characters.py / build_player.py would overwrite slime.png).
"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi

CW = CH = 40; AX, AY = 20, 31; S = 0.26; LABEL_X = 195

def main(src, out):
    a = np.array(Image.open(src).convert('RGB')).astype(int)
    bg = a[2, 2]
    fg = np.abs(a - bg).sum(2) > 40
    fg[:, :LABEL_X] = False
    # rows = bands of foreground along y (small gaps merged)
    prof = ndi.binary_closing(fg.any(1), structure=np.ones(9))
    lab, n = ndi.label(prof); bands = [(s[0].start, s[0].stop) for s in ndi.find_objects(lab)]
    assert len(bands) == 5, bands
    rows = []
    for y0, y1 in bands:
        sub = fg[y0:y1]
        l2, _ = ndi.label(ndi.binary_dilation(sub, iterations=5))
        fr = []
        for i, s in enumerate(ndi.find_objects(l2), 1):
            m = sub[s] & (l2[s] == i)
            if m.sum() > 300: fr.append((s, m))
        fr.sort(key=lambda o: o[0][1].start)
        base = fr[0][0][0].stop + y0                      # ground line = bottom of the row's first (key) frame
        rows.append((y0, base, fr[1:]))
    cols = max(len(r[2]) for r in rows)
    sheet = Image.new('RGBA', (CW * cols, CH * len(rows))); fl = Image.new('RGBA', sheet.size)
    for r, (y0, base, fr) in enumerate(rows):
        for i, (s, m) in enumerate(fr):
            h, w = m.shape
            rgba = np.dstack([a[y0 + s[0].start:y0 + s[0].stop, s[1].start:s[1].stop].astype(np.uint8), (m * 255).astype(np.uint8)])
            im = Image.fromarray(rgba, 'RGBA').convert('RGBa').resize((max(1, round(w * S)), max(1, round(h * S))), Image.BOX).convert('RGBA')
            px = np.array(im); px[..., 3] = np.where(px[..., 3] >= 120, 255, 0); body = Image.fromarray(px, 'RGBA')
            lift = round((base - (y0 + s[0].stop)) * S)    # how far above the ground this frame floats
            pos = (AX - body.width // 2, AY + 1 - body.height - max(0, lift))
            c = Image.new('RGBA', (CW, CH)); c.alpha_composite(body, pos)
            wh = Image.new('RGBA', body.size, (255, 255, 255, 255)); wh.putalpha(body.getchannel('A'))
            f = Image.new('RGBA', (CW, CH)); f.alpha_composite(wh, pos)
            sheet.paste(c, (i * CW, r * CH)); fl.paste(f, (i * CW, r * CH))
    sheet.save(out + '/slime.png'); fl.save(out + '/slime_flash.png')
    print('slime.png', sheet.size, 'frames per row:', [len(r[2]) for r in rows])

if __name__ == '__main__': main(*sys.argv[1:3])
