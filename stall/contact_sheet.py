"""stage-0..7.png -> contact-sheet.png (all eight side by side, labelled). Needs Pillow."""
import sys
from PIL import Image, ImageDraw, ImageFont
names = ['0  Toy', '1  Model', '2  Colour', '3  Materials', '4  Light', '5  Snow', '6  Weather', '7  Camera']
W, H, PAD, BAR = 360, 640, 10, 54
sheet = Image.new('RGB', (len(names) * (W + PAD) + PAD, H + BAR + PAD), (16, 16, 18))
d = ImageDraw.Draw(sheet)
try:
    font = ImageFont.load_default(size=30)
except TypeError:
    font = ImageFont.load_default()
for i, n in enumerate(names):
    im = Image.open('stage-%d.png' % i).convert('RGB').resize((W, H), Image.LANCZOS)
    x = PAD + i * (W + PAD)
    sheet.paste(im, (x, BAR))
    d.text((x + 8, 10), n, fill=(240, 240, 240), font=font)
sheet.save(sys.argv[1] if len(sys.argv) > 1 else 'contact-sheet.png')
print('saved')
