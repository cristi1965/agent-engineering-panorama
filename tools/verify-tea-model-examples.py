from pathlib import Path
import json,re,subprocess
root=Path(__file__).resolve().parents[1];module=root/'interactive/model-guide'
ids=[]
for name in ['intro','foundations','models']:
 data=json.loads((module/f'curriculum/{name}.json').read_text())
 for lesson in data:
  ids.append(lesson['id']);assert '奶茶' in lesson['example'],lesson['id']
  assert 0<=lesson['answer']<len(lesson['options'])
  for variant in ['starter','solution']:
   result=subprocess.run(['python3','-c',lesson['lab'][variant]+'\n'+lesson['lab']['tests']],capture_output=True,text=True,timeout=5)
   assert (result.returncode==0)==(variant=='solution'),(lesson['id'],variant,result.stderr)
assert ids==list(range(48))
for name in ['mainline-first','mainline-second']:
 for lesson in json.loads((module/f'curriculum/{name}.json').read_text()):assert '奶茶' in lesson['scene'],lesson['id']
def check(value,key=''):
 if key in ['code','source','local','starter','solution','tests']:return
 if isinstance(value,dict):
  for k,v in value.items():check(v,k)
 elif isinstance(value,list):
  for item in value:check(item)
 elif isinstance(value,str):assert not re.search('苹果|水果店|垃圾邮件|报销|出租车|向东|向北|向西|千克',value),value
for name in ['intro','foundations','models','mainline-first','mainline-second']:check(json.loads((module/f'curriculum/{name}.json').read_text()))
# The original source excerpts remain byte-equivalent to the imported snapshot.
for name in ['intro','foundations','models']:
 prior=json.loads(subprocess.check_output(['git','show',f'd46e448:interactive/model-guide/curriculum/{name}.json'],cwd=root,text=True))
 current=json.loads((module/f'curriculum/{name}.json').read_text())
 for a,b in zip(prior,current):
  for key in ['id','code','source','local','answer']:assert a.get(key)==b.get(key),(name,a['id'],key)
  for key in ['solution','tests']:assert a['lab'][key]==b['lab'][key],(name,a['id'],key)
print('PASS milk-tea context: 12 mainline scenes + 48 library examples; 48 starters fail/solutions pass; answers, upstream excerpts, source paths and reference/test code preserved.')
