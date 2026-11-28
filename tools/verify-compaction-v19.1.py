"""Executable SQLite projection transaction tests; no LLM semantic-quality claim."""
import sqlite3
import tempfile
import threading
import unittest
from pathlib import Path

SCHEMA = '''
CREATE TABLE sessions(id TEXT PRIMARY KEY, source_revision INTEGER, last_seq INTEGER, projection_revision INTEGER);
CREATE TABLE session_events(session_id TEXT, seq INTEGER, kind TEXT, payload TEXT, PRIMARY KEY(session_id,seq));
CREATE TABLE context_views(session_id TEXT PRIMARY KEY, covered_seq INTEGER CHECK(covered_seq>=0), source_revision INTEGER, summary TEXT NOT NULL);
CREATE TABLE compaction_jobs(id TEXT PRIMARY KEY, session_id TEXT, state TEXT);
INSERT INTO sessions VALUES('s',4,4,0);
INSERT INTO compaction_jobs VALUES('a','s','pending'),('b','s','pending');
'''

def commit_candidate(path, job, source=4, projection=0, last=4, covered=3, summary='candidate'):
    db = sqlite3.connect(path, timeout=5)
    try:
        db.execute('BEGIN IMMEDIATE')
        changed = db.execute('''UPDATE sessions SET projection_revision=projection_revision+1
         WHERE id='s' AND source_revision=? AND projection_revision=? AND last_seq=?
         AND ? >= 0 AND ? <= last_seq''', (source, projection, last, covered, covered)).rowcount
        if changed != 1:
            db.rollback()
            return False
        changed = db.execute('''INSERT INTO context_views VALUES('s',?,?,?)
         ON CONFLICT(session_id) DO UPDATE SET covered_seq=excluded.covered_seq,
         source_revision=excluded.source_revision,summary=excluded.summary
         WHERE context_views.covered_seq<=excluded.covered_seq''', (covered, source, summary)).rowcount
        if changed != 1:
            db.rollback()
            return False
        if db.execute("UPDATE compaction_jobs SET state='completed' WHERE id=? AND session_id='s' AND state='pending'",(job,)).rowcount != 1:
            db.rollback()
            return False
        db.commit()
        return True
    except sqlite3.DatabaseError:
        db.rollback()
        return False
    finally:
        db.close()

class CompactionTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = str(Path(self.tmp.name)/'session.db')
        with sqlite3.connect(self.path) as db: db.executescript(SCHEMA)
    def tearDown(self): self.tmp.cleanup()
    def read(self, query):
        with sqlite3.connect(self.path) as db: return db.execute(query).fetchall()
    def test_two_workers_only_one_commit(self):
        gate=threading.Barrier(2); results=[]
        def run(job):
            gate.wait(); results.append(commit_candidate(self.path,job))
        ts=[threading.Thread(target=run,args=(job,)) for job in ['a','b']]
        for t in ts:t.start()
        for t in ts:t.join()
        self.assertEqual(sorted(results),[False,True])
        self.assertEqual(self.read('SELECT count(*) FROM context_views'),[(1,)])
        self.assertEqual(self.read("SELECT count(*) FROM compaction_jobs WHERE state='completed'"),[(1,)])
    def test_new_message_rejects_old_snapshot(self):
        with sqlite3.connect(self.path) as db:
            db.execute("INSERT INTO session_events VALUES('s',5,'user','correction')")
            db.execute("UPDATE sessions SET source_revision=5,last_seq=5 WHERE id='s'")
        self.assertFalse(commit_candidate(self.path,'a'))
        self.assertEqual(self.read('SELECT payload FROM session_events'),[('correction',)])
        self.assertEqual(self.read('SELECT count(*) FROM context_views'),[(0,)])
    def test_insert_failure_rolls_back_revision(self):
        self.assertFalse(commit_candidate(self.path,'a',summary=None))
        self.assertEqual(self.read('SELECT projection_revision FROM sessions'),[(0,)])
        self.assertEqual(self.read("SELECT state FROM compaction_jobs WHERE id='a'"),[('pending',)])
    def test_invalid_job_rolls_back_projection(self):
        self.assertFalse(commit_candidate(self.path,'not-a-job'))
        self.assertEqual(self.read('SELECT projection_revision FROM sessions'),[(0,)])
        self.assertEqual(self.read('SELECT count(*) FROM context_views'),[(0,)])
    def test_coverage_cannot_go_backwards(self):
        self.assertTrue(commit_candidate(self.path,'a',covered=3))
        self.assertFalse(commit_candidate(self.path,'b',projection=1,covered=2))
        self.assertEqual(self.read('SELECT covered_seq FROM context_views'),[(3,)])
    def test_coverage_cannot_go_beyond_source(self):
        self.assertFalse(commit_candidate(self.path,'a',covered=5))
        self.assertFalse(commit_candidate(self.path,'a',covered=-1))
        self.assertEqual(self.read('SELECT projection_revision FROM sessions'),[(0,)])
    def test_summary_and_tail_share_one_snapshot(self):
        with sqlite3.connect(self.path) as db:
            db.execute("INSERT INTO session_events VALUES('s',4,'user','keep tail')")
        self.assertTrue(commit_candidate(self.path,'a'))
        with sqlite3.connect(self.path) as db:
            db.execute('BEGIN')
            summary,covered=db.execute("SELECT summary,covered_seq FROM context_views WHERE session_id='s'").fetchone()
            tail=db.execute("SELECT payload FROM session_events WHERE session_id='s' AND seq>? ORDER BY seq",(covered,)).fetchall()
        self.assertEqual((summary,tail),('candidate',[('keep tail',)]))

if __name__=='__main__': unittest.main(verbosity=2)
