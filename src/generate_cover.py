from PIL import Image, ImageDraw, ImageFont, ImageFilter
import argparse
import os


def load_font(size: int):
    paths = [
        '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
        '/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc',
        '/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc',
    ]
    for path in paths:
        try:
            return ImageFont.truetype(path, size)
        except Exception:
            continue
    return ImageFont.load_default()


def make_cover(output_path: str):
    W, H = 1280, 1280
    S = 2
    w, h = W * S, H * S

    base = Image.new('RGBA', (w, h), (255, 255, 255, 255))
    draw = ImageDraw.Draw(base)

    for y in range(h):
        t = y / h
        draw.line([(0, y), (w, y)], fill=(int(255 - 8*t), int(242 - 18*t), int(255 - 28*t), 255))

    glow = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for cx, cy, rr, col in [
        (w*0.22, h*0.20, 350*S, (255, 220, 245, 120)),
        (w*0.78, h*0.22, 320*S, (220, 240, 255, 110)),
        (w*0.50, h*0.70, 420*S, (255, 210, 210, 100)),
    ]:
        gd.ellipse((cx-rr, cy-rr, cx+rr, cy+rr), fill=col)
    glow = glow.filter(ImageFilter.GaussianBlur(50*S//2))
    base = Image.alpha_composite(base, glow)

    draw = ImageDraw.Draw(base)
    pad = 90 * S
    draw.rounded_rectangle((pad, pad, w-pad, h-pad), radius=70*S, fill=(255, 255, 255, 236), outline=(255, 185, 210, 255), width=8*S)

    cx, cy = w // 2, int(h * 0.49)
    outline = (142, 52, 78, 255)
    body_main = (255, 108, 138, 255)
    body_light = (255, 154, 180, 255)

    for i in range(5):
        yy = cy + 170*S + i*30*S
        ww = 220*S - i*18*S
        draw.rounded_rectangle((cx-ww//2, yy, cx+ww//2, yy+24*S), radius=12*S, fill=body_main if i % 2 == 0 else body_light, outline=outline, width=4*S)

    draw.ellipse((cx-210*S, cy-110*S, cx+210*S, cy+260*S), fill=body_main, outline=outline, width=8*S)
    draw.ellipse((cx-150*S, cy-250*S, cx+150*S, cy-20*S), fill=body_light, outline=outline, width=7*S)
    draw.ellipse((cx-130*S, cy-20*S, cx+130*S, cy+200*S), fill=(255, 188, 206, 190), outline=None)

    for off in (-95*S, 95*S):
        draw.ellipse((cx+off-42*S, cy-110*S, cx+off+42*S, cy-60*S), fill=(255, 120, 150, 170))

    for off in (-58*S, 58*S):
        draw.ellipse((cx+off-44*S, cy-210*S, cx+off+44*S, cy-120*S), fill=(255, 255, 255, 255), outline=outline, width=5*S)
        draw.ellipse((cx+off-24*S, cy-186*S, cx+off+24*S, cy-132*S), fill=(58, 89, 190, 255))
        draw.ellipse((cx+off-12*S, cy-176*S, cx+off+12*S, cy-144*S), fill=(20, 28, 62, 255))
        draw.ellipse((cx+off-18*S, cy-178*S, cx+off-8*S, cy-168*S), fill=(255, 255, 255, 255))

    draw.arc((cx-55*S, cy-150*S, cx+55*S, cy-86*S), start=15, end=165, fill=outline, width=6*S)
    draw.line((cx-70*S, cy-250*S, cx-200*S, cy-340*S), fill=outline, width=6*S)
    draw.line((cx+70*S, cy-250*S, cx+200*S, cy-340*S), fill=outline, width=6*S)

    draw.rounded_rectangle((220*S, 930*S, w-220*S, 1125*S), radius=48*S, fill=(255, 240, 248, 248), outline=(255, 164, 198, 255), width=7*S)
    text = '我是小龙虾'
    font = load_font(52)
    box = draw.textbbox((0, 0), text, font=font)
    tw, th = box[2] - box[0], box[3] - box[1]
    tx = (w - tw) // 2
    ty = int((930*S + 1125*S - th) // 2)
    draw.text((tx, ty), text, font=font, fill=(195, 66, 102, 255))

    out = base.resize((W, H), Image.Resampling.LANCZOS).convert('RGB')
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    out.save(output_path, 'PNG', optimize=True)
    print(f'generated: {output_path}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Generate default anime lobster cover image')
    parser.add_argument('--output', default='assets/xhs_default.png', help='output png path')
    args = parser.parse_args()
    make_cover(args.output)
