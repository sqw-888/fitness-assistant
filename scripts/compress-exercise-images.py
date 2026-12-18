"""压缩动作图:PNG -> 800px 宽 WebP(约 100-200KB/张)"""
from PIL import Image
import os

D = 'apps/web/public/exercise-images'
MAX_W = 800
QUALITY = 82

files = sorted(f for f in os.listdir(D) if f.lower().endswith('.png'))
before = sum(os.path.getsize(os.path.join(D, f)) for f in files)

for f in files:
    p = os.path.join(D, f)
    im = Image.open(p).convert('RGB')
    w, h = im.size
    if w > MAX_W:
        im = im.resize((MAX_W, int(h * MAX_W / w)), Image.LANCZOS)
    out = os.path.join(D, f.rsplit('.', 1)[0] + '.webp')
    im.save(out, 'WEBP', quality=QUALITY, method=6)
    os.remove(p)

after = sum(os.path.getsize(os.path.join(D, f)) for f in os.listdir(D))
print(f'压缩前: {before/1024/1024:.1f} MB -> 压缩后: {after/1024/1024:.1f} MB')
print(f'文件数: {len(files)} 张,平均 {after/len(files)/1024:.0f} KB/张')
