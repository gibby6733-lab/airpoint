#!/usr/bin/env python3
"""One copy-paste post kit per video.
usage: postkit.py kit.json chapters.txt out.md
chapters.txt = the stdout of chapters.py"""
import json, sys
k = json.load(open(sys.argv[1])); ch = open(sys.argv[2]).read().strip()
tags = ", ".join(k["tags"]); n = len(", ".join(k["tags"]))
md = f"""# POST KIT: {k['subject'].upper()} (CASE FILE #{k['case']:02d})

## 1. TITLE (pick one; first is recommended)
""" + "\n".join(f"{i+1}. {t}" for i, t in enumerate(k["titles"])) + f"""

## 2. DESCRIPTION (paste everything between the lines)
-----
{k['hook']}

{k['disclaimer']}

{ch}

{k['question']}

Sources:
""" + "\n".join(k["sources"]) + f"""

{k['credits']}

{' '.join(k['hashtags'])}
-----

## 3. TAGS (paste in the Tags box, {n} of 500 characters)
{tags}

## 4. PINNED COMMENT (post it yourself right after publishing, then pin it)
{k['pinned']}

## 5. UPLOAD CHECKLIST
- Upload the `-with-thumbnail.mp4` file (the first 3 seconds are the thumbnail card).
- Audience: not made for kids. Altered or synthetic content: YES (synthetic narration), per YouTube's disclosure rules.
- Add end-screen elements in the last 10 seconds: left slot = latest video, right slot = subscribe ({k['next']} is next).
- Playlist: World's Most Wanted.

## 6. FILES
- Video: {k['subject'].lower().replace(' ','-')}-final.mp4

## 7. NOTES FOR ME
""" + "\n".join("- " + x for x in k["notes"]) + "\n"
open(sys.argv[3], "w").write(md); print(md[:300])
