from pathlib import Path
import re
import urllib.parse

root = Path(__file__).resolve().parents[1]
html = (root / 'dist/index.html').read_text()
css = next((root / 'dist/assets').glob('*.css')).read_text()
js = next((root / 'dist/assets').glob('*.js')).read_text()
icon = (root / 'dist/icon.svg').read_text()

html = re.sub(r'<link rel="stylesheet"[^>]*>', lambda _: '<style>' + css + '</style>', html)
html = re.sub(
    r'<script type="module"[^>]*></script>',
    lambda _: '<script type="module">' + js.replace('</script>', '<\\/script>') + '</script>',
    html,
)
html = html.replace('./icon.svg', 'data:image/svg+xml,' + urllib.parse.quote(icon))
html = re.sub(r'<link rel="manifest"[^>]*>', '', html)
# The hosted build keeps script-src 'self'. The single-file preview inlines its
# own script, so only that generated file allows inline script execution.
html = html.replace("script-src 'self'", "script-src 'unsafe-inline'")
(root / 'agent-bridge-preview.html').write_text(html)

style = re.search(r'<style>(.*?)</style>', html, re.S).group(1)
script = re.search(r'<script type="module">(.*?)</script>', html, re.S).group(1)
(root / 'widget-preview.html').write_text(
    f'<style>{style}\nbody{{min-height:auto}}</style><div id="app"></div>'
    f'<script type="module">{script}</script>'
)
print(f'preview rebuilt: {len(html.encode())} bytes')
