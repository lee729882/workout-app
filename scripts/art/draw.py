# 손그림 느낌 돼지. 바닥 y=228, 가운데 x=100
import itertools
OUT='#6E4C46'; SKIN='#FCD9D8'; SK2='#F7B9BC'; SNT='#F6A6AC'; HOOF='#C98A86'
_id=itertools.count(1)
DEFS='''<defs>
<filter id="hand" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4.2" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.55 0.8" numOctaves="2" seed="9" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.5 .74" result="w"/><feComposite in="w" in2="d" operator="in" result="wi"/><feMerge><feMergeNode in="d"/><feMergeNode in="wi"/></feMerge></filter>
<filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="0.35 0.7" numOctaves="2" seed="3" result="g"/><feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.5 .8" result="w"/><feComposite in="w" in2="d" operator="in" result="wi"/><feMerge><feMergeNode in="d"/><feMergeNode in="wi"/></feMerge></filter>
</defs>'''
def limb(d,w,fill,o=OUT,sw=4.6): return f'<path d="{d}" fill="none" stroke="{o}" stroke-width="{w+sw*2}" stroke-linecap="round" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="{fill}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
def shp(d,fill,sw=4.6,o=OUT): return f'<path d="{d}" fill="{fill}" stroke="{o}" stroke-width="{sw}" stroke-linejoin="round" stroke-linecap="round"/>'
def line(d,sw=3.6,o=OUT): return f'<path d="{d}" fill="none" stroke="{o}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'
def hatch(x,y,c='#F19AA0',n=3,s=1): return ''.join(line(f'M{x+i*6*s-6*s} {y+4*s} l{3.4*s} {-8*s}',2.4*s,c) for i in range(n))

# 단계별 몸 크기
ST={1:dict(hw=50,hh=41,bw=30,bh=36,ll=8,lt=15,at=13),
    2:dict(hw=56,hh=46,bw=32,bh=48,ll=14,lt=16,at=13),
    3:dict(hw=55,hh=45,bw=35,bh=62,ll=24,lt=17,at=14),
    4:dict(hw=54,hh=44,bw=41,bh=70,ll=28,lt=20,at=19),
    5:dict(hw=54,hh=44,bw=43,bh=72,ll=30,lt=21,at=20)}
