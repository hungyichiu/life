"""實習記者客串動畫的圖：去背、切格、輸出 WebP。

用法：
  python3 scripts/cameo/cut_sprites.py <Gemini 圖檔> <場景名> <顯示高度px> [切點x,切點x]

例：python3 scripts/cameo/cut_sprites.py ~/Downloads/car.jpeg car4 92
會輸出 public/cameo/car4-1.webp、-2、-3（2 倍解析度），並印出 <img> 要填的寬高。

圖的規則：一列三格（前兩格忙碌動作輪流播放、第三格打招呼），背景整片平塗淺灰 #D9D9D9，
三格之間留空。格子之間有東西連在一起切不開時，用第四個參數指定切點的 x 座標（原圖像素）。
需要 numpy、scipy、Pillow（pip install numpy scipy pillow）。
"""
import sys, os, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
src, name, height = sys.argv[1], sys.argv[2], int(sys.argv[3])
n_frames = 3
split_x = [int(x) for x in sys.argv[4].split(',')] if len(sys.argv) > 4 else None
out_dir = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'cameo')
im = np.asarray(Image.open(src).convert('RGB')).astype(int)
mx, mn = im.max(-1), im.min(-1)
edge = np.concatenate([im[0], im[-1], im[:, 0], im[:, -1]])
bgc = np.median(edge, 0)
d = np.abs(im - bgc).max(-1)
grey = (mx - mn < 14) & (d < 16)
lab, n = ndimage.label(grey)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(border))
# 封閉的空隙（椅背、手臂間）：顏色幾乎等於背景才挖掉
for i, sl in enumerate(ndimage.find_objects(lab), 1):
    if i in border or sl is None: continue
    m = lab[sl] == i
    if m.sum() < 25: continue
    px = im[sl][m]
    if np.abs(px.mean(0) - bgc).max() < 5 and px.std(0).max() < 5: bg[sl] |= m
bg = ndimage.binary_closing(bg, iterations=1)
fg = ~bg
fg_clean = ndimage.binary_opening(fg, iterations=1)
alpha = Image.fromarray((fg * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
rgba = Image.fromarray(im.astype(np.uint8)).convert('RGBA'); rgba.putalpha(alpha)
# 依空白欄切成 n 格
cols = fg_clean.sum(0) > 0
segs, start = [], None
for x, c in enumerate(cols):
    if c and start is None: start = x
    if not c and start is not None: segs.append([start, x]); start = None
if start is not None: segs.append([start, len(cols)])
# 把窄碎片併到最近的段
while len(segs) > n_frames:
    w = [b - a for a, b in segs]
    i = int(np.argmin(w))
    if i == 0: j = 1
    elif i == len(segs) - 1: j = i - 1
    else: j = i - 1 if segs[i][0] - segs[i-1][1] < segs[i+1][0] - segs[i][1] else i + 1
    a, b = min(i, j), max(i, j)
    segs[a] = [segs[a][0], segs[b][1]]; del segs[b]
if split_x:
    xs = [0] + split_x + [fg_clean.shape[1]]
    segs = []
    for a, b in zip(xs, xs[1:]):
        c = np.where(fg_clean[:, a:b].any(0))[0]
        segs.append([a + c[0], a + c[-1] + 1])
frames = []
for a, b in segs:
    rows = np.where(fg_clean[:, a:b].any(1))[0]
    frames.append(rgba.crop((a, rows[0], b, rows[-1] + 1)))
W = max(f.width for f in frames); H = max(f.height for f in frames)
w = round(W * height / H)
for k, f in enumerate(frames):
    # 每格貼到同樣大小的畫布、底部置中，播放時才不會跳動
    c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    c.alpha_composite(f, ((W - f.width) // 2, H - f.height))
    c.resize((w * 2, height * 2), Image.LANCZOS).save(os.path.join(out_dir, f'{name}-{k+1}.webp'), quality=82, method=6)
print(f'{name}: 已輸出 public/cameo/{name}-1..3.webp，<img> 用 width="{w}" height="{height}"')
