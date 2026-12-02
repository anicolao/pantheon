"""Small statistical-gate tests; no simulator or training dependencies."""
import json,math,statistics,tempfile,unittest
from pathlib import Path
from plateau_league import adjusted_gate,matrix_summary
class PromotionGateTests(unittest.TestCase):
 def sample(self,positive):
  before=[];after=[]
  for block in range(1792):
   for seat in range(2):
    row=dict(seed=f'test:{block*2+seat}',gameSeed=f'game:{block}',first=seat==0,opponentLeader='thaleia',block=block,share=.5)
    before.append(row);after.append({**row,'share':1. if block<positive else 0.})
  return before,after
 def gate(self,before,after):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d);(p/'result.json').write_text(json.dumps({'selected':'ppo-1'}));(p/'incumbent-confirm.json').write_text(json.dumps(before));(p/'ppo-1-confirm.json').write_text(json.dumps(after))
   return adjusted_gate(p)
 def test_rejects_gain_that_passes_only_uncorrected_95(self):
  a,b=self.sample(941);values=[b[i]['share']-a[i]['share'] for i in range(0,3584,2)]
  self.assertGreater(statistics.mean(values)-1.96*statistics.stdev(values)/math.sqrt(1792),0)
  self.assertFalse(self.gate(a,b)['accepted'])
 def test_accepts_gain_above_family_corrected_threshold(self):
  a,b=self.sample(1000);r=self.gate(a,b)
  self.assertTrue(r['accepted']);self.assertGreater(r['simultaneous95'][0],0)
 def test_rejects_mismatched_confirmation_identity(self):
  a,b=self.sample(1000);b[0]['gameSeed']='different'
  with self.assertRaises(AssertionError):self.gate(a,b)
 def test_stalemate_is_not_credited_as_opponent_win(self):
  with tempfile.TemporaryDirectory() as d:
   root=Path(d)
   for a in range(8):
    for b in range(a+1,8):
     folder=root/f'{a}--{b}';folder.mkdir()
     (folder/'results.json').write_text(json.dumps([dict(share=0,opponentShare=0,stalemate=True,replayVerified=True),dict(share=1,replayVerified=True)]))
   matrix=matrix_summary(root)
   self.assertEqual(matrix['0']['1'],.5);self.assertEqual(matrix['1']['0'],0)
if __name__=='__main__':unittest.main()
