#!/usr/bin/env python3
"""Split monolithic interactive/data/book.json into:
  - interactive/data/book-index.json (<300 KB): navigation, metadata, fast search index
  - interactive/data/harness-integration.json: Q&A radar deep-link mapping (lazy-loaded)
  - interactive/data/chapters/<chapter-id>.json: full chapter + supplements chunks (lazy-loaded)
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BOOK_PATH = ROOT / "interactive" / "data" / "book.json"
INDEX_PATH = ROOT / "interactive" / "data" / "book-index.json"
HARNESS_PATH = ROOT / "interactive" / "data" / "harness-integration.json"
CHAPTERS_DIR = ROOT / "interactive" / "data" / "chapters"


def compact_unit_skeleton(unit, parent_chapter_id):
    keep_keys = [
        "id", "kind", "number", "title", "shortTitle", "kicker", "goal",
        "volume", "learning", "labStage", "sqlTopicNumber", "sqlTopicID",
        "sqlVideoPart", "agentModule", "agentWeeklyItems", "devAgent",
        "navigationModule", "businessScenario",
    ]
    skel = {k: unit[k] for k in keep_keys if k in unit}
    skel["_chapterId"] = parent_chapter_id
    skel["_partial"] = True
    if unit.get("projectLab"):
        skel["projectLab"] = {"id": unit["projectLab"].get("id")}
    if unit.get("projectExercise"):
        skel["projectExercise"] = True
    if unit.get("sqlLesson"):
        skel["sqlLesson"] = True

    ea = unit.get("engineeringArticle")
    if isinstance(ea, dict):
        skel["engineeringArticle"] = {
            "title": ea.get("title", ""),
            "lead": (ea.get("lead") or "")[:90],
            "sections": [
                {"title": s.get("title", ""), "anchor": s.get("anchor", "")}
                for s in (ea.get("sections") or [])
            ],
            "verification": [],
        }
    if unit.get("glossary"):
        skel["glossary"] = [
            {"term": g.get("term", "")} if isinstance(g, dict) else g
            for g in unit["glossary"][:10]
        ]
    if unit.get("interviewSummary"):
        iv = unit["interviewSummary"]
        skel["interviewSummary"] = {
            "questions": [
                {"question": q.get("question", "")}
                for q in (iv.get("questions") or [])[:6]
            ],
        }
    return skel


def main():
    with BOOK_PATH.open("r", encoding="utf-8") as f:
        book = json.load(f)

    CHAPTERS_DIR.mkdir(parents=True, exist_ok=True)
    for old in CHAPTERS_DIR.glob("*.json"):
        old.unlink()

    if "harnessIntegration" in book:
        with HARNESS_PATH.open("w", encoding="utf-8") as hf:
            json.dump(book["harnessIntegration"], hf, ensure_ascii=False, separators=(",", ":"))

    index_data = {}
    for k, v in book.items():
        if k in ("chapters", "diagramAudit", "harnessIntegration"):
            continue
        if k == "avatars" and isinstance(v, dict):
            index_data[k] = {
                name: (path[:-4] + ".webp" if path.endswith(".png") else path)
                for name, path in v.items()
            }
        else:
            index_data[k] = v

    compact_chapters = []
    for ch in book["chapters"]:
        cid = ch["id"]
        with (CHAPTERS_DIR / f"{cid}.json").open("w", encoding="utf-8") as cf:
            json.dump(ch, cf, ensure_ascii=False, separators=(",", ":"))

        ch_skel = compact_unit_skeleton(ch, cid)
        ch_skel["supplements"] = [
            compact_unit_skeleton(sup, cid) for sup in (ch.get("supplements") or [])
        ]
        compact_chapters.append(ch_skel)

    index_data["chapters"] = compact_chapters
    with INDEX_PATH.open("w", encoding="utf-8") as out:
        json.dump(index_data, out, ensure_ascii=False, separators=(",", ":"))

    orig_kb = BOOK_PATH.stat().st_size / 1024
    idx_kb = INDEX_PATH.stat().st_size / 1024
    h_kb = HARNESS_PATH.stat().st_size / 1024 if HARNESS_PATH.exists() else 0
    chunk_sizes = [p.stat().st_size / 1024 for p in CHAPTERS_DIR.glob("*.json")]
    print(f"Original book.json: {orig_kb:.1f} KB")
    print(f"New book-index.json: {idx_kb:.1f} KB ({idx_kb/orig_kb*100:.1f}% of original)")
    print(f"Lazy harness-integration.json: {h_kb:.1f} KB")
    print(f"Chapter chunks ({len(chunk_sizes)}): avg={sum(chunk_sizes)/len(chunk_sizes):.1f} KB, max={max(chunk_sizes):.1f} KB")


if __name__ == "__main__":
    main()
