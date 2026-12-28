# 앱에 쓰는 손그림을 public/art 에 WebP 로 뽑아요.
# 실행: python scripts/art/make.py   (Windows + Edge + Pillow 필요)
import os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from draw import *

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DST = os.path.join(ROOT, 'public', 'art')
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
L2 = '#B08F82'
def soft(b): return f'<g filter="url(#soft)">{b}</g>'
def hand(b): return f'<g filter="url(#hand)">{b}</g>'
def s2(d, f, w=3.4): return shp(d, f, w, L2)
def l2(d, w=3, c=L2): return line(d, w, c)

def window(x, y, night=False, who=True):
    b = s2(f'M{x} {y+60} Q{x} {y} {x+66} {y} Q{x+132} {y} {x+132} {y+60} V{y+146} H{x} Z', '#FFFFFF') + s2(f'M{x+11} {y+60} Q{x+11} {y+11} {x+66} {y+11} Q{x+121} {y+11} {x+121} {y+60} V{y+135} H{x+11} Z', '#8FA5C8' if night else '#CFE4F0')
    b += ''.join(f'<circle cx="{x+a}" cy="{y+c}" r="{r}" fill="#FFFFFF"/>' for a, c, r in [(30,48,3),(98,40,3.4),(52,30,2.4),(108,74,3),(24,86,2.6),(80,24,2.6)])
    b = soft(b)
    if who: b += f'<clipPath id="w{x}{int(night)}"><path d="M{x+13} {y+60} Q{x+13} {y-30} {x+66} {y-30} Q{x+119} {y-30} {x+119} {y+60} V{y+134} H{x+13} Z"/></clipPath><g clip-path="url(#w{x}{int(night)})">{god(x+14, y+32, .88)}</g>'
    return b + soft(s2(f'M{x-8} {y+136} H{x+140} V{y+150} H{x-8} Z', '#F2D8B5'))
