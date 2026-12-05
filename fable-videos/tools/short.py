#!/usr/bin/env python3
"""Make a vertical YouTube Short (1080x1920) teaser from a fable's best moments.

  python3 tools/short.py lion-and-mouse            # renders the moments (no captions), then composes
  python3 tools/short.py lion-and-mouse --compose  # compose only, reusing build/<fable>/short/*.mp4

Reads fables/<fable>/short.json:
  {"title": ["line 1", "line 2"],
   "segments": [{"from": s, "to": s, "x": [[t, centreX], ...]}, ...]}
Each moment is re-rendered without the film's wide captions, cropped to a 900x1080 window whose centre
pans through the given (time, x) keys, and laid on storybook paper under the title, with the spoken words as
captions. Sound comes from the finished film (output/<name>.mp4), so music and voices match exactly.
Ends with a short card: "Watch the full story on The Goodnight Fables".
"""
import argparse, json, os, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ap = argparse.ArgumentParser()
ap.add_argument('fable')
ap.add_argument('--film', default=None, help='finished film to take the sound from')
ap.add_argument('--out', default=None)
ap.add_argument('--compose', action='store_true')
a = ap.parse_args()

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
spec = json.load(open(f'fables/{a.fable}/short.json'))
tl = json.load(open(f'build/{a.fable}/timeline.json'))
B = f'build/{a.fable}/short'; os.makedirs(B, exist_ok=True)
FONT_I = 'engine/fonts/ttf/fell-italic.ttf'
W, H, CW, CH = 1080, 1920, 900, 1080          # canvas, crop window in the 1920x1080 film
PW, PH, PY = 1080, 1296, 330                  # picture size and top on the canvas
FPS, END = 30, 3.5
film = a.film or next(f for f in [f'output/the-{a.fable.replace("-and-", "-and-the-")}.mp4', f'output/{a.fable}.mp4'] if os.path.exists(f))
out = a.out or os.path.join('output', 'shorts', os.path.basename(film).replace('.mp4', '-short.mp4'))
os.makedirs(os.path.dirname(out), exist_ok=True)
run = lambda *c: subprocess.run(c, check=True)

# 1) the moments, rendered clean
segs = spec['segments']
for i, s in enumerate(segs):
    f = f'{B}/m{i}.mp4'
    if a.compose and os.path.exists(f): continue
    run('node', 'tools/render.js', a.fable, '--video', '--nocaptions', '--fps', str(FPS), '--blur', '5', '--workers', '4',
        '--from', str(s['from']), '--to', str(s['to']), '--out', f)

# 2) the paper page: title on top
def paper(size):
    im = Image.new('RGB', size, (242, 231, 211))
    n = Image.effect_noise(size, 18).convert('L').filter(ImageFilter.GaussianBlur(1.2))
    return Image.composite(Image.new('RGB', size, (226, 211, 186)), im, n.point(lambda v: max(0, v - 120)))
