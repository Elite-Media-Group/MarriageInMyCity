"""Offline release checks. Run python3 audit.py after node build.mjs."""
from collections import Counter, defaultdict, deque
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlparse, unquote
from xml.etree import ElementTree
import json, re, sys

root = 'https://marriageinmycity.com/'
sizes = json.loads(Path('image-sizes.json').read_text())
dist = Path(sys.argv[1] if len(sys.argv) > 1 else 'dist')
def route(path):
    return root + ('' if path.stem == 'index' else path.stem)

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.ids, self.assets, self.links, self.canonical, self.graph = [], [], [], [], []
        self.meta, self.missing_alt, self.main = {}, 0, 0
        self.in_main, self.main_images = False, set()
        self.fields = defaultdict(list)
        self.capture = None
        self.feed(path.read_text())
        self.close()
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a:
            self.ids.append(a['id'])
        if tag == 'main':
            self.main += 1
            self.in_main = True
        if tag == 'img' and self.in_main and a.get('src'):
            self.main_images.add(urljoin(root,a['src']))
        if tag == 'img' and 'alt' not in a:
            self.missing_alt += 1
        if tag in ('img','script','source') and a.get('src'):
            self.assets.append(a['src'])
        if tag == 'a':
            self.links.append(a.get('href',''))
        if tag == 'link':
            if a.get('rel') == 'canonical':
                self.canonical.append(a['href'])
            if a.get('rel') in ('stylesheet','icon'):
                self.assets.append(a['href'])
        if tag == 'meta':
            self.meta[a.get('name',a.get('property'))] = a.get('content','')
        if tag in ('title','h1','p') or (tag == 'script' and a.get('type')=='application/ld+json'):
            self.capture, self.buf = tag, []
    def handle_data(self,data):
        if self.capture:
            self.buf.append(data)
    def handle_endtag(self,tag):
        if tag == 'main':
            self.in_main = False
        if tag != self.capture:
            return
        value = ''.join(self.buf).strip()
        if tag == 'script':
            obj = json.loads(value)
            self.graph.extend(obj.get('@graph',[obj]))
        else:
            self.fields[tag].append(' '.join(value.split()))
        self.capture = None

