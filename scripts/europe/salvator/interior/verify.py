"""Reproduce the room assets and verify the last full browser report."""
import json
import os
from pathlib import Path
import tempfile
from inputs import Photos,OUT,RECORDS,credits
import atlas,plan

WORK=Path(os.environ.get('SALVATOR_OUT', '/tmp/ai-runs/home/europe/domes/salvator/nave'))

def verify():
    ph=Photos()
    for key in RECORDS:ph.locate(key)
    print(len(ph.checked),'verified photo SHA256 values')
    for path,value in plan.generate().items():
        assert json.loads(path.read_text())==value,'Review camera fit'
    with tempfile.TemporaryDirectory(dir=WORK) as tmp:
        path=Path(tmp)
        credits(path)
        atlas.build(path)
        for p in path.iterdir():
            assert p.read_bytes()==(OUT/p.name).read_bytes(),'Review '+p.name
            print(p.name,p.stat().st_size,'bytes identical')
    result=json.loads((WORK/'room-check.json').read_text())
    names={r['key'] for r in result['frames']}
    assert {'in6L','in27L','in34L','nave','dome','high','gate','reverse','step','pulpit'}<=names
    assert result['indirect'] and result['windows']==59 and result['publicViews']==10
    assert result['walkCount']==1594 and result['meshes']==6
    print(len(names),'frames',result['triangles'],'triangles')
if __name__=='__main__':verify()
