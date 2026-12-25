"""The one slice that comes along (along.js): slice 4 of the atlas, the same cell the last scene draws, so the two can change places unseen.
Three rows of 394 x 116: the slice, the same slice in the shade, its shadow (strength already in it). Run: python src/goods_along.py"""
import json
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)) + "/media/gl"
L = json.load(open(HERE + "/layout.json"))
c, k = L["atlas"]["slices"][4], L["atlas"]["shadowSize"] / L["atlas"]["size"]
x, y, w, h = c["x"], c["y"], c["w"], c["h"]
cell = Image.open(HERE + "/atlas.webp").convert("RGBA").crop((x, y, x + w, y + h))
shade = np.asarray(cell).astype(float)
shade[..., :3] *= [.50, .45, .42]
soft = Image.open(HERE + "/atlas-shadow.webp").convert("RGB").getchannel(0).resize((w, h), Image.BICUBIC, (x * k, y * k, (x + w) * k, (y + h) * k))
dark = np.zeros((h, w, 4))
dark[..., :3] = L["shadow"]["rgb"]
dark[..., 3] = np.asarray(soft).astype(float) * L["shadow"]["alpha"]
out = Image.new("RGBA", (w, h * 3))
for i, a in enumerate((cell, Image.fromarray(shade.astype("uint8")), Image.fromarray(dark.astype("uint8")))):
    out.paste(a, (0, i * h))
p = HERE + "/along-slice.webp"
out.save(p, quality=90, alpha_quality=95, method=6)
print(p, out.size, os.path.getsize(p))