pages = {route(p):Page(p) for p in dist.glob('*.html')}
batches = [r for file in sorted(Path('.').glob('batch-*.json')) for r in json.loads(file.read_text())]
target = {root+r['slug'] for r in batches} | {route(p) for p in Path('.').glob('*.html') if re.match('^(state|florida|new-york|california|texas|pennsylvania)-',p.name)}
geo = target - {root+r['slug'] for r in batches if r['kind'] not in ('state','city','county')}
sitemap = [e.text for e in ElementTree.parse(dist/'sitemap.xml').iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
assert len(sitemap)==len(set(sitemap)) and set(sitemap)<=pages.keys()
assert 'Sitemap: '+root+'sitemap.xml' in (dist/'robots.txt').read_text()
counts, edges, issues, paras, external = Counter(), defaultdict(set), defaultdict(list), defaultdict(set), set()
def check(test, rule, url, detail=''):
    if not test:
        issues[rule].append(url[len(root):]+' '+detail)
def asset(url,src):
    u = urlparse(urljoin(url,src))
    check(u.netloc==urlparse(root).netloc and (dist/unquote(u.path).lstrip('/')).is_file(),'asset',url,src)
for url,p in pages.items():
    meta = p.meta
    indexed = 'noindex' not in meta.get('robots','')
    check(indexed==(url in sitemap),'sitemap eligibility',url)
    check(len(p.ids)==len(set(p.ids)),'duplicate IDs',url,','.join(k for k,v in Counter(p.ids).items() if v>1))
    check(len(p.fields['h1'])==len(p.fields['title'])==p.main==1 and meta.get('description'),'headings',url)
    check(not p.missing_alt,'image alt',url)
    check(p.canonical==[url],'canonical',url)
    check(meta.get('og:url')==url and all(meta.get('og:'+k) for k in ('title','type','description','image')),'OG',url)
    check(all(meta.get('twitter:'+k) for k in ('title','card','description','image')),'Twitter',url)
    for s in p.assets+[meta.get('og:image','')]:
        asset(url,s)
    for href in p.links:
        if href.startswith(('mailto:', 'tel:')):
            continue
        u = urlparse(urljoin(url,href))
        if u.netloc!=urlparse(root).netloc:
            check(u.scheme=='https' and 'marriagesinmycity.com' not in u.netloc,'external URL',url,href)
            external.add(href)
            continue
        dest = root+u.path[1:].removesuffix('.html')
        if dest==root+'index':
            dest=root
        check(href and dest in pages,'internal path',url,href)
        if dest not in pages:
            continue
        if u.fragment:
            check(unquote(u.fragment) in pages[dest].ids,'fragment',url,href)
        counts['link checks']+=1
        edges[url].add(dest)
    share = meta.get('og:image','')
    check(share==meta.get('twitter:image') and (share==root+'assets/mimc-og-image.jpg' or share in p.main_images),'share image',url)
    check(meta.get('og:image:alt') and meta['og:image:alt']==meta.get('twitter:image:alt'),'share alt',url)
    dims = sizes.get(share.removeprefix(root+'assets/'))
    check(dims and dims[0]>dims[1]>=315 and dims[0]>=600 and list(map(str,dims))==[meta.get('og:image:width'),meta.get('og:image:height')],'share dimensions',url)
    check(not any(re.search(r'/(?:engagement-(hero|family|intro)|wendy-home-hero)\.png$',src) for src in p.main_images),'obsolete art',url)
    check(meta.get('og:description')==meta.get('twitter:description')==meta.get('description'),'share description',url)
    check(not any('.html' in h for h in p.links if h.startswith('/')),'internal extension',url)
    types = {g.get('@type'):g for g in p.graph}
    if 'Article' in types:
        cover = types['Article'].get('image','')
        check(cover in p.main_images and not re.search(r'/(logo|avatar-)',cover),'visible article cover',url,cover)
        counts['article images']+=1
        counts['articles with custom social art']+=share==cover
    counts['schema nodes'] += len(p.graph)
    for key in ('FAQPage','SearchAction'):
        counts[key] += key in types or any(g.get('potentialAction',{}).get('@type')==key for g in p.graph)
    check(url==root or 'BreadcrumbList' in types,'missing breadcrumb',url)
    if 'BreadcrumbList' in types:
        crumbs=types['BreadcrumbList']['itemListElement']
        check(all(c.get('position')==i and c.get('item') in pages and c.get('name') for i,c in enumerate(crumbs,1)) and crumbs[-1].get('item')==url,'breadcrumb',url)
    if url in target:
        check(indexed,'target excluded',url)
        article=types.get('Article',{})
        check('BreadcrumbList' in types and article.get('url')==url,'target schema',url)
        check(article.get('mainEntityOfPage')==url and article.get('publisher'),'article context',url)
        check(article.get('description') in p.fields['p'],'visible direct answer',url)
        sources=article.get('citation',[])
        check(set(sources)<=set(p.links),'hidden citation',url)
        if sources:
            counts['target articles with sources']+=1
            counts['citations']+=len(sources)
        if url in geo:
            check(sources and any(re.search(r'\d{4}-\d\d-\d\d',v) for v in p.fields['p']),'geographic source/date',url)
    for para in p.fields['p']:
        if len(para.split())>=35:
            paras[para].add(url)
for k in ('title','description'):
    values=[p.fields[k][0] if k=='title' else p.meta[k] for p in pages.values()]
    assert len(set(values))==len(values),k
for a in batches:
    url=root+a['slug']
    check((url in edges[root+'states'])==(a['kind'] in {'state','city','county'}),'state directory classification',url)
distance={root:0}
queue=deque([root])
while queue:
    current=queue.popleft()
    for dest in edges[current]:
        if dest not in distance:
            distance[dest]=distance[current]+1
            queue.append(dest)
for url in pages:
    check(url in distance,'unreachable',url)
for url in geo:
    check(url in edges[root+'states'],'geographic navigation',url)
assert len(geo)==851 and len(target)==1176
assert not counts['SearchAction'] and not counts['FAQPage']
assert 'Bring $55 in cash.' in ' '.join(pages[root+'state-new-mexico'].fields['p'])
assert not any('The office lists $25 in cash' in p for p in pages[root+'state-new-mexico'].fields['p'])
assert not any(len(v & target)>1 for v in paras.values()),'duplicate long target paragraph'
assert all(url in distance and distance[url]<=2 for url in target)
print(dict(pages=len(pages),reachable=len(distance),depth=max(distance.values()),targets=len(target),
           eligibleTargets=len(target.intersection(sitemap)),sitemap=len(sitemap),externalURLs=len(external),
           repeatedLongParagraphs=sum(len(v)>1 for v in paras.values()),**counts))
for rule,rows in issues.items():
    print(rule,len(rows),rows[:4])
if issues:
    sys.exit(1)
