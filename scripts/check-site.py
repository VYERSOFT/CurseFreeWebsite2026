"""Check every public page's links, images, and CSP-compatible markup."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import re

root=Path(__file__).resolve().parents[1]
errors=[]
pages=[root/'index.html',root/'damn-nation/index.html',root/'privacy/index.html',root/'delete-account/index.html']
class Page(HTMLParser):
    def __init__(self,path):
        super().__init__(convert_charrefs=True); self.path=path; self.ids=set(); self.links=[]; self.h1=0
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=='h1': self.h1+=1
        if 'id' in a:
            if a['id'] in self.ids: errors.append(f'{self.path}: duplicate ID {a["id"]}')
            self.ids.add(a['id'])
        if tag=='style' or 'style' in a or any(k.startswith('on') for k in a): errors.append(f'{self.path}: inline style/event')
        if tag=='script' and not a.get('src'): errors.append(f'{self.path}: inline script')
        if tag=='img' and not all(k in a for k in ('alt','width','height')): errors.append(f'{self.path}: image missing alt/dimensions')
        if a.get('target')=='_blank' and not {'noopener','noreferrer'}.issubset(a.get('rel','').split()): errors.append(f'{self.path}: external link missing rel')
        for attr in ('href','src'):
            if a.get(attr): self.links.append(a[attr])
parsed={}
for path in pages:
    page=Page(path); page.feed(path.read_text()); parsed[path]=page
    if page.h1!=1: errors.append(f'{path}: expected one h1')
for path,page in parsed.items():
    for link in page.links:
        url=urlsplit(link)
        if url.scheme in ('https','mailto'): continue
        if url.scheme or url.netloc: errors.append(f'{path}: disallowed URL {link}'); continue
        target=(root/unquote(url.path).lstrip('/')) if url.path.startswith('/') else (path.parent/unquote(url.path)) if url.path else path
        if target.is_dir(): target=target/'index.html'
        if not target.exists(): errors.append(f'{path}: missing {link}')
        if url.fragment and target in parsed and url.fragment not in parsed[target].ids: errors.append(f'{path}: missing anchor {link}')
for url in re.findall(r"url\(['\"]?([^)'\"]+)", (root/'assets/site.css').read_text()):
    if not (root/url.lstrip('/')).is_file(): errors.append(f'CSS: missing asset {url}')
if errors:
    print('\n'.join(errors)); raise SystemExit(1)
print(f'Checked {len(pages)} pages: local links, fragments, assets, accessible image markup, and no inline scripts/styles.')
