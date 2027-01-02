"""Conservative paths -> features -> suites. Unclassified changes fail open to full testing."""
import os
import subprocess
from build import ROOT, build

BASE = {'scripts/check_links.py','tests/archive.py','tests/impact.py'}
KINDS = {'node','arrow','region','line'}
PATHS = {
    'docs': 'PROJECT_RULES.md README.md SEO.md SHORTCUTS.md TESTS.md SPECIFICATION.md older_version/README.md pwa/ROADMAP.md',
    'arrows': 'src/js/annotations/editor.js src/js/annotations/geometry.js',
    'links': 'src/js/connections.js',
    'nodes': 'src/js/nodes.js src/js/labels.js',
    'regions': 'src/js/regions.js',
    'layout': 'src/js/geometry.js',
    'keys': 'src/js/shortcuts.js src/js/selection.js',
    'export': 'src/js/export.js',
    'ipa': 'src/js/ipa.js',
    'display': 'src/css/editor.css src/css/layout.css src/js/segments.js src/i18n/english.js',
    'tutorial': 'src/js/tutorial.js src/js/demo.js',
    'phone': 'src/mobile/mobile.js src/mobile/mobile.css src/mobile/index.html src/mobile/lesson.js',
    'site': 'index.html sitemap.xml robots.txt website/assets/site-language.js website/assets/mobile-version.js website/assets/site.css',
}
MATCH = {p:k for k,paths in PATHS.items() for p in paths.split()}
MATCH.update({'website/'+lang+'/index.html':'site' for lang in 'en de fr la hu pt it yi'.split()})
DEPENDS = {
    'nodes': 'layout regions keys',
    'layout': 'links regions',
    'links': 'arrows',
    'arrows': 'export',
    'regions': 'export',
    'keys': 'ipa',
    'tutorial': 'site',
}
# Direct edits to annotation controls must also exercise connection and keyboard paths.
SUITES = {
    'docs':'',
    'arrows':'annotations segments interaction84 mobile_hold mobile_preview tutorial_courses',
    'links':'baseline annotations segments mobile_shape tutorial_courses interaction84',
    'nodes':'mobile_size membership comparison mirror_previous baseline mobile14',
    'layout':'baseline mirror_previous comparison',
    'regions':'domain_snap membership mobile_hold mobile_preview mobile_size',
    'keys':'annotations interaction84 membership segments tutorial_courses',
    'export':'mobile_files maintenance',
    'ipa':'ipa_history interaction84',
    'display':'annotations domain_snap segments mobile_size ipa_history membership tutorial_courses',
    'tutorial':'demo demo_captions tutorial_courses site_demo',
    'phone':'mobile_files mobile_hold mobile_preview mobile_offline mobile_shape mobile_size mobile14 annotations domain_snap segments',
    'site':'website site_demo',
}
VIEWS = {'arrows':{'arrow','line'}, 'links':{'line','arrow'}, 'regions':{'region'},
         'nodes':KINDS,'layout':KINDS,'display':KINDS,'phone':KINDS,'keys':KINDS}

def git(root,*args):
    return subprocess.check_output(['git','-C',str(root),*args],stderr=subprocess.PIPE)

def changes(root=ROOT,base=None):
    def ref(name):
        return git(root,'rev-parse','--verify','--end-of-options',name+'^{commit}').decode().strip()
    if not base:
        for candidate in ('origin/main','main'):
            try:
                ref(candidate)
            except subprocess.CalledProcessError:
                continue
            base=candidate
            break
    pivot=git(root,'merge-base','HEAD',ref(base or 'HEAD')).decode().strip()
    diff=git(root,'diff','--no-renames','--name-only','-z',pivot,'--')
    untracked=git(root,'ls-files','--others','--exclude-standard','-z')
    paths={os.fsdecode(p) for p in (diff+untracked).split(b'\0') if p}
    # A local build is not a second source edit. Never exempt published HTML.
    if (b'preview.html' in untracked.split(b'\0') and 'preview.html' in paths
            and any(p.startswith('src/') for p in paths)
            and (root/'preview.html').is_file()
            and (root/'preview.html').read_bytes()==build(root)):
        paths.remove('preview.html')
    # Without main, a clean feature branch must not look like a documentation edit.
    return pivot,paths,not base

def all_jobs(root):
    return BASE|{str(p.relative_to(root).as_posix()) for p in (root/'tests').glob('*.py')}

def plan(paths,root=ROOT,reason=None):
    paths=set(paths)
    direct={MATCH[p] for p in paths if p in MATCH}
    if paths & {'scripts/check.py','scripts/parallel.py','scripts/impact.py'}:
        reason=reason or 'test runner changed'
    unknown=paths-set(MATCH)
    if unknown:reason=reason or 'unmapped/core: '+', '.join(sorted(unknown)[:4])
    if len(paths)>6 or len(direct)>=3:reason=reason or 'broad change'
    full=bool(reason)
    if not paths:reason=reason or 'no diff; quick checks'
    features=direct.copy()
    work=list(features)
    while work:
        for dep in DEPENDS.get(work.pop(),'').split():
            if dep not in features:
                features.add(dep)
                work.append(dep)
    jobs=BASE|{'tests/'+s+'.py' for f in features for s in SUITES[f].split()}
    if not jobs<=all_jobs(root):raise ValueError('Missing mapped suite: '+str(jobs-all_jobs(root)))
    if full or not paths:jobs.add('tests/release_check.py')
    views=set().union(*(VIEWS.get(k,set()) for k in features))
    jobs.update({'tests/quality.py','tests/history_check.py'})
    if features-{'docs','site'}:jobs.add('tests/layout.py')
    return dict(paths=sorted(paths),features=sorted(features),full=full,reason=reason,
                jobs=sorted(all_jobs(root) if full else jobs),views=sorted(KINDS if full else views),
                mobile_only=not full and direct=={'phone'})
