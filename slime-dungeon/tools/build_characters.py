#!/usr/bin/env python3
"""Slice the slime and enemy JPG sheets (checkerboard baked in) into clean, transparent, fixed-grid PNG sheets.

  python3 tools/build_characters.py <slime.jpg> <enemies.jpg> <out_dir>

Per frame: remove the background, keep the body, line every frame up on one ground baseline (feet / shadow),
bake a soft shadow (the real one where the art has a clean one, a synthesized one otherwise), downscale 5x
so one art pixel = about one game pixel, and snap to a small palette. Also writes *_flash.png: a white
silhouette of the body only (no shadow) used for the hit-flash.
"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sheetlib import load, hsv, masks

K = 5                  # source px per game px (scale 0.2)
CW = CH = 40           # output cell size
AX, AY = 20, 31        # anchor inside a cell: x centre, ground baseline row
SHADOW_A = 0.34

def perm_shadow(a, bg):
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    s, v = hsv(a)
    return (v > .30) & (v < .74) & (B > R + 6) & (B > G + 3) & ~bg

def find_frames(fg, region, n, minh):
    x0, y0, x1, y1 = region
    lab, _ = ndi.label(ndi.binary_dilation(fg, iterations=3))
    out = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        bx0, by0, bx1, by1 = sl[1].start, sl[0].start, sl[1].stop, sl[0].stop
        cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2
        if x0 <= cx < x1 and y0 <= cy < y1 and by1 - by0 >= minh:
            m = fg & (lab == i)
            l2, n2 = ndi.label(m, structure=np.ones((3, 3)))     # drop crumbs (shadow halos)
            if n2 > 1:
                ar = ndi.sum(m, l2, range(1, n2 + 1)); keep = [j + 1 for j, v in enumerate(ar) if v >= .03 * ar.max()]
                m = np.isin(l2, keep)
            ys, xs = np.where(m)
            out.append(dict(mask=m, x0=xs.min(), x1=xs.max() + 1, y0=ys.min(), y1=ys.max() + 1))
    out.sort(key=lambda f: f['x0'])
    assert len(out) == n, f'region {region}: expected {n} frames, found {len(out)}'
    return out

def crop(arr, x0, y0, w, h):
    out = np.zeros((h, w) + arr.shape[2:], arr.dtype)
    sx0, sy0, sx1, sy1 = max(x0, 0), max(y0, 0), min(x0 + w, arr.shape[1]), min(y0 + h, arr.shape[0])
    if sx1 > sx0 and sy1 > sy0: out[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = arr[sy0:sy1, sx0:sx1]
    return out

def ellipse_alpha(cx, cy, w, h):
    """Soft ellipse (cell coords) as 0..1 float image, drawn at 4x and averaged down."""
    big = Image.new('L', (CW * 4, CH * 4), 0)
    ImageDraw.Draw(big).ellipse([(cx - w / 2) * 4, (cy - h / 2) * 4, (cx + w / 2) * 4, (cy + h / 2) * 4], fill=255)
    return np.array(big.resize((CW, CH), Image.BOX)).astype(np.float32) / 255

def build_row(a, frames, shadows, synth, kind):
    """shadows: per-frame detected shadow bbox or None. synth(frame) -> (cx,cy,w,h) in source px."""
    bots = [(s[3] if s else f['y1']) for f, s in zip(frames, shadows)]
    base = int(np.percentile(bots, 90))
    cells = []
    for f, s in zip(frames, shadows):
        ax = int(round((s[0] + s[2]) / 2)) if s else int(round((f['x0'] + f['x1']) / 2))
        x0, y0 = ax - AX * K, base - AY * K
        m = crop(f['mask'], x0, y0, CW * K, CH * K)
        rgb = crop(a, x0, y0, CW * K, CH * K)
        core = ndi.binary_erosion(m, iterations=2)
        if core.any():
            idx = ndi.distance_transform_edt(~core, return_indices=True)[1]
            rgb = rgb[idx[0], idx[1]]                       # paint the fringe with the nearest solid colour
        rgb8 = np.array(Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).resize((CW, CH), Image.BOX))
        al = np.array(Image.fromarray((m * 255).astype(np.uint8)).resize((CW, CH), Image.BOX)) >= 128
        sx, sy, sw, sh = ((s[0] + s[2]) / 2, (s[1] + s[3]) / 2, s[2] - s[0], s[3] - s[1]) if s else synth(f, base, ax)
        sh_a = ellipse_alpha((sx - x0) / K, (sy - y0) / K, sw / K, sh / K) * SHADOW_A
        cells.append(dict(rgb=rgb8, body=al, shadow=sh_a))
    return cells

def quantize(rows, ncolors):
    px = np.concatenate([c['rgb'][c['body']] for r in rows for c in r]).reshape(-1, 1, 3)
    q = Image.fromarray(px.astype(np.uint8)).quantize(colors=ncolors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    pal = np.array(q.getpalette()[:3 * ncolors]).reshape(-1, 3).astype(np.int32)
    for r in rows:
        for c in r:
            p = c['rgb'][c['body']].astype(np.int32)
            c['rgb'][c['body']] = pal[((p[:, None, :] - pal[None]) ** 2).sum(2).argmin(1)]

def write_sheet(rows, names, out, label):
    cols = max(len(r) for r in rows)
    sheet = np.zeros((len(rows) * CH, cols * CW, 4), np.uint8); flash = np.zeros_like(sheet)
    for ri, r in enumerate(rows):
        for ci, c in enumerate(r):
            cell = np.zeros((CH, CW, 4), np.uint8)
            cell[..., 3] = (c['shadow'] * 255).astype(np.uint8)
            cell[c['body']] = np.concatenate([c['rgb'][c['body']], np.full((int(c['body'].sum()), 1), 255)], 1)
            sheet[ri * CH:(ri + 1) * CH, ci * CW:(ci + 1) * CW] = cell
            fl = np.zeros_like(cell); fl[c['body']] = 255
            flash[ri * CH:(ri + 1) * CH, ci * CW:(ci + 1) * CW] = fl
            b = c['body']; edge = b[0].any() or b[-1].any() or b[:, 0].any() or b[:, -1].any()
            if edge: print('  WARNING: frame touches the cell edge', label, names[ri], ci)
    Image.fromarray(sheet).save(out + '.png', optimize=True); Image.fromarray(flash).save(out + '_flash.png', optimize=True)
    print(f'{label}: {out}.png {sheet.shape[1]}x{sheet.shape[0]}  rows=' + ', '.join(f'{n}:{len(r)}' for n, r in zip(names, rows)))

def main(slime_jpg, enemy_jpg, outdir):
    global K
    os.makedirs(outdir, exist_ok=True)
    # ---------------- slime (scale 1/6: the hero stays small next to the skeletons) ----------------
    K = 6
    a = load(slime_jpg); bg, sh, fg = masks(a)
    lab, n = ndi.label(sh); sh_boxes = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        if (lab[sl] == i).sum() >= 300: sh_boxes.append((sl[1].start, sl[0].start, sl[1].stop, sl[0].stop))
    regions = {'front': (0, 130, 1407, 285, 8), 'back': (0, 290, 1407, 440, 8), 'left_src': (0, 480, 1407, 600, 10), 'right_src': (0, 635, 1407, 760, 10)}
    rows = {}
    for name, (x0, y0, x1, y1, cnt) in regions.items():
        frames = find_frames(fg, (x0, y0, x1, y1), cnt, 60)
        shads = []
        for f in frames:                                                   # a clean baked shadow under airborne frames
            c = [b for b in sh_boxes if f['x0'] - 20 <= (b[0] + b[2]) / 2 <= f['x1'] + 20 and y0 <= (b[1] + b[3]) / 2 < y1]
            shads.append(max(c, key=lambda b: (b[2] - b[0]) * (b[3] - b[1])) if c else None)
        synth = lambda f, base, ax: (ax, base - 8, (f['x1'] - f['x0']) * .8, 30)
        rows[name] = build_row(a, frames, shads, synth, 'slime')
    # the art for "LEFT WALK" faces right and vice versa, so the rows are swapped here
    order = [('front', rows['front']), ('back', rows['back']), ('left', rows['right_src']), ('right', rows['left_src'])]
    quantize([r for _, r in order], 14)
    write_sheet([r for _, r in order], [n for n, _ in order], os.path.join(outdir, 'slime'), 'slime')

    # ---------------- bats + skeletons (scale 1/5) ----------------
    K = 5
    a = load(enemy_jpg); bg, sh, fg = masks(a)
    lab, n = ndi.label(sh); sh_boxes = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        if (lab[sl] == i).sum() >= 300 and sl[0].start < 450: sh_boxes.append((sl[1].start, sl[0].start, sl[1].stop, sl[0].stop))
    fg_sk = ~bg & ~perm_shadow(a, bg); fg_sk = ndi.binary_opening(fg_sk, structure=np.ones((2, 2)))
    L, Rr = (0, 700), (700, 1376)
    spec = [('bat_front', L, (150, 290), 6, 'bat'), ('bat_back', Rr, (150, 290), 6, 'bat'), ('bat_left', L, (320, 440), 6, 'bat'), ('bat_right', Rr, (320, 440), 6, 'bat'),
            ('skel_front', L, (480, 615), 8, 'skel'), ('skel_back', Rr, (480, 615), 8, 'skel'),
            ('skel_left', Rr, (625, 760), 8, 'skel'),   # source "RIGHT WALK" faces left
            ('skel_right', L, (625, 760), 8, 'skel')]   # source "LEFT WALK" faces right
    rows, names = [], []
    for name, (xa, xb), (ya, yb), cnt, kind in spec:
        if kind == 'bat':
            frames = find_frames(fg, (xa, ya, xb, yb), cnt, 45)
            shads = []
            for f in frames:
                c = [b for b in sh_boxes if f['x0'] - 25 <= (b[0] + b[2]) / 2 <= f['x1'] + 25 and ya <= (b[1] + b[3]) / 2 < yb + 40]
                shads.append(max(c, key=lambda b: (b[2] - b[0]) * (b[3] - b[1])) if c else None)
            synth = lambda f, base, ax: (ax, base - 8, 55, 18)
        else:
            frames = find_frames(fg_sk, (xa, ya, xb, yb), cnt, 45); shads = [None] * cnt
            synth = lambda f, base, ax: (ax, base - 6, max(48, (f['x1'] - f['x0']) * .85), 17)
        rows.append(build_row(a, frames, shads, synth, kind)); names.append(name)
    quantize(rows, 26)
    write_sheet(rows, names, os.path.join(outdir, 'enemies'), 'enemies')

if __name__ == '__main__':
    main(*sys.argv[1:4])
