"""에셋 빌드: 프레임 PNG, 시트 PNG, anim.json, 전체 manifest, 검증.
사용: python3 tools/sprites/build.py            (1단계 이동 애니메이션)"""
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from rig import render
from anim_move import ANIMS
from palette import ALL
from preview import sheet

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'characters', 'player'))
GROUNDED = {'idle', 'walk', 'land'}   # 접지 프레임은 바닥선(행 62)에 정확히 닿아야 한다


def validate(name, frames):
    errs = []
    pal = {tuple(c) for c in ALL}
    for i, f in enumerate(frames):
        if f.shape != (64, 64, 4): errs.append(f'{name}[{i}] 크기 {f.shape}')
        a = f[..., 3]
        if not set(np.unique(a)) <= {0, 255}: errs.append(f'{name}[{i}] 반투명 픽셀')
        bad = {tuple(p) for p in f[a == 255][:, :3]} - pal
        if bad: errs.append(f'{name}[{i}] 팔레트 밖 색 {bad}')
        ys, xs = np.where(a > 0)
        if ys.min() < 1 or xs.min() < 1 or ys.max() > 62 or xs.max() > 62: errs.append(f'{name}[{i}] 가장자리에 닿음(잘림 위험) bbox={xs.min(),ys.min(),xs.max(),ys.max()}')
        if name in GROUNDED and ys.max() != 62: errs.append(f'{name}[{i}] 접지선 불일치 bottom={ys.max()}')
    return errs


def main():
    manifest, errs = {}, []
    for name, fn in ANIMS.items():
        poses, fps, loop = fn()
        frames = [render(p) for p in poses]
        errs += validate(name, frames)
        d = os.path.join(ROOT, name); os.makedirs(d, exist_ok=True)
        for i, f in enumerate(frames):
            Image.fromarray(f, 'RGBA').save(os.path.join(d, f'{name}_{i:02d}.png'))
        strip = np.concatenate(frames, axis=1)              # 가로 1줄, 프레임 64px 간격 0 (규칙적 격자)
        Image.fromarray(strip, 'RGBA').save(os.path.join(d, f'{name}_sheet.png'))
        meta = {'name': f'player_{name}', 'frameSize': [64, 64], 'frames': len(frames), 'sheet': f'{name}_sheet.png',
                'layout': {'columns': len(frames), 'rows': 1, 'spacing': 0},
                'order': list(range(len(frames))), 'fps': fps, 'loop': loop, 'pivot': [32, 62], 'facing': 'right'}
        json.dump(meta, open(os.path.join(d, 'anim.json'), 'w'), indent=2, ensure_ascii=False)
        manifest[meta['name']] = {k: meta[k] for k in ('frames', 'fps', 'loop', 'order')} | {'dir': name, 'sheet': f'{name}/{name}_sheet.png'}
    json.dump({'frameSize': [64, 64], 'pivot': [32, 62], 'facing': 'right', 'animations': manifest},
              open(os.path.join(ROOT, 'animations.json'), 'w'), indent=2, ensure_ascii=False)
    # 미리보기(검토용, 게임에는 불필요)
    allf = [render(p) for fn in ANIMS.values() for p in fn()[0]]
    pv = os.path.join(ROOT, '_preview'); os.makedirs(pv, exist_ok=True)
    sheet([render(p) for p in ANIMS['walk']()[0]] + [render(p) for p in ANIMS['run']()[0]], 5, cols=9).save(os.path.join(pv, 'phase1_walk_run.png'))
    sheet(allf, 4, cols=10).save(os.path.join(pv, 'phase1_all.png'))
    print('프레임', len(allf), '| 오류', len(errs))
    for e in errs: print('  X', e)
    sys.exit(1 if errs else 0)


main()
