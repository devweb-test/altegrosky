#!/usr/bin/env python3
"""Describe staged Git objects missing from origin/main for connector upload."""
import json,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def git(*args):return subprocess.check_output(['git',*args],cwd=ROOT)
def main():
 tree=git('write-tree').decode().strip()
 present=set(line.split()[0] for line in git('rev-list','--objects','origin/main').decode().splitlines())
 staged={x.split()[1] for x in git('ls-files','--stage').decode().splitlines()}
 new=sorted(staged-present)
 sizes={}
 for sha in new:sizes[sha]=int(git('cat-file','-s',sha))
 batches=[];batch=[];size=0
 for sha in new:
  n=sizes[sha]
  if batch and size+min(n,450000)>450000:batches.append(batch);batch=[];size=0
  batch.append(sha);size+=min(n,450000)
 if batch:batches.append(batch)
 # Trees in dependency order; use direct entries to stay below GitHub's timeout.
 trees=[];seen=set()
 def visit(sha):
  if sha in seen or sha in present:return
  seen.add(sha);entries=[]
  for line in git('ls-tree','-z',sha).split(b'\0'):
   if not line:continue
   prefix,path=line.split(b'\t',1);mode,kind,target=prefix.decode().split()
   if kind=='tree':visit(target)
   entries.append({'path':path.decode(),'mode':'040000' if kind=='tree' else mode,'type':kind,'sha':target})
  trees.append({'sha':sha,'entries':entries})
 visit(tree)
 manifest={'tree':tree,'parent':git('rev-parse','origin/main').decode().strip(),'new_blobs':len(new),'bytes':sum(sizes.values()),'sizes':sizes,'batches':batches,'trees':trees}
 (ROOT/'.clone-work/upload-manifest.json').write_text(json.dumps(manifest))
 print(json.dumps({k:v for k,v in manifest.items() if k not in ('sizes','batches','trees')},indent=2));print('batches',len(batches),'trees',len(trees))
if __name__=='__main__':main()
