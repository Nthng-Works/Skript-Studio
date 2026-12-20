import unittest
from controller import validate

class ValidationInput(unittest.TestCase):
    def test_core_does_not_add_optional_plugins(self):
        self.assertEqual(validate({'files':[{'name':'main.sk','source':'on join:\n    stop'}]})['addons'],[])
    def test_selected_addons_only(self):
        self.assertEqual(validate({'files':[{'name':'main.sk','source':''}],'addons':['SkBee']})['addons'],['SkBee'])
    def test_reject_unsafe_and_oversized_input(self):
        for data in [{'files':[]},{'files':[{'name':'../main.sk','source':''}]},{'files':[{'name':'a.sk','source':''},{'name':'A.sk','source':''}]},{'files':[{'name':'a.sk','source':'x'*100001}]},{'files':[{'name':'a.sk','source':''}],'addons':['OtherPlugin']},{'files':[{'name':'a.sk','source':None}]}]:
            with self.subTest(data=str(data)[:80]):
                with self.assertRaises((ValueError,TypeError)): validate(data)

if __name__ == '__main__': unittest.main()
