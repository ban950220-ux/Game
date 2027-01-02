"""스티커풍 그림 도구. 굵은 외곽선과 두 단계 명암으로 SVG 조각을 만든다."""
import math

INK = '#2c1d3a'
def hx(c): c=c.lstrip('#'); return tuple(int(c[i:i+2],16) for i in (0,2,4))
def mix(a,b,t): a,b=hx(a),hx(b); return '#%02x%02x%02x'%tuple(round(x+(y-x)*t) for x,y in zip(a,b))
lite=lambda c,t:mix(c,'#fff6e0',t); dark=lambda c,t:mix(c,'#3a1f52',t)
def ell(cx,cy,rx,ry):
    k=.5523; return (f"M{cx-rx},{cy} C{cx-rx},{cy-ry*k} {cx-rx*k},{cy-ry} {cx},{cy-ry} C{cx+rx*k},{cy-ry} {cx+rx},{cy-ry*k} {cx+rx},{cy} "
      f"C{cx+rx},{cy+ry*k} {cx+rx*k},{cy+ry} {cx},{cy+ry} C{cx-rx*k},{cy+ry} {cx-rx},{cy+ry*k} {cx-rx},{cy} Z")
def rr(x,y,w,h,r):
    q=r*.45; return (f"M{x+r},{y} L{x+w-r},{y} C{x+w-q},{y} {x+w},{y+q} {x+w},{y+r} L{x+w},{y+h-r} C{x+w},{y+h-q} {x+w-q},{y+h} {x+w-r},{y+h} "
      f"L{x+r},{y+h} C{x+q},{y+h} {x},{y+h-q} {x},{y+h-r} L{x},{y+r} C{x},{y+q} {x+q},{y} {x+r},{y} Z")

class Base:
    def __init__(s): s.m=[(1,0,0,1,0,0)]
    def push(s,x=0,y=0,k=1,r=0,fx=1):
        a,b,c,d,e,f=s.m[-1]; t=math.radians(r); A,B,C,D=k*fx*math.cos(t),k*fx*math.sin(t),-k*math.sin(t),k*math.cos(t)
        s.m.append((a*A+c*B,b*A+d*B,a*C+c*D,b*C+d*D,a*x+c*y+e,b*x+d*y+f))
    def pop(s): s.m.pop()

class Vec(Base):
    """shape는 외곽선과 그림자가 있는 면, flat=True면 단색 면, line은 선."""
    shade, slide, ground = .26, '-4,-6', '.28'  # 그늘의 진하기와 자리, 바닥 그림자의 진하기

    def __init__(s):
        super().__init__(); s.o = []; s.defs = []; s.n = 0

    def g(s, x):
        s.o.append('<g transform="matrix(%s)">%s</g>' % (','.join('%.3f' % v for v in s.m[-1]), x))

    def shape(s, d, c, sw=5, flat=False, op=1):
        if flat:
            s.g(f'<path d="{d}" fill="{c}"' + (f' opacity="{op}"' if op != 1 else '') + '/>'); return
        s.n += 1; i = f'c{s.n}'
        s.defs.append(f'<clipPath id="{i}"><path d="{d}"/></clipPath>')
        s.g(f'<path d="{d}" fill="{dark(c, s.shade)}"/><g clip-path="url(#{i})"><path d="{d}" fill="{c}" transform="translate({s.slide})"/></g>'
            f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"/>')

    def line(s, d, c, w):
        s.g(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')

    def shadow(s, cx, cy, rx, ry):
        s.g(f'<path d="{ell(cx, cy, rx, ry)}" fill="#2c1236" opacity="{s.ground}"/>')


class Soft(Vec):
    """강아지와 동료. 그늘이 옅어 부드러워 보인다."""
    shade, slide, ground = .2, '-3,-6', '.18'
