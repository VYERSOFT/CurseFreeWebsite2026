"""Validate public pages, SEO signals, and strict CSP before deployment."""
import base64
import hashlib
import json
import re
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit

root = Path(__file__).resolve().parents[1]
origin = 'https://www.cursefreestudios.com'
pages = [root / 'index.html']
for folder in ('damn-nation', 'privacy', 'delete-account', 'games'):
    pages.extend(sorted((root / folder).rglob('index.html')))
errors = []


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path.relative_to(root)
        self.ids = set()
        self.links = []
        self.h1 = 0
        self.canonicals = []
        self.meta = {}
        self.title = ''
        self.in_title = False
        self.in_schema = False
        self.schema_text = ''
        self.schemas = []

    def fail(self, message):
        errors.append(f'{self.path}: {message}')

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'h1':
            self.h1 += 1
        if tag == 'title':
            self.in_title = True
        if 'id' in a:
            if a['id'] in self.ids:
                self.fail(f'duplicate ID {a["id"]}')
            self.ids.add(a['id'])
        if tag == 'style' or 'style' in a or any(k.startswith('on') for k in a):
            self.fail('inline style/event')
        if tag == 'script':
            if a.get('type') == 'application/ld+json' and not a.get('src'):
                self.in_schema = True
                self.schema_text = ''
            elif not a.get('src'):
                self.fail('inline executable script')
        if tag == 'img' and not all(k in a for k in ('alt', 'width', 'height')):
            self.fail('image missing alt/dimensions')
        if a.get('target') == '_blank' and not {'noopener', 'noreferrer'}.issubset(a.get('rel', '').split()):
            self.fail('external link missing rel')
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canonicals.append(a.get('href'))
        if tag == 'meta':
            key = a.get('name', a.get('property'))
            if key:
                if key in self.meta:
                    self.fail(f'duplicate metadata {key}')
                self.meta[key] = a.get('content', '')
        for attr in ('href', 'src'):
            if a.get(attr):
                self.links.append(a[attr])

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        if self.in_schema:
            self.schema_text += data

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        if tag == 'script' and self.in_schema:
            self.in_schema = False
            try:
                data = json.loads(self.schema_text)
                if not isinstance(data, dict) or data.get('@context') != 'https://schema.org':
                    self.fail('structured data needs a schema.org context')
                else:
                    self.schemas.append(data)
            except json.JSONDecodeError:
                self.fail('invalid JSON-LD')


parsed = {}
expected_urls = set()
expected_hashes = set()
titles = set()
for path in pages:
    source = path.read_text()
    page = Page(path)
    page.feed(source)
    parsed[path] = page
    route = '/' + path.relative_to(root).as_posix().removesuffix('index.html')
    canonical = origin + route
    expected_urls.add(canonical)
    if page.h1 != 1:
        page.fail('expected one h1')
    if not page.title.strip() or page.title in titles:
        page.fail('missing or duplicate page title')
    titles.add(page.title)
    if page.canonicals != [canonical]:
        page.fail(f'canonical must be {canonical}')
    if page.meta.get('og:url') != canonical:
        page.fail('Open Graph URL must match the canonical')
    for key in ('description', 'og:title', 'og:description', 'og:image', 'twitter:card'):
        if not page.meta.get(key):
            page.fail(f'missing metadata {key}')
    for key in ('og:image', 'twitter:image'):
        image = urlsplit(page.meta.get(key, ''))
        if image.scheme != 'https' or image.netloc != 'www.cursefreestudios.com' or not (root / unquote(image.path).lstrip('/')).is_file():
            page.fail(f'{key} must reference an existing image on the canonical host')
    if route not in ('/privacy/', '/delete-account/') and not page.schemas:
        page.fail('missing structured data')
    for data in re.findall(r'<script type="application/ld\+json">([\s\S]*?)</script>', source):
        digest = base64.b64encode(hashlib.sha256(data.encode()).digest()).decode()
        expected_hashes.add(f"'sha256-{digest}'")
    for filename in ('site.css', 'site.js'):
        digest = hashlib.sha256((root / 'assets' / filename).read_bytes()).hexdigest()[:10]
        if f'/assets/{filename}?v={digest}' not in page.links:
            page.fail(f'stale {filename} version; run npm run sync')

for path, page in parsed.items():
    for link in page.links:
        url = urlsplit(link)
        if url.scheme == 'https':
            if url.netloc == 'cursefreestudios.com':
                page.fail(f'non-canonical host in {link}')
            continue
        if url.scheme == 'mailto':
            continue
        if url.scheme or url.netloc:
            page.fail(f'disallowed URL {link}')
            continue
        target = (root / unquote(url.path).lstrip('/')) if url.path.startswith('/') else (path.parent / unquote(url.path)) if url.path else path
        if target.is_dir():
            target = target / 'index.html'
        if not target.exists():
            page.fail(f'missing {link}')
        if url.fragment and target in parsed and url.fragment not in parsed[target].ids:
            page.fail(f'missing anchor {link}')

for url in re.findall(r"url\(['\"]?([^)'\"]+)", (root / 'assets/site.css').read_text()):
    if not (root / url.lstrip('/')).is_file():
        errors.append(f'CSS: missing asset {url}')

sitemap = ET.parse(root / 'sitemap.xml')
sitemap_urls = [item.text for item in sitemap.findall('.//{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
if len(sitemap_urls) != len(set(sitemap_urls)) or set(sitemap_urls) != expected_urls:
    errors.append('Sitemap must contain each public page exactly once, using its canonical URL.')
if f'Sitemap: {origin}/sitemap.xml' not in (root / 'robots.txt').read_text():
    errors.append('robots.txt must point to the canonical sitemap.')

config = json.loads((root / 'vercel.json').read_text())
for path in pages:
    source = '/' + path.relative_to(root).as_posix()
    destination = source.removesuffix('index.html')
    if not any(r.get('source') == source and r.get('destination') == destination and r.get('permanent') is True for r in config.get('redirects', [])):
        errors.append(f'Missing permanent index redirect: {source} -> {destination}')
for host in ('cursefreestudios.com', 'curse-free-website2026.vercel.app'):
    if not any(r.get('source') == '/:path*' and r.get('destination') == origin + '/:path*' and r.get('permanent') is True and {'type': 'host', 'value': host} in r.get('has', []) for r in config.get('redirects', [])):
        errors.append(f'Missing canonical-host redirect for {host}.')
csp = next(h['value'] for h in config['headers'][0]['headers'] if h['key'] == 'Content-Security-Policy')
actual_hashes = set(re.findall(r"'sha256-[^']+'", csp))
if actual_hashes != expected_hashes:
    errors.append('CSP structured-data hashes are stale; run npm run sync.')
for directive in ("default-src 'none'", "script-src-attr 'none'", "frame-ancestors 'none'", "object-src 'none'"):
    if directive not in csp:
        errors.append(f'CSP is missing {directive}.')
if "'unsafe-inline'" in csp or "'unsafe-eval'" in csp:
    errors.append('CSP must not permit unrestricted inline scripts or evaluation.')
if config.get('buildCommand') != 'npm run build' or config.get('outputDirectory') != 'dist':
    errors.append('Vercel must validate and package the site before deployment.')

if errors:
    print('\n'.join(errors))
    raise SystemExit(1)
print(f'Checked {len(pages)} pages: links, images, metadata, structured data, canonical URLs, sitemap, asset versions, and CSP.')
