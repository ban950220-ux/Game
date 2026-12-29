from lib import *
import hero
def pic(fn,w,h,x,y,k):
    r=new(); r.push(x,y,k); fn(r); return svg(r,w,h)
css2=jua+'''@font-face{font-family:Pre;src:url(pret/package/dist/web/static/woff2/Pretendard-SemiBold.woff2)}
*{box-sizing:border-box;margin:0}body{width:1400px;padding:40px;background:#2b2440;font-family:Jua;color:#2c1d3a;display:grid;grid-template-columns:760px 1fr;gap:28px}
.big{background:#8cc4ae;border:6px solid #17102a;border-radius:36px;height:940px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.s{display:flex;flex-direction:column;gap:20px}.s>div{flex:1;border:6px solid #17102a;border-radius:28px;display:flex;align-items:center;gap:4px;padding-right:10px;overflow:hidden}.s svg{flex:none}b{font-weight:400;font-size:27px;white-space:nowrap;display:block}p{font:18px/1.45 Pre;margin-top:6px;word-break:keep-all}'''
def item(c,fn,x,y,k,t,d): return f'<div style="background:{c}">{pic(fn,284,290,x,y,k)}<div><b>{t}</b><p>{d}</p></div></div>'
open('hero.html','w').write(f'<!doctype html><meta charset=utf-8><style>{css2}</style><div class="big">{pic(hero.dog,748,928,352,418,2.62)}</div><div class="s">'+item('#ffd98a',hero.dog_joy,162,122,1.0,'이겼을 때','혀를 내밀고 활짝 웃어요')+item('#a9d5f5',hero.dog_nap,150,170,1.08,'졌을 때','앞발에 턱을 괴고 낮잠을 자요')+item('#f5b3bf',hero.dog_sly,158,126,1.0,'방어선이 위험할 때','눈을 흘기며 걱정해요')+'</div>')
