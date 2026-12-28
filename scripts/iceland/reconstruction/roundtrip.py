"""Compare DC 3DGS optimisers on the same training and query poses."""
from pathlib import Path
import sys,json,gc
import aspects,crown,terracefit,consensus
from fit import fit
SETS={'north':(lambda:aspects.setup('north'),48),
      'east':(lambda:aspects.setup('east'),48),
      'crown':(lambda:crown.setup(.32),56),
      'terrace':(lambda:terracefit.setup(.34),48)}

def train(name):
    initial,steps=SETS[name]
    # Both optimisers start at the same measured surface. fit and
    # consensus mutate their weights in place, so avoid reusing arrays.
    consensus.train(name,iters=9,setup=initial())
    gc.collect()
    fit(name,steps,initial())
    gc.collect()

if __name__=='__main__':
    for name in sys.argv[1:] or SETS:train(name)