GIFT_BODY = shp('M6 34 H86 V88 Q46 94 6 88 Z', '#F7C46C') + shp('M36 34 H56 V90 H36 Z', '#FFFFFF', 3.6)
GIFT_LID = shp('M0 18 H92 V36 H0 Z', '#F9D389') + shp('M36 18 H56 V36 H36 Z', '#FFFFFF', 3.6) + shp('M46 18 Q18 -8 14 8 Q16 18 46 18 Q74 18 78 8 Q74 -8 46 18 Z', '#FFFFFF', 4)
CAPSULE = shp('M10 58 H74 V104 Q42 110 10 104 Z', '#EF9A86') + shp('M6 34 Q6 2 42 2 Q78 2 78 34 Q78 62 42 62 Q6 62 6 34 Z', '#FFFFFF') + ''.join(f'<circle cx="{a}" cy="{b}" r="9.5" fill="{c}" stroke="{OUT}" stroke-width="3.4"/>' for a, b, c in [(26,42,'#9CC3E0'),(46,46,'#FBD36B'),(62,36,'#F4A9AE'),(38,26,'#A9CFB0')]) + shp('M32 74 H52 V94 H32 Z', '#FFFFFF', 3.6) + line('M42 78 V90', 4)
CLOUD = '<path d="M10 60 Q-14 56 -6 36 Q0 20 20 24 Q30 -2 60 6 Q86 0 94 24 Q122 18 126 42 Q128 62 104 62 Z" fill="#FFFFFF"/>'
def cloud(x, y, s): return f'<g transform="translate({x} {y}) scale({s})">{CLOUD}</g>'
GODFULL = f'<g transform="translate(22 62) scale(1.18)">{god(6,0,1)}<g filter="url(#soft)"><path d="M6 146 Q-10 140 -2 124 Q4 112 20 116 Q32 100 58 106 Q84 98 100 114 Q124 112 126 130 Q126 146 106 146 Z" fill="#FFFFFF" stroke="{OUT}" stroke-width="4.4" stroke-linejoin="round"/></g></g>'
star = lambda x, y, s, f='#FBD36B': f'<path transform="translate({x} {y}) scale({s})" d="M0 -20 L6 -7 20 -5 10 5 13 19 0 12 -13 19 -10 5 -20 -5 -6 -7 Z" fill="{f}" stroke="{OUT}" stroke-width="4" stroke-linejoin="round"/>'
# 56 x 56 아이콘
ICON = {
  'food': line('M14 8 V50 M6 8 V20 q0 8 8 8 q8 0 8 -8 V8', 4.4) + line('M41 50 V30 q-9 -4 -9 -13 q0 -10 9 -11 q9 1 9 11 q0 9 -9 13', 4.4),
  'letter': shp('M2 12 H54 V47 H2 Z', '#FFFFFF', 4) + line('M2 13 L28 33 L54 13', 4) + '<path d="M28 45 q-9 -6 -5 -11 q3 -2 5 2 q2 -4 5 -2 q4 5 -5 11 Z" fill="#E8705C"/>',
  'game': shp('M13 14 H43 Q55 16 55 34 Q53 48 43 40 H13 Q3 48 1 34 Q1 16 13 14 Z', '#FFFFFF', 4) + line('M11 27 H21 M16 22 V32', 3.6) + '<circle cx="39" cy="24" r="3.4" fill="#E8705C"/><circle cx="45" cy="31" r="3.4" fill="#5E7FA6"/>',
  'mic': shp('M19 10 Q19 2 28 2 Q37 2 37 10 V24 Q37 32 28 32 Q19 32 19 24 Z', '#F4A9AE', 4) + line('M11 22 Q11 41 28 41 Q45 41 45 22 M28 41 V52 M18 53 H38', 4.2),
  'map': shp('M28 53 Q8 30 10 19 Q12 4 28 4 Q44 4 46 19 Q48 30 28 53 Z', '#F4A9AE', 4) + f'<circle cx="28" cy="20" r="7" fill="#FFFFFF" stroke="{OUT}" stroke-width="3.6"/>',
  'bag': line('M20 14 V6 H36 V14', 4) + shp('M4 14 H52 V50 H4 Z', '#9CC3E0', 4) + line('M16 15 V49 M40 15 V49', 3.6),
  'star': star(28, 28, 1.25),
  'shirt': shp('M18 6 L4 16 L11 28 L16 25 V51 H40 V25 L45 28 L52 16 L38 6 Q28 15 18 6 Z', '#9CC3E0', 4) + '<path d="M28 41 q-8 -5 -4 -10 q3 -2 4 2 q1 -4 4 -2 q4 5 -4 10 Z" fill="#FFFFFF"/>',
  'heart': shp('M28 49 Q3 32 7 16 Q14 4 28 15 Q42 4 49 16 Q53 32 28 49 Z', '#F4A9AE', 4),
  'gift': f'<g transform="translate(5 7) scale(.5)">{GIFT_BODY}{GIFT_LID}</g>',
  'arm': limb('M12 42 L34 42 L36 16', 14, SKIN, OUT, 3.6) + f'<ellipse cx="23" cy="31" rx="11" ry="7.5" fill="{SKIN}" stroke="{OUT}" stroke-width="3.6"/>',
  'leg': limb('M24 9 L24 38 L39 41', 15, SKIN, OUT, 3.6),
  'beat': shp('M28 48 Q4 32 8 17 Q14 6 28 16 Q42 6 48 17 Q52 32 28 48 Z', '#F59CA2', 4) + line('M10 29 H20 L25 21 L31 37 L35 29 H46', 3.2, '#FFFFFF'),
  'flag': line('M16 52 V6', 4.4) + shp('M16 7 L46 17 L16 28 Z', '#FBD36B', 4),
  'scratch': shp('M2 12 H54 V46 H2 Z', '#EF9A86', 4) + shp('M10 20 H46 V38 H10 Z', '#D9D5D0', 3) + line('M15 34 L24 25 L28 33 L39 24', 5, '#FFFFFF'),
  'wheel': f'<circle cx="28" cy="31" r="22" fill="#FBD36B" stroke="{OUT}" stroke-width="4"/><path d="M28 31 V10 A21 21 0 0 1 49 31 Z" fill="#F4A9AE"/><path d="M28 31 V52 A21 21 0 0 1 7 31 Z" fill="#9CC3E0"/><circle cx="28" cy="31" r="5" fill="#FFFFFF" stroke="{OUT}" stroke-width="3"/>' + shp('M20 1 H36 L28 14 Z', '#C64E3C', 3),
  'card': f'<g transform="rotate(-10 20 30)">{shp("M7 11 H32 V48 H7 Z","#9CC3E0",4)}</g><g transform="rotate(8 37 28)">{shp("M24 9 H49 V46 H24 Z","#FFFFFF",4)}<path d="M37 34 q-8 -5 -4 -10 q3 -2 4 2 q1 -4 4 -2 q4 5 -4 10 Z" fill="#E8705C"/></g>',
  'ox': f'<circle cx="17" cy="28" r="11" fill="none" stroke="#6FA383" stroke-width="7"/>' + line('M35 18 L53 38 M53 18 L35 38', 7, '#E07A66'),
}
def ticket(c, w=346, h=112): return hand(shp(f'M14 5 H{w-14} Q{w-5} 5 {w-5} 14 V{h/2-13} a13 13 0 0 0 0 26 V{h-14} Q{w-5} {h-5} {w-14} {h-5} H14 Q5 {h-5} 5 {h-14} V{h/2+13} a13 13 0 0 0 0 -26 V14 Q5 5 14 5 Z', c) + line(f'M{h+4} 16 V{h-16}', 3))

# 이름 → (viewBox x, y, w, h, 그림, 배율)
A = {}
V = (-14, -10, 228, 250)
POSE = {'wave': ('wave', 'happy', 1), 'sleep': ('sit', 'sleep', 1), 'cheer': ('cheer', 'joy', 1), 'tired': ('sit', 'tired', 3)}
BUILD = {'n': {}, 'arm': dict(arm=10), 'leg': dict(leg=11), 'run': dict(cheek=4)}
for st in range(1, 6):
    for bn, bv in BUILD.items():
        if st == 1 and bn != 'n': continue
        for pn, (po, fa, ch) in POSE.items():
            A[f'pig-{st}-{bn}-{pn}'] = (*V, pig(st, po, face=fa, **{'cheek': ch, **bv}), 3)
    A[f'walk-{st}'] = (*V, pig(st, 'run', face='joy'), .9)
