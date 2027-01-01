# clean snapshot (no captions) -> 9:16 and 3:4 covers. usage: python3 tools/thumbs.py snapshot.png
import sys, os
from PIL import Image, ImageDraw, ImageFont, ImageEnhance, ImageFilter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = ImageFont.truetype(R + "/assets/fonts/comicbd.ttf", 138)
im = Image.open(sys.argv[1]).convert("RGB"); im = ImageEnhance.Color(ImageEnhance.Contrast(im).enhance(1.12)).enhance(1.1).convert("RGBA")
L = [("A TANK WITH", "#ffffff", 345), ("TEETH?!", "#78C8FF", 505)]
sh = Image.new("RGBA", im.size); d = ImageDraw.Draw(sh)
for t, c, y in L: d.text((547, y + 10), t, font=F, fill=(0, 0, 0, 170), stroke_width=10, stroke_fill=(0, 0, 0, 170), anchor="mm")
im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(7))); d = ImageDraw.Draw(im)
for t, c, y in L: d.text((540, y), t, font=F, fill=c, stroke_width=10, stroke_fill="#000000", anchor="mm")
im = im.convert("RGB"); os.makedirs(R + "/cover", exist_ok=True)
im.save(R + "/cover/cover_9x16.png"); im.crop((0, 240, 1080, 1680)).save(R + "/cover/cover_3x4.png")
