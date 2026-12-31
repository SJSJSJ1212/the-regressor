#!/usr/bin/env python3
"""사용자가 준 스프라이트 시트(src/)를 잘라 게임에 쓰기 쉽게 정리한다.
실행: python3 -I art/hero/provided/build.py
- 칸 나누기: 그림이 있는 가로/세로 구간으로 자동 분리 (시트마다 칸 크기가 다르다)
- 배경: 가장자리에서 이어진 검은 배경만 투명하게 (옷과 머리의 검정은 남긴다)
- 정렬: 머리 중심이 칸의 가로 중앙, 발바닥이 칸의 바닥에 오게 맞춘다 (칼날이 길어도 몸이 흔들리지 않는다)
- 출력: walk.png, idle.png (가로 한 줄 시트), hero-frames.js (file://에서도 읽히도록 JS로 만든 정보)
"""
import json, os
import numpy as np
from PIL import Image
from collections import deque

HERE = os.path.dirname(os.path.abspath(__file__))

def runs(idx):
    out = []; s = p = idx[0]
    for i in idx[1:]:
        if i != p + 1: out.append((s, p)); s = i
        p = i
    out.append((s, p)); return out

def clear_background(rgb, tol=24):
    """가장자리에서 이어진 배경색만 지운 RGBA를 돌려준다"""
    h, w, _ = rgb.shape; bg = rgb[0, 0].astype(int)
    near = (np.abs(rgb.astype(int) - bg).sum(2) <= tol)
    seen = np.zeros((h, w), bool); q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if near[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if near[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and near[ny, nx] and not seen[ny, nx]: seen[ny, nx] = True; q.append((ny, nx))
    rgba = np.dstack([rgb, np.full((h, w), 255, np.uint8)]); rgba[seen, 3] = 0
    return rgba

def frames_of(path):
    rgb = np.array(Image.open(path).convert('RGB')); rgba = clear_background(rgb)
    alpha = rgba[:, :, 3] > 0
    out = []
    for r0, r1 in runs(np.where(alpha.any(1))[0]):
        row = alpha[r0:r1 + 1]
        for c0, c1 in runs(np.where(row.any(0))[0]):
            part = rgba[r0:r1 + 1, c0:c1 + 1].copy()
            ys, xs = np.where(part[:, :, 3] > 0)
            part = part[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
            out.append(part)
    return out

def head_center(f):
    """머리(위쪽 22%)의 가로 중심. 칼날이 길어도 흔들리지 않는 기준점"""
    a = f[:, :, 3] > 0; top = a[:max(3, int(a.shape[0] * 0.22))]
    xs = np.where(top.any(0))[0]; return (xs.min() + xs.max()) / 2

def pack(frames, name, fps):
    anchors = [head_center(f) for f in frames]
    left = max(a for a in anchors); right = max(f.shape[1] - a for f, a in zip(frames, anchors))
    cw = int(np.ceil(left + right)) + 2; ch = max(f.shape[0] for f in frames) + 1
    ax = int(np.ceil(left)) + 1                      # 칸 안에서 머리 중심의 x
    sheet = Image.new('RGBA', (cw * len(frames), ch), (0, 0, 0, 0))
    for i, (f, a) in enumerate(zip(frames, anchors)):
        sheet.alpha_composite(Image.fromarray(f, 'RGBA'), (i * cw + ax - int(round(a)), ch - f.shape[0]))
    sheet.save(os.path.join(HERE, name + '.png'))
    body = int(np.median([f.shape[0] for f in frames]))  # 머리 꼭대기에서 발바닥까지(대략)
    return {'image': name + '.png', 'frames': len(frames), 'cellW': cw, 'cellH': ch, 'anchorX': ax, 'bodyH': body, 'fps': fps}

def pack_grid(path, name, cols, rows, cw, ch, fps, idle_body):
    im = np.array(Image.open(path).convert('RGBA'))
    cells = [im[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw] for r in range(rows) for c in range(cols)]
    solid = [c[:, :, 3] >= 250 for c in cells]
    tops = [np.where(m.any(1))[0].min() for m in solid]; bottoms = [np.where(m.any(1))[0].max() for m in solid]
    cell_h = int(max(bottoms)) + 1                      # 발바닥 아래의 빈 줄은 잘라낸다
    heads = [head_center(np.dstack([c[:, :, :3], np.where(m, 255, 0).astype(np.uint8)])[tops[i]:]) for i, (c, m) in enumerate(zip(cells, solid))]
    sheet = Image.new('RGBA', (cw * len(cells), cell_h), (0, 0, 0, 0))
    for i, c in enumerate(cells): sheet.paste(Image.fromarray(c[:cell_h], 'RGBA'), (i * cw, 0))
    sheet.save(os.path.join(HERE, name + '.png'))
    body = int(np.median([b - t + 1 for t, b in zip(tops, bottoms)]))
    return {'image': name + '.png', 'frames': len(cells), 'cellW': cw, 'cellH': cell_h, 'anchorX': int(round(float(np.median(heads)))),
            'bodyH': body, 'fps': fps, 'matchScale': round(idle_body / body, 3)}

def main():
    src = os.path.join(HERE, 'src')
    walk = frames_of(os.path.join(src, 'walk_sheet.png')); idle = frames_of(os.path.join(src, 'idle_sheet.png'))
    assert len(walk) == 10 and len(idle) == 6, (len(walk), len(idle))
    data = {'walk': pack(walk, 'walk', 12), 'idle': pack(idle, 'idle', 6), 'facing': 'right'}
    # 두 시트는 그린 크기가 달라서 걷기를 idle과 같은 키로 맞출 배율을 따로 알려 준다
    data['walk']['matchScale'] = round(data['idle']['bodyH'] / data['walk']['bodyH'], 3)
    data['idle']['matchScale'] = 1
    # 숨쉬기: 4x4 칸이 일정한 시트(72x122). 그림은 건드리지 않고 가로 한 줄로만 옮긴다.
    # 위치는 캐릭터(알파 255)로만 잰다. 배경과 워터마크는 알파가 낮다 (체험용 시트라 워터마크가 그대로 있다)
    breath_src = os.path.join(src, 'breath_sheet.png')
    if os.path.exists(breath_src):
        data['breath'] = pack_grid(breath_src, 'breath', cols=4, rows=4, cw=72, ch=122, fps=10, idle_body=data['idle']['bodyH'])
    open(os.path.join(HERE, 'hero-frames.js'), 'w', encoding='utf8').write('// build.py가 만든 파일. 직접 고치지 마세요\nconst HERO_FRAMES = ' + json.dumps(data, indent=2) + ';\n')
    print(json.dumps(data))

if __name__ == '__main__': main()