def pig(stage=2,pose='wave',x=0,y=0,s=1,face='happy',arm=0,leg=0,cheek=1,acc=True,flip=False):
    p=dict(ST[stage]); cx=100; g=228; k=next(_id)
    at=p['at']+arm; lt=p['lt']+leg; hw,hh,bw,bh,ll=p['hw'],p['hh'],p['bw'],p['bh'],p['ll']
    lie=pose=='sit'
    if lie: ll=4
    bb=g-ll-2; bt=bb-bh; hy=bt-hh+15; sy=bt+18; o=[]
    o.append(f'<ellipse cx="{cx}" cy="{g+5}" rx="{bw+22}" ry="7" fill="#7A5A4A" opacity=".13"/>')
    # 꼬리
    o.append(line(f'M{cx+bw-3} {bb-14} q16 2 13 -9 q-4 -8 -10 -1 q-3 9 14 7',4,OUT)); o.append(line(f'M{cx+bw-3} {bb-14} q16 2 13 -9 q-4 -8 -10 -1 q-3 9 14 7',1.6,SK2))
    # 망토
    if acc and stage==5: o.append(shp(f'M{cx-26} {bt+8} Q{cx-72} {bt+60} {cx-64} {g-10} Q{cx-20} {g+2} {cx} {g-8} Q{cx+20} {g+2} {cx+64} {g-10} Q{cx+72} {bt+60} {cx+26} {bt+8} Z','#F2B24C'))
    # 다리
    lx=bw*.52
    if lie:
        for sg in(-1,1): o.append(limb(f'M{cx+sg*lx} {bb-8} q{sg*16} 4 {sg*22} 10',lt,SKIN)); o.append(f'<ellipse cx="{cx+sg*(lx+24)}" cy="{bb+3}" rx="{lt*.42}" ry="{lt*.5}" fill="{HOOF}"/>')
    elif pose=='run':
        o.append(limb(f'M{cx-lx*.6} {bb-6} q-10 10 -22 {ll-2}',lt,SKIN)); o.append(limb(f'M{cx+lx*.6} {bb-6} q16 6 12 {ll+4}',lt,SKIN))
    else:
        for sg in(-1,1):
            o.append(limb(f'M{cx+sg*lx} {bb-8} L{cx+sg*(lx+1)} {g-lt*.5}',lt,SKIN))
            if leg>4: o.append(line(f'M{cx+sg*(lx+lt*.28)} {bb+4} q{sg*3} 5 0 10',2.6,'#D98F92'))
            o.append(line(f'M{cx+sg*(lx+1)-lt*.3} {g-1} h{lt*.6}',4.4,HOOF))
    # 몸
    body=f'M{cx-bw*.72} {bt+4} Q{cx-bw*1.12} {bt+bh*.62} {cx-bw*.86} {bb-4} Q{cx} {bb+10} {cx+bw*.86} {bb-4} Q{cx+bw*1.12} {bt+bh*.62} {cx+bw*.72} {bt+4} Q{cx} {bt-10} {cx-bw*.72} {bt+4} Z'
    o.append(f'<clipPath id="c{k}"><path d="{body}"/></clipPath>'); o.append(shp(body,SKIN))
    if acc:
        inn=[]
        if stage==1: inn.append(f'<rect x="{cx-60}" y="{bb-19}" width="120" height="40" fill="#FFFFFF"/>'+line(f'M{cx-60} {bb-19} H{cx+60}',4))
        if stage==2: inn.append(f'<rect x="{cx-60}" y="{bb-22}" width="120" height="40" fill="#9CC3E0"/>'+line(f'M{cx-60} {bb-22} H{cx+60}',4))
        if stage==3: inn.append(f'<rect x="{cx-70}" y="{bt-20}" width="140" height="{bh-4}" fill="#F7E3A6"/><rect x="{cx-70}" y="{bb-26}" width="140" height="50" fill="#7FAF9B"/>'+line(f'M{cx-70} {bb-26} H{cx+70}',4))
        if stage==4: inn.append(f'<rect x="{cx-70}" y="{bt-20}" width="140" height="{bh}" fill="#EF8F7C"/><rect x="{cx-70}" y="{bb-26}" width="140" height="50" fill="#5E7FA6"/>'+line(f'M{cx-70} {bb-26} H{cx+70}',4)+f'<path d="M{cx-17} {bt-14} Q{cx} {bt+30} {cx+17} {bt-14} Z" fill="{SKIN}"/>'+line(f'M{cx-17} {bt-10} Q{cx} {bt+28} {cx+17} {bt-10}',4))
        if stage==5: inn.append(f'<rect x="{cx-70}" y="{bb-24}" width="140" height="50" fill="#5E7FA6"/><rect x="{cx-70}" y="{bb-36}" width="140" height="17" fill="#6E4C46"/>'+line(f'M{cx-9} {bt+31} q9 6 18 0',2.8,'#D98F92'))
        o.append(f'<g clip-path="url(#c{k})">{"".join(inn)}</g>'); o.append(shp(body,'none'))
        if stage==5: o.append(f'<ellipse cx="{cx}" cy="{bb-28}" rx="17" ry="13" fill="#FBD36B" stroke="{OUT}" stroke-width="4"/>'+f'<path d="M{cx} {bb-36} l2.6 5 5.6 .6 -4.2 3.8 1.2 5.6 -5.2 -2.8 -5.2 2.8 1.2 -5.6 -4.2 -3.8 5.6 -.6 Z" fill="{OUT}"/>')
    # 팔
    a=bw*.8; big=arm>4 or stage>=4
    def bump(px,py): return f'<ellipse cx="{px}" cy="{py}" rx="{at*.62}" ry="{at*.5}" fill="{SKIN}" stroke="{OUT}" stroke-width="4.6"/>' if big else ''
    AR={'down':lambda q:f'M{cx+q*a} {sy} q{q*13} 12 {q*9} 27','up':lambda q:f'M{cx+q*a} {sy} Q{cx+q*(hw+12)} {sy} {cx+q*(hw+15)} {sy-30}','flex':lambda q:f'M{cx+q*a} {sy} L{cx+q*(hw+9)} {sy+4} L{cx+q*(hw+8)} {sy-24}','fwd':lambda q:f'M{cx+q*a} {sy} q{q*20} 8 {q*22} -8','hug':lambda q:f'M{cx+q*a} {sy} q{q*14} 14 {-q*8} 21'}
    mode={'wave':('down','up'),'stand':('down','down'),'flex':('flex','flex'),'lift':('up','up'),'run':('fwd','down'),'sit':('hug','hug'),'cheer':('up','up')}[pose]
    arms=''.join(limb(AR[m](q),at,SKIN) for q,m in((-1,mode[0]),(1,mode[1])))
    if pose=='flex' and big: arms+=''.join(line(f'M{cx+q*(a+12)} {sy-at*.66} q{q*9} -8 {q*15} 0',4) for q in(-1,1))
    if pose=='lift':
        arms+=''.join(line(f'M{cx+q*(hw+15)-20} {sy-38} h40',7,OUT)+line(f'M{cx+q*(hw+15)-20} {sy-38} h40',3,'#C9D3DC')+''.join(f'<rect x="{cx+q*(hw+15)+e-7}" y="{sy-54}" width="14" height="32" rx="6" fill="#8FA3B5" stroke="{OUT}" stroke-width="4.2"/>' for e in(-20,20)) for q in(-1,1))
    late=pose in('sit','wave','flex','lift','cheer')
    if not late: o.append(arms)
    # 귀
    for q in(-1,1):
        o.append(shp(f'M{cx+q*hw*.86} {hy-hh*.46} Q{cx+q*hw*1.2} {hy-hh*1.28} {cx+q*hw*.82} {hy-hh*1.36} Q{cx+q*hw*.44} {hy-hh*1.34} {cx+q*hw*.26} {hy-hh*.84} Z',SK2))
    # 머리
    head=f'M{cx-hw} {hy+hh*.12} C{cx-hw*1.0} {hy-hh*.78} {cx-hw*.55} {hy-hh*1.02} {cx} {hy-hh} C{cx+hw*.55} {hy-hh*1.02} {cx+hw} {hy-hh*.78} {cx+hw} {hy+hh*.12} C{cx+hw*1.02} {hy+hh*.8} {cx+hw*.55} {hy+hh} {cx} {hy+hh} C{cx-hw*.55} {hy+hh} {cx-hw*1.02} {hy+hh*.8} {cx-hw} {hy+hh*.12} Z'
    o.append(f'<clipPath id="h{k}"><path d="{head}"/></clipPath>'); o.append(shp(head,SKIN))
    if acc and stage in(3,4,5):
        c={3:'#EF8F7C',4:'#FFFFFF',5:'#EF8F7C'}[stage]
        o.append(f'<g clip-path="url(#h{k})"><path d="M{cx-hw-8} {hy-hh*.2} Q{cx} {hy-hh*.98} {cx+hw+8} {hy-hh*.2} L{cx+hw+8} {hy-hh*.48} Q{cx} {hy-hh*1.3} {cx-hw-8} {hy-hh*.48} Z" fill="{c}" stroke="{OUT}" stroke-width="4"/></g>'+shp(head,'none'))
    if stage<=2: o.append(line(f'M{cx-2} {hy-hh+1} q-9 -13 2 -17 q11 1 5 11',4.2))
    # 얼굴
    ex=hw*.46; ey=hy+hh*.1
    if face=='happy': o.append(''.join(f'<ellipse cx="{cx+q*ex}" cy="{ey}" rx="4.4" ry="5.8" fill="{OUT}"/><circle cx="{cx+q*ex+1.4}" cy="{ey-2.2}" r="1.5" fill="#fff"/>' for q in(-1,1)))
    if face=='sleep': o.append(''.join(line(f'M{cx+q*ex-7} {ey} q7 6 14 0',3.8) for q in(-1,1)))
    if face=='joy': o.append(''.join(line(f'M{cx+q*ex-7} {ey+3} q7 -9 14 0',3.8) for q in(-1,1)))
    if face=='tired': o.append(''.join(line(f'M{cx+q*(ex+5)} {ey-4} l{-q*10} 4 l{q*10} 4',3.6) for q in(-1,1)))
    o.append(f'<ellipse cx="{cx}" cy="{hy+hh*.36}" rx="13.5" ry="9.6" fill="{SNT}" stroke="{OUT}" stroke-width="4"/>'+''.join(f'<ellipse cx="{cx+q*4.6}" cy="{hy+hh*.36}" rx="1.8" ry="2.8" fill="{OUT}"/>' for q in(-1,1)))
    my=hy+hh*.36+14
    if face in('happy','sleep'): o.append(line(f'M{cx-5} {my} q5 4.4 10 0',3.2))
    if face=='joy': o.append(shp(f'M{cx-8} {my-1} q8 3 16 0 q-2 11 -8 11 q-6 0 -8 -11 Z','#E57F80',3.2))
    if face=='tired': o.append(shp(f'M{cx-5} {my} q5 -4 10 0 q0 7 -5 7 q-5 0 -5 -7 Z','#E57F80',3))
    if cheek: o.append(''.join(f'<ellipse cx="{cx+q*hw*.72}" cy="{hy+hh*.38}" rx="{9+cheek*1.6}" ry="{6+cheek}" fill="#F59CA2" opacity="{.42+.12*cheek}"/>' for q in(-1,1))+hatch(cx-hw*.72,hy+hh*.38)+hatch(cx+hw*.72,hy+hh*.38))
    if late: o.append(arms)
    t=f'translate({x} {y}) scale({s})'+(' translate(200 0) scale(-1 1)' if flip else '')
    return f'<g transform="{t}"><g filter="url(#hand)">{"".join(o)}</g></g>'

