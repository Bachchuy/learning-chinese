import unittest
from pronunciation_alignment import validate_intervals,hanzi,signal_gate,normalize_content
import numpy as np
class AlignmentTests(unittest.TestCase):
 def test_exact_order_and_intervals(self):
  rows=[{"label":"你","start":.1,"end":.3},{"label":"好","start":.35,"end":.6}]
  self.assertEqual(validate_intervals(rows,.7,"你好！"),rows)
  for expected in ("你","好你","你好好"):
   with self.assertRaises(ValueError):validate_intervals(rows,.7,expected)
 def test_bad_boundaries(self):
  for a,b in [(-.1,.2),(.3,.2),(.1,2.),(float("nan"),.4)]:
   with self.assertRaises(ValueError):validate_intervals([{"label":"你","start":a,"end":b}],.7)
  with self.assertRaises(ValueError):validate_intervals([{"label":"你","start":.1,"end":.3},{"label":"好","start":.2,"end":.4}],.7)
 def test_signal_gate(self):
  for x in [np.zeros(16000),np.ones(16000),np.full(16000,np.nan),np.ones(100)]:
   with self.assertRaises(ValueError):signal_gate(x)
  signal_gate(.1*np.sin(np.arange(16000)*.1))
 def test_hanzi(self):
  self.assertEqual(hanzi("你 好！"),"你好")
 def test_script_variants_not_homophones(self):
  self.assertEqual(normalize_content("你忙嗎？"),"你忙吗")
  self.assertEqual(normalize_content("漢語不太難"),"汉语不太难")
  self.assertNotEqual(normalize_content("媽"),normalize_content("馬"))
if __name__=="__main__":unittest.main()
