from pathlib import Path as P
import json,hashlib,os,base64
os.chdir(P(__file__).resolve().parent)
g=P('game')
data={p.stem:'data:audio/mpeg;base64,'+base64.b64encode(p.read_bytes()).decode() for p in sorted(g.glob('*.mp3'))}
assert set(data)==set('launch perfect pass miss'.split())
files=[g/(f+'.js') for f in ('engine','sky','wings')]+[P('src',f+'.js') for f in ('core','counter','stands','deck','finish','match','view','main')]
body='\n'.join(f.read_text(encoding='utf-8')for f in files)
assert '</script' not in body and body.count('/*SOUNDS*/')==1
page=P('src/frame.html').read_text(encoding='utf-8').replace('/*SOURCE*/',body.replace('/*SOUNDS*/',json.dumps(data)))
(g/'Crowd-Run.html').write_bytes(page.encode('utf-8'))
print('Standalone',len(page.encode()),hashlib.sha256(page.encode()).hexdigest())
