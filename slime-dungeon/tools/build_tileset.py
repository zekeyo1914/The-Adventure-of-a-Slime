#!/usr/bin/env python3
"""Cut the dungeon tileset JPG into a tidy 16px-grid atlas (assets/tileset.png) and print the ASSETS.tileset map.

  python3 tools/build_tileset.py <tileset.jpg> <out_dir>

The JPG draws each piece on a flat pale background and its own "tile" is ~27px, so everything is scaled by 16/27
to the game's 16px tile. Walls/floor/water/stairs are 27x27 patches; objects (chests, statues, coffins, flames,
the gargoyle...) are cut out by piece number (pieces are numbered by detection order, see detect()).
"""
import sys, os, json, math
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

S = 16 / 27.0
TS = 16

def detect(a):
    bgc = np.median(a[500:520, 500:520].reshape(-1, 3), 0)
    fg = ~(np.abs(a - bgc).max(2) < 26)
    fg[:480] = False; fg[1955:] = False
    lab, n = ndi.label(ndi.binary_dilation(fg, iterations=3))
    boxes = []
    for i, sl in enumerate(ndi.find_objects(lab), 1):
        x0, y0, x1, y1 = sl[1].start, sl[0].start, sl[1].stop, sl[0].stop
        if (x1 - x0) * (y1 - y0) >= 300 and (fg[sl] & (lab[sl] == i)).sum() > 150: boxes.append((x0, y0, x1, y1))
    boxes.sort(key=lambda b: (b[1] // 40, b[0]))
    return bgc, fg, boxes

class Atlas:
    def __init__(self, a, bgc, fg, boxes):
        self.a, self.bgc, self.fg, self.boxes = a, bgc, fg, boxes
        self.items, self.map = [], {}

    # ---- source helpers ----
    def patch(self, x, y, w=27, h=27, out=(16, 16)):
        c = Image.fromarray(self.a[y:y + h, x:x + w].astype(np.uint8)).resize(out, Image.BOX)
        return np.dstack([np.array(c), np.full(out[::-1], 255, np.uint8)])

    def cutout(self, x0, y0, x1, y1, scale=S):
        rgb = self.a[y0:y1, x0:x1]; m = self.fg[y0:y1, x0:x1]
        m = ndi.binary_opening(m, structure=np.ones((2, 2)))
        core = ndi.binary_erosion(m, iterations=2)
        if core.any():
            idx = ndi.distance_transform_edt(~core, return_indices=True)[1]; rgb = rgb[idx[0], idx[1]]
        size = (max(1, round((x1 - x0) * scale)), max(1, round((y1 - y0) * scale)))
        c = np.array(Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).resize(size, Image.BOX))
        al = np.array(Image.fromarray((m * 255).astype(np.uint8)).resize(size, Image.BOX)) >= 128
        out = np.dstack([c, al.astype(np.uint8) * 255])
        ys, xs = np.where(al)
        return out[ys.min():ys.max() + 1, xs.min():xs.max() + 1] if len(ys) else out

    def piece(self, i, scale=S):
        return self.cutout(*self.boxes[i], scale=scale)

    # ---- packing ----
    def add(self, name, img, variant=False):
        """img: RGBA array. Stored bottom-centre aligned in a cell of whole tiles."""
        h, w = img.shape[:2]; tw, th = math.ceil(w / TS), math.ceil(h / TS)
        cell = np.zeros((th * TS, tw * TS, 4), np.uint8)
        ox, oy = (tw * TS - w) // 2, th * TS - h
        cell[oy:oy + h, ox:ox + w] = img
        self.items.append((name, cell, variant))

    def save(self, out, cols=24, ncolors=56):
        pos, x, y, shelf = {}, 0, 0, 0
        placed = []
        for name, cell, v in self.items:
            th, tw = cell.shape[0] // TS, cell.shape[1] // TS
            if x + tw > cols: x, y, shelf = 0, y + shelf, 0
            placed.append((name, cell, v, x, y, tw, th)); x += tw; shelf = max(shelf, th)
        rows = y + shelf
        sheet = np.zeros((rows * TS, cols * TS, 4), np.uint8)
        for name, cell, v, cx, cy, tw, th in placed:
            sheet[cy * TS:(cy + th) * TS, cx * TS:(cx + tw) * TS] = cell
            e = [cx, cy] + ([tw, th] if (tw, th) != (1, 1) else [])
            if v: self.map.setdefault(name, []).append(e)
            else: self.map[name] = e
        op = sheet[..., 3] > 0                                  # snap colours to a small palette (cleans JPEG noise)
        px = sheet[op][:, :3].reshape(-1, 1, 3)
        q = Image.fromarray(px).quantize(colors=ncolors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        pal = np.array(q.getpalette()[:3 * ncolors]).reshape(-1, 3).astype(np.int32)
        p = sheet[op][:, :3].astype(np.int32)
        sheet[op, :3] = pal[((p[:, None, :] - pal[None]) ** 2).sum(2).argmin(1)]
        sheet[..., 3] = np.where(sheet[..., 3] >= 128, 255, np.where(sheet[..., 3] > 0, sheet[..., 3], 0))
        Image.fromarray(sheet).save(os.path.join(out, 'tileset.png'), optimize=True)
        print(f'tileset.png {sheet.shape[1]}x{sheet.shape[0]}  ({len(self.items)} entries)')

def main(src, out):
    os.makedirs(out, exist_ok=True)
    a = np.array(Image.open(src).convert('RGB')).astype(np.float32)
    bgc, fg, boxes = detect(a)
    assert len(boxes) == 132, f'piece detection changed ({len(boxes)} pieces)'
    A = Atlas(a, bgc, fg, boxes)

    # ---------- floor: flat taupe sampled from the sheet, with seams / a slab inset ----------
    base = np.median(a[668:705, 36:81].reshape(-1, 3), 0)
    def floor_tile(seam_r, seam_b, specks=0, slab=None):
        t = np.zeros((16, 16, 4), np.uint8); t[..., :3] = base; t[..., 3] = 255
        line = (base * .86).astype(np.uint8)
        if seam_b: t[15, :, :3] = line
        if seam_r: t[:, 15, :3] = line
        rs = np.random.RandomState(7 + specks)
        for _ in range(specks): t[rs.randint(2, 14), rs.randint(2, 14), :3] = (base * .9).astype(np.uint8)
        if slab is not None:
            m = slab[..., 3] > 0; t[m] = slab[m]
        return t
    sx0, sy0 = 485 + 3, 1107 + 3                               # first slab of the 4x4 slab piece
    sl = A.patch(sx0 - 2, sy0 - 2, 27, 27)
    ssrc = a[sy0 - 2:sy0 + 25, sx0 - 2:sx0 + 25]
    smask = np.abs(ssrc - bgc).max(2) >= 26
    sm = np.array(Image.fromarray((ndi.binary_erosion(smask, iterations=2) * 255).astype(np.uint8)).resize((16, 16), Image.BOX)) >= 128
    slab = sl.copy(); slab[..., 3] = np.where(sm, 255, 0)
    for n, t in (('floor', floor_tile(0, 1)), ('floor', floor_tile(1, 1, 2)), ('floor', floor_tile(0, 1, 0, slab))): A.add(n, t, True)

    # ---------- walls: dark void top, cobble face (two tiles tall, ledge at the bottom) ----------
    wx, wy = 21 + 28, 512
    A.add('wallTop', A.patch(wx, wy + 22))
    A.add('wallFaceUp', A.patch(wx, wy + 72))
    A.add('wallFace', A.patch(wx, wy + 100))

    # ---------- water: sampled teal + two shifted wave frames ----------
    teal = np.median(a[907:927, 512:530].reshape(-1, 3), 0)
    wx0, wy0, wx1, wy1 = boxes[61]
    for off in (0, 14):
        t = np.zeros((16, 16, 4), np.uint8); t[..., :3] = teal; t[..., 3] = 255
        src = a[wy0 + 6:wy0 + 33, wx0 + 40 + off:wx0 + 67 + off]
        wm = np.abs(src - bgc).max(2) >= 26
        wmm = np.array(Image.fromarray((wm * 255).astype(np.uint8)).resize((16, 16), Image.BOX)) >= 110
        wc = np.array(Image.fromarray(src.astype(np.uint8)).resize((16, 16), Image.BOX))
        t[wmm, :3] = wc[wmm]; A.add('water', t, True)

    # ---------- stairs, doors, spikes ----------
    A.add('stairs', A.patch(470 + 22, 1002 + 40))
    dx, dy = 21, 1132                                           # three doors in one wall piece
    for name, (rx0, rx1) in (('doorLocked', (114, 152)), ('gate', (63, 100))):
        c = np.array(Image.fromarray(a[dy + 24:dy + 82, dx + rx0:dx + rx1].astype(np.uint8)).resize((16, 24), Image.BOX))
        A.add(name, np.dstack([c, np.full((24, 16), 255, np.uint8)]))
    plate = A.patch(551 + 3, 1234 + 3)
    A.add('spikesDown', plate)
    sp = A.piece(59, scale=S * .78)
    up = plate.copy(); h, w = sp.shape[:2]; ox, oy = (16 - w) // 2, 15 - h
    for yy in range(h):
        for xx in range(w):
            if sp[yy, xx, 3] and 0 <= oy + yy < 16 and 0 <= ox + xx < 16: up[oy + yy, ox + xx] = sp[yy, xx]
    A.add('spikesUp', up)

    # ---------- objects (by piece number) ----------
    A.add('chestClosed', A.piece(100)); A.add('chestOpen', A.piece(98))
    for i in (123, 124, 125): A.add('statue', A.piece(i), True)
    for i in (85, 94): A.add('sarcophagus', A.piece(i), True)
    for i in (103, 104): A.add('coffin', A.piece(i), True)
    for i in (129, 130): A.add('torch', A.piece(i), True)
    A.add('key', A.piece(131))
    A.add('boss', A.piece(111))
    A.add('skullPile', A.piece(112)); A.add('skull', A.piece(116)); A.add('bones', A.piece(113))
    A.save(out)
    print('\n// ---- paste into ASSETS.tileset.map in js/config.js ----')
    print(json.dumps(A.map, separators=(',', ':')))

if __name__ == '__main__':
    main(*sys.argv[1:3])
