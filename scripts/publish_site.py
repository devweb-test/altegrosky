#!/usr/bin/env python3
"""Promote a validated staged archive and mirror it to the Pages branch root."""
import json,shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
STAGE=ROOT/'.clone-work/full-site-stage'
def main():
 manifest=json.loads((STAGE/'manifest.json').read_text())
 assert manifest['pages'] and (STAGE/'index.html').is_file()
 # Only generated archive paths are managed; local source documents are untouched.
 offline=ROOT/'offline';backup=ROOT/'.clone-work/previous-offline'
 if backup.exists():shutil.rmtree(backup)
 if offline.exists():offline.rename(backup)
 shutil.copytree(STAGE,offline)
 old_manifest=ROOT/'config/published-files.json'
 previous=json.loads(old_manifest.read_text()) if old_manifest.exists() else []
 current=[str(p.relative_to(STAGE)) for p in STAGE.rglob('*') if p.is_file()]
 protected={'README.md','requirements.txt','.gitignore'}
 for name in previous:
  if name not in current and name not in protected and (ROOT/name).is_file():(ROOT/name).unlink()
 for name in current:
  if name in protected or name.startswith(('config/','scripts/','verification/','.git/')):raise ValueError(name)
  target=ROOT/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(STAGE/name,target)
 (ROOT/'.nojekyll').write_text('')
 (ROOT/'robots.txt').write_text('User-agent: *\nAllow: /\n')
 old_manifest.write_text(json.dumps(sorted(current),ensure_ascii=False,indent=2))
 print('Promoted',len(manifest['pages']),'routes;',len(current),'published files')
if __name__=='__main__':main()
