#!/usr/bin/env python3
"""Generate 大六壬·玄枢 launcher icons and splash assets."""
import math, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..')
RES = os.path.join(ROOT, 'app/src/main/res')
FONT = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'

CREAM = (246, 235, 212, 255)
CREAM_SOFT = (243, 228, 200, 255)
GOLD = (201, 163, 91, 255)
GOLD_SOFT = (201, 163, 91, 120)
RED = (142, 43, 34, 255)
RED_DARK = (105, 28, 22, 255)


def gradient(size, top=(158, 56, 44), bottom=(108, 29, 23)):
    im = Image.new('RGBA', (size, size))
    d = ImageDraw.Draw(im)
    for y in range(size):
        t = y / max(1, size - 1)
        c = tuple(int(top[i] * (1 - t) + bottom[i] * t) for i in range(3)) + (255,)
        d.line([(0, y), (size, y)], fill=c)
    # radial warm glow upper-left
    glow = Image.new('L', (size, size), 0)
    gd = ImageDraw.Draw(glow)
    gd.ellipse([-size * .35, -size * .45, size * .95, size * .85], fill=36)
    glow = glow.filter(ImageFilter.GaussianBlur(size * .18))
    warm = Image.new('RGBA', (size, size), (255, 205, 140, 255))
    im = Image.composite(warm, im, glow.point(lambda v: int(v * .30)))
    return im


def draw_ring(d, cx, cy, r, width, color, ticks=0, tick_len=0, tick_width=0):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=color, width=width)
    if ticks:
        for i in range(ticks):
            a = math.radians(-90 + i * 360 / ticks)
            x1, y1 = cx + math.cos(a) * (r - 4), cy + math.sin(a) * (r - 4)
            x2, y2 = cx + math.cos(a) * (r - tick_len), cy + math.sin(a) * (r - tick_len)
            d.line([x1, y1, x2, y2], fill=color, width=tick_width)
            for x, y in ((x1, y1), (x2, y2)):
                d.ellipse([x - tick_width / 2, y - tick_width / 2,
                           x + tick_width / 2, y + tick_width / 2], fill=color)


def glyph(d, cx, cy, char, font, fill, shadow=None, dy=0):
    bbox = d.textbbox((0, 0), char, font=font)
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    x = cx - w / 2 - bbox[0]
    y = cy - h / 2 - bbox[1] + dy
    if shadow:
        d.text((x + dy * .45, y + dy * .45), char, font=font, fill=shadow)
    d.text((x, y), char, font=font, fill=fill)


def legacy_icon(size):
    S = 2048
    im = gradient(S)
    d = ImageDraw.Draw(im)
    cx = cy = S / 2
    # frame rings
    draw_ring(d, cx, cy, S * .402, int(S * .008), GOLD)
    draw_ring(d, cx, cy, S * .378, int(S * .0028), GOLD_SOFT)
    # 12 branch ticks
    draw_ring(d, cx, cy, S * .355, int(S * .0045), (201, 163, 91, 180), ticks=12,
              tick_len=int(S * .030), tick_width=int(S * .006))
    # subtle inner ring
    draw_ring(d, cx, cy, S * .250, int(S * .0022), (201, 163, 91, 95))
    f = ImageFont.truetype(FONT, int(S * .46))
    glyph(d, cx, cy, '壬', f, CREAM, shadow=(88, 20, 16, 160), dy=int(S * .004))
    return im.resize((size, size), Image.LANCZOS)


def round_icon(size):
    S = 2048
    base = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    grad = gradient(S)
    mask = Image.new('L', (S, S), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, S - 1, S - 1], fill=255)
    base.paste(grad, (0, 0), mask)
    d = ImageDraw.Draw(base)
    cx = cy = S / 2
    draw_ring(d, cx, cy, S * .410, int(S * .009), GOLD)
    draw_ring(d, cx, cy, S * .386, int(S * .003), GOLD_SOFT)
    draw_ring(d, cx, cy, S * .362, int(S * .0045), (201, 163, 91, 180), ticks=12,
              tick_len=int(S * .030), tick_width=int(S * .006))
    f = ImageFont.truetype(FONT, int(S * .46))
    glyph(d, cx, cy, '壬', f, CREAM, shadow=(88, 20, 16, 160), dy=int(S * .004))
    return base.resize((size, size), Image.LANCZOS)


def foreground(size):
    S = 1728
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx = cy = S / 2
    draw_ring(d, cx, cy, S * .300, int(S * .010), GOLD)
    draw_ring(d, cx, cy, S * .278, int(S * .0035), GOLD_SOFT)
    draw_ring(d, cx, cy, S * .258, int(S * .0055), (201, 163, 91, 190), ticks=12,
              tick_len=int(S * .028), tick_width=int(S * .007))
    f = ImageFont.truetype(FONT, int(S * .300))
    glyph(d, cx, cy, '壬', f, CREAM, shadow=(88, 20, 16, 150), dy=int(S * .003))
    return im.resize((size, size), Image.LANCZOS)


def splash(size):
    S = 1024
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # rounded red seal
    seal = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(seal)
    pad = int(S * .16)
    sd.rounded_rectangle([pad, pad, S - pad, S - pad], radius=int(S * .10), fill=RED)
    # gold border inside seal
    sd.rounded_rectangle([pad + int(S * .018), pad + int(S * .018),
                          S - pad - int(S * .018), S - pad - int(S * .018)],
                         radius=int(S * .085), outline=GOLD, width=int(S * .006))
    f = ImageFont.truetype(FONT, int(S * .40))
    glyph(sd, S / 2, S / 2, '壬', f, CREAM, shadow=(77, 17, 13, 150), dy=int(S * .004))
    im.alpha_composite(seal)
    return im.resize((size, size), Image.LANCZOS)


def main():
    preview = legacy_icon(1024)
    art = os.path.join(ROOT, 'art')
    os.makedirs(art, exist_ok=True)
    preview.save(os.path.join(art, 'icon-1024.png'))

    sizes = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}
    for name, px in sizes.items():
        folder = os.path.join(RES, 'mipmap-' + name)
        legacy_icon(px).save(os.path.join(folder, 'ic_launcher.png'))
        round_icon(px).save(os.path.join(folder, 'ic_launcher_round.png'))
        foreground({48: 108, 72: 162, 96: 216, 144: 324, 192: 432}[px]).save(
            os.path.join(folder, 'ic_launcher_foreground.png'))
    splash(1024).save(os.path.join(RES, 'drawable-nodpi', 'splash_logo.png'))
    splash(1024).save(os.path.join(RES, 'drawable-nodpi', 'splash_icon.png'))
    print('icons written')


if __name__ == '__main__':
    main()
