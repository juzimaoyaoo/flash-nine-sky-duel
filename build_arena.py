"""Build the separate rehearsal and server views, without external assets."""
from pathlib import Path

base = Path(__file__).resolve().parent
engine = base / 'game/engine.js'
if not engine.is_file():
    engine = base / 'FlashNine/game/engine.js'


def view(local: bool) -> str:
    body = (base / 'desk.js').read_text(encoding='utf-8')
    files = [engine, base / 'src/core.js', base / 'src/stands.js', base / 'offline.js']
    code = '\n'.join(p.read_text(encoding='utf-8') for p in files) if local else ''
    if '</script' in (code + body).lower():
        raise ValueError('Unescaped markup in JS')
    html = (base / 'arena.tpl').read_text(encoding='utf-8')
    if local:
        html = html.replace("connect-src 'self'", "connect-src 'none'")
    return html.replace('/*ARENA*/', body).replace('/*OFFLINE*/', code)


if __name__ == '__main__':
    (base / 'arena.html').write_bytes(view(False).encode('utf-8'))
    (engine.parent if engine.parent.parent == base else base).joinpath('Crowd-Final.html').write_bytes(
        view(True).encode('utf-8'))
