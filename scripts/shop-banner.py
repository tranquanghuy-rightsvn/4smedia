# Shop banners: remove the 4S mark and write the shop name, from the original banners in the seed folder.
# Usage: python3 scripts/shop-banner.py html/_src/seed/shop-banner html/assets/img/ads
import sys
from PIL import Image, ImageDraw, ImageFont
S, OUT = sys.argv[1], sys.argv[2]
NAME = 'KHOA AUTHENTIC SHOP'
FONT = '/System/Library/Fonts/Supplemental/Arial Narrow Bold.ttf'

def banner(kind, old_x, old_end, rest_end, spacing):
    """old_x..old_end: the old name; old_end..rest_end: what follows it and moves along with the new name."""
    src = Image.open(f'{S}/base-{kind}.png').convert('RGB')
    w, h = src.size
    bg = src.crop((0, 1, w, 2)).resize((w, h))  # the background only changes horizontally
    out = src.copy()
    out.paste(bg.crop((0, 0, rest_end, h)), (0, 0))
    # Size and baseline of the old name
    p, b = src.load(), bg.load()
    ys = [y for y in range(h) if any(min(p[x, y]) > 200 for x in range(old_x, old_end))]
    top, base = ys[0], ys[-1] + 1
    size = 10
    while True:
        f = ImageFont.truetype(FONT, size + 1)
        bb = f.getbbox('H', anchor='ls')
        if bb[3] - bb[1] > base - top - 1: break
        size += 1
    f = ImageFont.truetype(FONT, size)
    d = ImageDraw.Draw(out); x = left = round(h * 0.28)
    for c in NAME:
        d.text((x, base), c, font=f, fill='white', anchor='ls'); x += f.getlength(c) + spacing
    shift = round(x - spacing) - old_end
    o = out.load()
    for y in range(h):
        for q in range(old_end + 1, rest_end):
            if max(abs(p[q, y][i] - b[q, y][i]) for i in range(3)) > 6: o[q + shift, y] = p[q, y]
    print(kind, 'font', size, 'name', left, '-', round(x), 'shift', shift)
    out.save(f'{OUT}/ad-shop-{kind}.png', optimize=True)

banner('mb', 127, 390, 500, 1)
banner('wide', 142, 501, 1725, 1.5)
