# Replace the drawn jerseys on the "Đồng phục đội bóng" banners with real jersey cut-outs.
# Usage: python3 scripts/kit-banner.py html/_src/seed/kit html/assets/img/ads
# Inputs in the kit folder: base-wide.png / base-mb.png (banner with the old drawn shirts) and barca/real/mu.png
# (shirts with the background removed by macOS Vision, VNGenerateForegroundInstanceMaskRequest).
import sys
from PIL import Image, ImageFilter
S = sys.argv[1]; OUT = sys.argv[2]

def heal(im, x0, x1, y0=0, y1=None):
    """Repaint columns x0..x1 with the row's background gradient (linear between the two edge columns)."""
    px = im.load(); y1 = im.height if y1 is None else y1
    for y in range(y0, y1):
        a, b = px[x0 - 1, y], px[x1 + 1, y]
        for x in range(x0, x1 + 1):
            t = (x - x0 + 1) / (x1 - x0 + 2)
            px[x, y] = tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))

def jersey(name, h):
    j = Image.open(f'{S}/{name}.png').convert('RGBA')
    return j.resize((round(j.width * h / j.height), h), Image.LANCZOS)

def place(canvas, j, x, y):
    sh = Image.new('RGBA', j.size, (0, 0, 0, 0))
    sh.putalpha(j.getchannel('A').point(lambda v: v * 0.45))
    sh = sh.filter(ImageFilter.GaussianBlur(6))
    canvas.alpha_composite(sh, (x + 5, y + 7))
    canvas.alpha_composite(j, (x, y))

# Wide 2660x280: drawn shirts sat in x≈1615–2225, the CTA starts at ≈2255.
w = Image.open(f'{S}/base-wide.png').convert('RGB'); heal(w, 1600, 2240); w = w.convert('RGBA')
H = 246; xs = 1610
for name in ['barca', 'real', 'mu']:
    j = jersey(name, H); place(w, j, xs, (280 - H) // 2); xs += j.width + 14
print('wide right edge', xs)
w.convert('RGB').save(f'{OUT}/ad-kit-wide.png', optimize=True)

# Mobile 900x220: one drawn shirt in x≈700–895. Three shirts fanned: two behind, one in front.
m = Image.open(f'{S}/base-mb.png').convert('RGB'); heal(m, 690, 898); m = m.convert('RGBA')
back = 150; front = 192
r, u, b = jersey('real', back), jersey('mu', back), jersey('barca', front)
L = 702  # title ends at x≈688
place(m, r, L, 40); place(m, u, 900 - u.width - 4, 40)
place(m, b, L + (900 - 4 - L - b.width) // 2, 14)
m.convert('RGB').save(f'{OUT}/ad-kit-mb.png', optimize=True)
