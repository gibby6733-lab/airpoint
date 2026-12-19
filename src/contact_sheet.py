"""python3 src/contact_sheet.py out.png cols label_prefix file1 file2 ...  (tiles images with frame labels)"""
import sys
from PIL import Image, ImageDraw
out, cols = sys.argv[1], int(sys.argv[2]); files = sys.argv[3:]
ims = [Image.open(f).convert('RGB') for f in files]
w, h = ims[0].size
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * w, rows * h))
for i, (im, f) in enumerate(zip(ims, files)):
    d = ImageDraw.Draw(im); d.text((6, 6), f.split('_')[-1].split('.')[0], fill=(255, 220, 80))
    sheet.paste(im, ((i % cols) * w, (i // cols) * h))
sheet.save(out)
