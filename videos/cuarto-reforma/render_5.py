import os, time
from PIL import Image
from rt import render
from escenas import SCENES, CAMS
t = time.time()
for sc in ["pared", "vestidor", "alta"]:
    for cam in ["puerta", "ventana", "techo"]:
        out = f"renders/{sc}_{cam}.png"
        if os.path.exists(out): continue
        p, l, f = CAMS[cam]
        _, img = render(SCENES[sc](), 1080, 1920, p, l, f, ns=10, spp=2, exposure=0.95)
        Image.fromarray(img).save(out); print(out, round(time.time() - t), flush=True)
print("fin5", flush=True)
