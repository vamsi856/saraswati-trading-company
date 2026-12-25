"""Loose slices for the poured sample piles (arrive.js): six slices of slices-10.webp, once for each pile photo, in that photo's own colours.
One row a pile, in the order of MAP in arrive.js. Run: python src/goods_arrive.py"""
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PILES = ["light", "golden", "red", "pale", "dark", "broad", "mixed", "halves"]
PICK, W, H = [(0, 0), (1, 0), (1, 1), (2, 1), (3, 1), (4, 0)], 150, 70
WIDE = {"broad": [(2, 0), (3, 0), (4, 1), (0, 0), (2, 0), (3, 0)], "mixed": [(0, 0), (2, 0), (1, 1), (4, 1), (2, 1), (3, 0)], "halves": [(4, 1), (2, 0), (4, 1), (4, 1), (2, 0), (4, 1)]}  # the coarse cuts and the halves are broad pieces  # which slices (column, row), and the size of a cell


def look(a):
    """mean and spread of the colour where there is something"""
    p = a[a[..., 3] > 200][:, :3].astype(float)
    return p.mean(0), p.std(0)


sheet = Image.open(f"{HERE}/media/gl/slices-10.webp").convert("RGBA")
out = Image.new("RGBA", (W * len(PICK), H * len(PILES)))
for r, k in enumerate(PILES):
    pm, ps = look(np.asarray(Image.open(f"{HERE}/media/img/{k}-900.webp").convert("RGBA")))
    for c, (x, y) in enumerate(WIDE.get(k, PICK)):
        cell = sheet.crop((x * 260, y * 120, x * 260 + 260, y * 120 + 120)).resize((W, H), Image.LANCZOS)
        a = np.asarray(cell).astype(float)
        m, s = look(a)
        # a slice on top catches a little more light and has fewer deep shadows than the pile as a whole
        a[..., :3] = np.clip((a[..., :3] - m) / s * ps * .8 + pm * 1.06, 0, 255)
        out.paste(Image.fromarray(a.astype("uint8")), (c * W, r * H))
p = f"{HERE}/media/gl/arrive-slices.webp"
out.save(p, quality=76, method=6)
print(p, out.size, os.path.getsize(p))
