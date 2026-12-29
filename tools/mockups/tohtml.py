import markdown,re,base64,os
import sys
D='/home/user/guard-dog/docs/superpowers/'+sys.argv[1]+'/'; s=open(D+sys.argv[2]).read()
s=re.sub(r'- \[ \] ','- ☐ ',s)
h=markdown.markdown(s,extensions=['tables','fenced_code','sane_lists'])
b=lambda p:'data:image/png;base64,'+base64.b64encode(open(os.path.normpath(D+p),'rb').read()).decode()
h=re.sub(r'<img alt="([^"]*)" src="([^"]+)" ?/?>',lambda m:f'<img alt="{m[1]}" src="{b(m[2])}">',h)
h=re.sub(r'<a href="(\.\./[^"]+)">([^<]*)</a>\)?',lambda m:f'{m[2]})<img alt="그림체 비교" src="{b(m[1])}">',h)
h=h.replace('[제안]','<mark>제안</mark>').replace('<table>','<div class="t"><table>').replace('</table>','</table></div>')
css='''*{box-sizing:border-box}body{margin:0;background:#e6edf5;color:#2c1d3a;font:17px/1.7 Pretendard,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;word-break:keep-all;overflow-wrap:anywhere}
main{max-width:860px;margin:0 auto;background:#fff;padding:48px 40px 72px}h1{font-size:34px;line-height:1.3;margin:0 0 8px}h2{font-size:26px;margin:56px 0 12px;padding-top:20px;border-top:4px solid #2c1d3a}h3{font-size:20px;margin:32px 0 8px}p{margin:10px 0}ul,ol{padding-left:22px;margin:10px 0}li{margin:5px 0}
blockquote{margin:16px 0;padding:14px 18px;background:#ffd34d;border-radius:14px;font-weight:600}blockquote p{margin:0}code{font:.88em D2Coding,Menlo,Consolas,monospace;background:#eef3f9;border-radius:5px;padding:1px 5px}pre code{background:none;padding:0;font-size:1em}pre{background:#2b2440;color:#fff;padding:18px;border-radius:14px;overflow-x:auto;font:14px/1.6 D2Coding,Menlo,Consolas,monospace}
img{display:block;width:100%;height:auto;border-radius:16px;margin:18px 0}.t{overflow-x:auto;margin:14px 0}table{border-collapse:collapse;width:100%;font-size:15.5px;line-height:1.55}th,td{text-align:left;vertical-align:top;padding:9px 12px;border-bottom:1px solid #d5dbe6;min-width:74px}th{background:#eef3f9;white-space:nowrap}
mark{background:#cdeedd;color:#17573a;border-radius:6px;padding:1px 7px;font-size:.82em;font-weight:600;white-space:nowrap}@media(max-width:600px){main{padding:28px 18px 56px}h1{font-size:27px}h2{font-size:22px}body{font-size:16px}}'''
open('/tmp/claude-0/s/589052027790/scratchpad/'+sys.argv[3]+'.html','w').write(f'<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{sys.argv[3]}</title><style>{css}</style></head><body><main>{h}</main></body></html>')
