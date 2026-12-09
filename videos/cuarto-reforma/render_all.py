import sys, os, time, numpy as np
from PIL import Image
from rt import render
from escenas import SCENES, CAMS
W, H = 1080, 1920
t = time.time()
jobs = [(s, c) for s in ["actual", "op1", "op2", "op3"] for c in ["puerta", "ventana", "techo"]]
for sc, cam in jobs:
    out = f"renders/{sc}_{cam}.png"
    if os.path.exists(out): continue
    p, l, f = CAMS[cam]
    _, img = render(SCENES[sc](), W, H, p, l, f, ns=10, spp=2, exposure=0.95)
    Image.fromarray(img).save(out); print(out, round(time.time() - t), flush=True)
# recorrido de cámara por la opción 1 (54 fotogramas a media resolución)
os.makedirs("renders/dolly", exist_ok=True)
N = 54
for i in range(N):
    out = f"renders/dolly/{i:03d}.png"
    if os.path.exists(out): continue
    a = i / (N - 1); a = a * a * (3 - 2 * a)
    pos = np.array([0.72, 0.15, 1.62]) * (1 - a) + np.array([0.80, 1.55, 1.45]) * a
    look = np.array([1.20, 3.70, 0.80]) * (1 - a) + np.array([2.25, 0.35, 1.0]) * a
    _, img = render(SCENES["op1"](), 540, 960, tuple(pos), tuple(look), 80, ns=5, spp=1, exposure=0.95)
    Image.fromarray(img).save(out)
print("fin", round(time.time() - t), flush=True)
