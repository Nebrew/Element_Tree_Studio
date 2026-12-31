"""Shared local/CI entry point. Always return nonzero if any suite fails."""
import argparse, os, subprocess, sys
from build import ROOT

cli=argparse.ArgumentParser()
modes=cli.add_mutually_exclusive_group()
for key in ['quick','links','ui','full']:modes.add_argument('--'+key,action='store_true')
args=cli.parse_args()
jobs=['scripts/check_links.py','tests/archive.py']
if not args.links:jobs+=['tests/release_check.py']
if args.full:
    jobs+=sorted('tests/'+p.name for p in (ROOT/'tests').glob('*.py') if 'tests/'+p.name not in jobs)
elif args.ui:
    jobs+=['tests/'+n+'.py' for n in 'annotations domain_snap segments mobile_size mobile_hold tutorial_courses'.split()]
failed=[]
for job in jobs:
    print('Testing',job,flush=True)
    try:
        subprocess.run([sys.executable,job],check=True,cwd=ROOT,timeout=420,
                       env={**os.environ,'PYTHONUTF8':'1','PYTHONOPTIMIZE':'0'})
    except (subprocess.CalledProcessError,subprocess.TimeoutExpired):
        failed.append(job)
print('Results:',len(jobs)-len(failed),'/',len(jobs),'failed:',failed)
sys.exit(bool(failed))