def title(im, lines, y0, size=118):
    d = ImageDraw.Draw(im); F = ImageFont.truetype(FONT_I, size)
    for k, ln in enumerate(lines):
        d.text((W // 2, y0 + k * int(size * 1.0)), ln, font=F, fill=(74, 46, 34), anchor='mm')
page = paper((W, H)); title(page, spec['title'], 140)
page.save(f'{B}/page.png')

# 3) captions as ASS, timed to the short's own clock
def ass_t(x):
    h, x = divmod(x, 3600); m, x = divmod(x, 60)
    return f'{int(h)}:{int(m):02d}:{x:05.2f}'
ev, clock = [], 0.0
for s in segs:
    for ln in tl['lines']:
        a0, a1 = max(ln['start'], s['from']), min(ln['end'] + 0.3, s['to'])
        if a1 - a0 > 0.4:
            txt = ln['text'].replace('\n', ' ')
            ev.append(f'Dialogue: 0,{ass_t(clock + a0 - s["from"])},{ass_t(clock + a1 - s["from"])},Cap,,0,0,0,,{txt}')
    clock += s['to'] - s['from']
total = clock + END
ass = f'''[Script Info]
ScriptType: v4.00+
PlayResX: {W}
PlayResY: {H}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,IM FELL English,58,&H00E8F4FF,&H00E8F4FF,&H00182030,&H90101828,0,0,0,0,100,100,0,0,1,3.2,2,2,90,90,{H - (PY + PH) + 90},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
''' + '\n'.join(ev) + '\n'
open(f'{B}/caps.ass', 'w').write(ass)

# 4) end card: the last picture, softened, with the invitation
last = f'{B}/m{len(segs)-1}.mp4'
run('ffmpeg', '-v', 'error', '-y', '-sseof', '-0.1', '-i', last, '-frames:v', '1', f'{B}/last.png')
fr = Image.open(f'{B}/last.png').convert('RGB')
xc = segs[-1]['x'][-1][1]; x0 = int(min(1920 - CW, max(0, xc - CW / 2)))
pic = fr.crop((x0, 0, x0 + CW, CH)).resize((PW, PH), Image.LANCZOS).filter(ImageFilter.GaussianBlur(3))
card = page.copy(); card.paste(pic, (0, PY))
veil = Image.new('RGBA', (PW, PH), (20, 24, 44, 120)); card.paste(veil, (0, PY), veil)
d = ImageDraw.Draw(card)
for k, (txt, sz) in enumerate([('Watch the full story', 84), ('on', 60), ('The Goodnight Fables', 96)]):
    d.text((W // 2, PY + 470 + [0, 105, 210][k]), txt, font=ImageFont.truetype(FONT_I, sz), fill=(255, 238, 205), anchor='mm',
           stroke_width=2, stroke_fill=(40, 30, 40))
card.save(f'{B}/end.png')

# 5) put it together
inp, fc, vl, al = [], [], [], []
for i, s in enumerate(segs):
    inp += ['-i', f'{B}/m{i}.mp4']
    keys = s['x']
    if len(keys) == 1:
        xe = str(min(1920 - CW, max(0, keys[0][1] - CW / 2)))
    else:  # piecewise-linear pan, eased
        xe = str(keys[-1][1] - CW / 2)
        for (t0, x0_), (t1, x1_) in reversed(list(zip(keys, keys[1:]))):
            u0, u1 = t0 - s['from'], t1 - s['from']
            k = f'((t-{u0})/{u1 - u0})'; e = f'({k}*{k}*(3-2*{k}))'
            xe = f'if(lt(t,{u1}),{x0_ - CW / 2}+({x1_ - x0_})*{e},{xe})'
        xe = f'if(lt(t,{keys[0][0] - s["from"]}),{keys[0][1] - CW / 2},{xe})'
        xe = f'max(0,min({1920 - CW},{xe}))'
    fc.append(f"[{i}:v]crop={CW}:{CH}:'{xe}':0,scale={PW}:{PH}:flags=lanczos,setsar=1[p{i}]")
n = len(segs)
inp += ['-loop', '1', '-i', f'{B}/page.png', '-loop', '1', '-t', str(END), '-i', f'{B}/end.png', '-i', film]
pg, en, fm = n, n + 1, n + 2
fc.append(f"[{pg}:v]split={n}" + ''.join(f'[pg{i}]' for i in range(n)))
fc.append(f"[{fm}:a]asplit={n + 1}" + ''.join(f'[fa{i}]' for i in range(n + 1)))
for i, s in enumerate(segs):
    d_ = s['to'] - s['from']
    fc.append(f"[pg{i}]trim=duration={d_},setpts=PTS-STARTPTS,fps={FPS}[bg{i}];[bg{i}][p{i}]overlay=0:{PY}:shortest=1,setsar=1[v{i}]")
    fc.append(f"[fa{i}]atrim={s['from']}:{s['to']},asetpts=PTS-STARTPTS,afade=t=in:d=0.25,afade=t=out:st={d_ - 0.35}:d=0.35[a{i}]")
    vl.append(f'[v{i}]'); al.append(f'[a{i}]')
fc.append(f"[{en}:v]fps={FPS},format=yuv420p,setsar=1,fade=t=in:d=0.5[ve]")
fc.append(f"[fa{n}]atrim=start={tl['duration'] - 20}:duration={END},asetpts=PTS-STARTPTS,afade=t=in:d=0.4,afade=t=out:st={END - 1.2}:d=1.2[ae]")
fc.append(''.join(f'{v}{x}' for v, x in zip(vl + ['[ve]'], al + ['[ae]'])) + f"concat=n={n + 1}:v=1:a=1[vc][ac]")
fc.append(f"[vc]subtitles={B}/caps.ass:fontsdir=engine/fonts/ttf,format=yuv420p[vo]")
run('ffmpeg', '-v', 'error', '-y', *inp, '-filter_complex', ';'.join(fc), '-map', '[vo]', '-map', '[ac]',
    '-c:v', 'libx264', '-crf', '18', '-preset', 'medium', '-r', str(FPS), '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out)
print(out, f'{total:.1f}s')