for i, (p, f) in enumerate([('sit','happy'),('wave','happy'),('run','joy'),('lift','happy'),('flex','joy')]):
    A[f'album-{i+1}'] = (*V, pig(i+1, p, face=f), 1.4)
    A[f'grown-{i+1}'] = (*V, pig(i+1, 'flex' if i > 1 else 'cheer', face='joy'), 3)
A['window-day'] = (-12, -32, 156, 188, window(0, 0), 3); A['window-night'] = (-12, -32, 156, 188, window(0, 0, True, False), 3)
A['god'] = (-6, -10, 134, 136, god(0, 0), 3); A['god-cloud'] = (-14, -10, 228, 250, GODFULL, 2.6)
A['gift'] = (-10, -14, 112, 112, hand(GIFT_BODY + GIFT_LID), 5)
A['gift-open'] = (-10, -14, 112, 112, hand(GIFT_BODY + shp('M6 34 H86 V41 H6 Z', '#C98F45', 3.6)), 5); A['gift-lid'] = (-10, -14, 112, 112, hand(GIFT_LID), 5)
A['capsule'] = (-6, -8, 96, 122, hand(CAPSULE), 3)
A['shelf'] = (-6, -62, 124, 78, soft(s2('M0 0 H112 V10 H0 Z', '#F2D8B5') + s2('M10 -26 H34 L30 0 H14 Z', '#EF9A86') + l2('M22 -27 q-14 -16 -20 -14 M22 -27 q2 -22 6 -28 M22 -27 q12 -14 18 -12', 5.5, '#8FBF97') + s2('M54 -48 H102 V0 H54 Z', '#FFFFFF')), 3)
A['rug'] = (0, 0, 316, 100, soft('<ellipse cx="158" cy="50" rx="150" ry="42" fill="#FFFDF8" stroke="#E9B9A9" stroke-width="4"/><ellipse cx="158" cy="50" rx="126" ry="31" fill="none" stroke="#F0CFC3" stroke-width="3" stroke-dasharray="10 9"/>'), 2.6)
A['awning'] = (0, 98, 390, 92, soft(''.join(s2(f'M{i*56-14} 118 H{i*56+42} V160 Q{i*56+14} 190 {i*56-14} 160 Z', '#EF9A86' if i % 2 == 0 else '#FFFFFF') for i in range(8)) + s2('M-10 104 H400 V124 H-10 Z', '#F2D8B5')), 2.6)
A['counter'] = (0, 376, 390, 400, soft(s2('M-10 412 H400 V800 H-10 Z', '#E8C49A') + ''.join(l2(f'M{x} 414 V800', 3, '#D3A978') for x in (70, 150, 230, 310)) + s2('M-10 384 H400 V412 H-10 Z', '#F2D8B5')), 2)
A['clouds'] = (0, 0, 390, 326, soft(cloud(20, 150, .6) + cloud(276, 120, .7)) + god(128, 74, 1.12) + soft(cloud(92, 176, 1.7) + cloud(-30, 236, 1.5) + cloud(250, 240, 1.5) + '<rect x="-10" y="268" width="410" height="90" fill="#FFFFFF"/>'), 2.6)
for n, c in {'common': '#F2F5EA', 'rare': '#FBE1DC', 'legend': '#FBE3A6'}.items(): A[f'ticket-{n}'] = (0, 0, 346, 112, ticket(c), 2.6)
for n, d in ICON.items(): A[f'i-{n}'] = (-4, -4, 64, 64, hand('<rect x="-8" y="-8" width="72" height="72" fill="none"/>' + d), 4)

def shoot(args):
    name, (x, y, w, h, art, k) = args
    d = tempfile.mkdtemp()
    f = os.path.join(d, 'a.html'); o = os.path.join(d, 'a.png')
    open(f, 'w', encoding='utf-8').write(f'<body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {w} {h}" width="{w}" height="{h}" style="display:block">{DEFS}{art}</svg>')
    subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000', f'--force-device-scale-factor={k}', f'--user-data-dir={d}/u', f'--window-size={max(w,200)},{h+200}', f'--screenshot={o}', 'file:///' + f.replace('\\', '/')], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60)
    im = Image.open(o).convert('RGBA').crop((0, 0, round(w*k), round(h*k)))
    im.save(os.path.join(DST, name + '.webp'), quality=78, method=5)
    return name

if __name__ == '__main__':
    os.makedirs(DST, exist_ok=True)
    pick = sys.argv[1:]
    todo = [(n, a) for n, a in A.items() if not pick or any(n.startswith(p) for p in pick)]
    with ThreadPoolExecutor(6) as ex:
        for n in ex.map(shoot, todo): pass
    fs = [os.path.getsize(os.path.join(DST, f)) for f in os.listdir(DST)]
    print(len(todo), 'drawn /', len(fs), 'files', round(sum(fs)/1e6, 2), 'MB, biggest', max(fs)//1024, 'KB')
