# Montaje sencillo (a propósito): voz Piper + diapositivas fijas con cortes secos + subtítulos básicos.
# Uso: python3 make_video.py <cuadro.jpg> <voz.onnx>
import os, subprocess, sys, wave
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from script_data import SCENES

W, H, GAP = 1920, 1080, 0.35
LENGTH_SCALE = float(os.environ.get("LENGTH_SCALE", "1.0"))
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
F_TIT = ImageFont.truetype(FONT, 90)
F_SUB = ImageFont.truetype(FONT, 44)
paint_path, voice = sys.argv[1], sys.argv[2]
B = os.path.join(HERE, "build"); os.makedirs(B, exist_ok=True)
painting = Image.open(paint_path).convert("RGB")

def tts(text, out):
    subprocess.run(["piper", "-m", voice, "-f", out, "--length-scale", str(LENGTH_SCALE)],
                   input=text.encode(), check=True, capture_output=True)
    with wave.open(out) as w:
        return w.getnframes() / w.getframerate()

def slide(shot):
    if isinstance(shot, str):  # fondo liso azul oscuro y texto blanco centrado, sin más
        im = Image.new("RGB", (W, H), (20, 30, 70)); d = ImageDraw.Draw(im)
        d.multiline_text((W / 2, H / 2 - 40), shot.split(":", 1)[1], font=F_TIT, fill="white",
                         anchor="mm", align="center", spacing=20)
        return im
    x0, y0, x1, y1 = shot; pw, ph = painting.size
    crop = painting.crop((int(x0 * pw), int(y0 * ph), int(x1 * pw), int(y1 * ph)))
    k = min(W / crop.width, (H - 140) / crop.height)       # cabe entero, con bandas negras
    crop = crop.resize((int(crop.width * k), int(crop.height * k)), Image.LANCZOS)
    im = Image.new("RGB", (W, H), "black"); im.paste(crop, ((W - crop.width) // 2, (H - 140 - crop.height) // 2))
    return im

def chunks(text, n=7):
    w = text.split(); return [" ".join(w[i:i + n]) for i in range(0, len(w), n)]

def ts(x):
    ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"

t, srt, wavs, clips = 0.0, [], [], []
for i, (text, shot) in enumerate(SCENES):
    wav = f"{B}/v{i:02}.wav"; dur = tts(text, wav) + GAP
    wavs.append((wav, dur))
    parts = chunks(text); tot = sum(len(p) for p in parts); tt = t
    for p in parts:
        d = (dur - GAP) * len(p) / tot; srt.append((tt, tt + d, p)); tt += d
    png = f"{B}/s{i:02}.png"; slide(shot).save(png)
    clip = f"{B}/c{i:02}.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-i", png, "-t", f"{dur:.3f}", "-r", "25",
                    "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", clip], check=True)
    clips.append(clip); t += dur

with open(os.path.join(HERE, "subtitulos.srt"), "w", encoding="utf-8") as f:
    for k, (a, b, c) in enumerate(srt, 1):
        f.write(f"{k}\n{ts(a)} --> {ts(b)}\n{c}\n\n")
# Audio: cada frase + un silencio para cuadrar con su diapositiva
with open(f"{B}/alist.txt", "w") as f:
    for i, (wav, dur) in enumerate(wavs):
        sil = f"{B}/sil{i:02}.wav"
        with wave.open(wav) as w: sr = w.getframerate()
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "lavfi", "-i", f"anullsrc=r={sr}:cl=mono",
                        "-t", str(GAP), sil], check=True)
        f.write(f"file '{wav}'\nfile '{sil}'\n")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", f"{B}/alist.txt", f"{B}/voz.wav"], check=True)
with open(f"{B}/vlist.txt", "w") as f:
    f.writelines(f"file '{c}'\n" for c in clips)
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", f"{B}/vlist.txt", "-c", "copy",
                f"{B}/video.mp4"], check=True)
style = "FontName=DejaVu Sans,FontSize=20,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2,MarginV=18"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", f"{B}/video.mp4", "-i", f"{B}/voz.wav",
                "-vf", f"subtitles=subtitulos.srt:force_style='{style}'", "-map", "0:v", "-map", "1:a",
                "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", "final_16x9.mp4"],
               check=True, cwd=HERE)
print(f"Duración: {t:.1f} s -> final_16x9.mp4")
