import sys, time
from PIL import Image
from rt import render
from escenas import SCENES, CAMS
w, h = int(sys.argv[3]), int(sys.argv[4])
t=time.time()
for sc in sys.argv[1].split(','):
    for cam in sys.argv[2].split(','):
        p, l, f = CAMS[cam]
        _, img = render(SCENES[sc](), w, h, p, l, f, ns=int(sys.argv[5]) if len(sys.argv)>5 else 4, spp=1)
        Image.fromarray(img).save(f"prev/{sc}_{cam}.png"); print(sc, cam, round(time.time()-t,1), flush=True)
