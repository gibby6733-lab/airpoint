# Per-video add-ons
Render from this folder (`export NODE_PATH=$(npm root -g)`):
- Bumper:   `PAGE=index_bumper.html QS='&case=03' OUT=/tmp/b node render.cjs`  (3 s, sound: `sfx.py` with a `stamp` scene)
- End card: `PAGE=index_endcard.html QS='&next=Case%20File%20%2304%3A%20Title' OUT=/tmp/e node render.cjs` (10 s)
The end card leaves two empty slots (left 120-880 x 260-688, right 1040-1800) for YouTube end-screen elements, which must still be added in YouTube Studio.
Final order: thumbnail card 3 s, bumper 3 s, film, end card 10 s. Then `tools/chapters.py` (lead = 6), `tools/postkit.py`, `tools/autoshorts.py`.
