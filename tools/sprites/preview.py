"""프레임 배열을 확대 미리보기(Nearest)로 저장하는 도구."""
import numpy as np
from PIL import Image


def sheet(frames, scale=6, bg=(52, 48, 72), cols=None):
    cols = cols or len(frames)
    rows = (len(frames) + cols - 1) // cols
    W = Image.new('RGBA', (cols * 64 * scale, rows * 64 * scale), bg + (255,))
    for i, f in enumerate(frames):
        im = Image.fromarray(f, 'RGBA').resize((64 * scale, 64 * scale), Image.NEAREST)
        W.alpha_composite(im, ((i % cols) * 64 * scale, (i // cols) * 64 * scale))
    return W
