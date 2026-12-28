"""Validate the schema and IDs of newly configured courses. Empty is valid."""
import re,json,sys
from pathlib import Path
from datetime import datetime
root=Path(__file__).resolve().parents[1]/'public'
def read(p):return json.loads((root/p).read_text(encoding="utf-8"))
def require(ok,msg):
 if not ok:raise ValueError(msg)
slug=lambda x: isinstance(x,str) and re.fullmatch(r"[a-zA-Z0-9_-]+",x) and x not in ("__proto__","constructor","prototype")
subjects=read('data/subjects.json');require(isinstance(subjects,list),"subjects must be a list")
seen=set();ids=set();total=0
for s in subjects:
 sid=s['id'];require(slug(sid) and sid not in seen,f"invalid/duplicate subject {sid}");seen.add(sid)
 require(all(isinstance(s[x],str) and s[x].strip() for x in ('name','short','exam','color')),f"missing subject metadata {sid}")
 require(bool(re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}",s['exam'])),f"invalid exam time {sid}")
 datetime.fromisoformat(s['exam']);require(bool(re.fullmatch(r"#[a-fA-F0-9]{6}",s['color'])),f"color {sid}")
 tids={t['id'] for t in s['topics']};require(len(tids)==len(s['topics']) and all(slug(x) for x in tids),f"invalid/duplicate topic {sid}")
 lesson=read(f'lessons/{sid}.json');require(set(lesson)==tids,f"lessons/topics mismatch {sid}")
 for tid,L in lesson.items():
  require(isinstance(L['intro'],str) and L['secs'],f"empty lesson {sid}/{tid}")
  for sec in L['secs']:
   require(sec['h'] and sec['html'],f"empty section {sid}/{tid}")
   require(not re.search(r"<\s*(script|iframe|object|embed)\b|\bon\w+\s*=|javascript:",sec['html'],re.I),f"unsafe HTML {sid}/{tid}")
 qs=read(f'data/{sid}.json');require(isinstance(qs,list),f"questions not list {sid}")
 for q in qs:
  k=q['id'];require(slug(k) and k not in ids,f"duplicate/bad id {k}");ids.add(k)
  require(q['t'] in tids,f"unknown theme {k}")
  require(q['q'] and isinstance(q['o'],list) and 2<=len(q['o'])<=7 and len(set(q['o']))==len(q['o']) and all(q['o']),f"bad options {k}")
  require(type(q['a']) is int and 0<=q['a']<len(q['o']),f"bad answer {k}")
  require(q['d'] in (1,2,3) and q['e'] and q['src'],f"incomplete question {k}")
  require(isinstance(q['hints'],list) and len(q['hints'])==3 and all(q['hints']),f"missing hints {k}")
  if 'img' in q:
   require(bool(re.fullmatch(r'img/[a-zA-Z0-9_.-]+\.(?:jpg|jpeg|png|webp)',q['img'])) and '..' not in q['img'] and (root/q['img']).is_file(),f"missing or invalid image {k}")
  total+=1
print(f'VALID: {len(subjects)} subjects, {total} questions, {len(ids)} unique IDs.')
