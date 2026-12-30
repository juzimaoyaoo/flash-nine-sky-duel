import os,hashlib,base64,json
from pathlib import Path as P
os.chdir(P(__file__).resolve().parent)
sounds={p.stem:'data:audio/mpeg;base64,'+base64.b64encode(p.read_bytes()).decode() for p in sorted(P('game').glob('*.mp3'))}
assert set(sounds)=={'perfect','pass','miss','launch'}
code='\n'.join(P(f+'.js').read_text() for f in ('game/engine','game/wings','game/sky','src/core','src/stands','src/chase','src/skyline','src/play'))
assert '</script' not in code
page=P('src/last.html').read_text().replace('/*MAIN*/',code.replace('/*AUDIO*/',json.dumps(sounds)))
(P('game') if P('arena.py').is_file() else P('.')).joinpath('Last-Three.html').write_text(page)
print(hashlib.sha256(page.encode()).hexdigest(),len(page.encode()))