def god(x=0,y=0,s=1):
    """창문으로 빼꼼 내다보는 신 (가슴 위만)"""
    o=[f'<ellipse cx="60" cy="8" rx="24" ry="6.5" fill="none" stroke="{OUT}" stroke-width="9"/><ellipse cx="60" cy="8" rx="24" ry="6.5" fill="none" stroke="#FBD36B" stroke-width="4.6"/>',
       shp('M18 124 Q20 92 44 88 H76 Q100 92 102 124 Z','#FFFFFF'),
       shp('M28 58 Q26 28 60 27 Q94 28 92 58 Q92 88 60 89 Q28 88 28 58 Z','#FCE3CC'),
       shp('M26 60 Q14 22 46 20 Q58 10 72 19 Q106 20 94 60 Q90 46 80 44 Q70 52 56 45 Q46 52 38 46 Q30 50 26 60 Z','#5B4A4A'),
       line('M42 64 q6 -7 12 0',3.6),line('M66 64 q6 -7 12 0',3.6),line('M54 74 q6 5 12 0',3.2),
       '<ellipse cx="38" cy="73" rx="7" ry="4.6" fill="#F59CA2" opacity=".5"/><ellipse cx="82" cy="73" rx="7" ry="4.6" fill="#F59CA2" opacity=".5"/>']
    return f'<g transform="translate({x} {y}) scale({s})"><g filter="url(#hand)">{"".join(o)}</g></g>'
