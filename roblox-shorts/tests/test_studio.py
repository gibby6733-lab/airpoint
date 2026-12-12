import json, subprocess, sys, tempfile, unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import studio


def make_video(path, w, h, secs, vol=2.4, audio=True):
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"color=c=blue:s={w}x{h}:d={secs}:r=10"]
    if audio:
        cmd += ["-f", "lavfi", "-i", f"sine=frequency=440:duration={secs}", "-af", f"volume={vol}", "-c:a", "aac", "-shortest"]
    cmd += ["-c:v", "libx264", "-pix_fmt", "yuv420p", str(path)]
    subprocess.run(cmd, check=True)


class IdeaTests(unittest.TestCase):
    def test_seed_ideas_valid(self):
        rows = studio.read_csv(studio.ROOT / "data/ideas.csv")
        self.assertGreaterEqual(len(rows), 30)
        self.assertEqual(len({r["id"] for r in rows}), len(rows))  # unique ids
        for c in studio.CATEGORIES:
            self.assertGreaterEqual(sum(r["category"] == c for r in rows), 10)
        for r in rows:
            self.assertTrue(0 < studio.idea_score(r) <= 100)

    def test_scoring_discriminates(self):
        sc = sorted(studio.idea_score(r) for r in studio.read_csv(studio.ROOT / "data/ideas.csv"))
        self.assertGreaterEqual(sc[-1] - sc[0], 25)
        self.assertLessEqual(sum(x >= studio.GREENLIGHT for x in sc), 18)  # greenlight must be selective

    def test_score_extremes(self):
        best = dict(hook_strength=5, viral=5, entertainment=5, retention=5, difficulty=1)
        worst = dict(hook_strength=1, viral=1, entertainment=1, retention=1, difficulty=5)
        self.assertEqual(studio.idea_score(best), 100.0)
        self.assertEqual(studio.idea_score(worst), 20.0)

    def test_repetition_detected(self):
        a = {"id": "x", "title": "Rich girl laughs at poor kid shoes", "hook": "rich girl laughs at shoes"}
        b = {"id": "y", "title": "Rich girl laughs at poor kid shoes again", "hook": "rich girl laughs at shoes"}
        c = {"id": "z", "title": "Bobo takes advice from chicken", "hook": "chicken advice"}
        self.assertTrue(studio.similar_ideas(b, [a, c]))
        self.assertFalse(studio.similar_ideas(c, [a]))

    def test_seed_ideas_not_repetitive(self):
        rows = studio.read_csv(studio.ROOT / "data/ideas.csv")
        for r in rows:
            self.assertEqual(studio.similar_ideas(r, rows), [], r["id"])


def perf(cat, n, views, ret=0.8, shares=10, subs=5):
    return [dict(video_id=f"{cat}{i}", category=cat, title="t", publish_date=f"2026-01-0{i + 1}", views=views, avg_view_duration_s=ret * 30,
                 duration_s=30, viewed_pct=70, likes=100, comments=10, shares=shares, subs_gained=subs, hook_type="h", character="") for i in range(n)]


class AnalyticsTests(unittest.TestCase):
    def test_one_video_never_decides(self):
        rows = perf("school", 1, 1_000_000) + perf("richpoor", 5, 1000) + perf("funny", 5, 1000)
        mix, enough = studio.allocation(studio.category_stats(rows))
        self.assertFalse(enough)
        self.assertTrue(all(abs(p - 1 / 3) < 0.01 for p in mix.values()))

    def test_floor_and_sum(self):
        rows = perf("school", 4, 100000, 0.95, 50, 40) + perf("richpoor", 4, 10, 0.1, 0, 0) + perf("funny", 4, 5000, 0.5, 5, 2)
        mix, enough = studio.allocation(studio.category_stats(rows))
        self.assertTrue(enough)
        self.assertAlmostEqual(sum(mix.values()), 1.0, places=2)
        self.assertGreaterEqual(min(mix.values()), studio.CATEGORY_FLOOR - 1e-9)
        self.assertEqual(max(mix, key=mix.get), "school")

    def test_empty_category_handled(self):
        st = studio.category_stats(perf("school", 3, 100))
        self.assertEqual(st["funny"]["n"], 0)
        studio.allocation(st)


class WorkflowTests(unittest.TestCase):
    def test_dashboard_builds(self):
        html = studio.build_dashboard()
        self.assertIn("Roblox School Stories", html)
        self.assertIn("Idea library", html)

    def test_qc_automated(self):
        with tempfile.TemporaryDirectory() as t:
            good, small, mute = Path(t, "g.mp4"), Path(t, "s.mp4"), Path(t, "m.mp4")
            make_video(good, 1080, 1920, 25)
            make_video(small, 540, 960, 25)
            make_video(mute, 1080, 1920, 25, audio=False)
            res = {n: ok for n, ok, _ in studio.auto_checks(good)}
            self.assertTrue(res["loudness -16..-12 LUFS"])
            self.assertTrue(res["resolution>=1080x1920"] and res["aspect_9:16"] and res["duration_20-60s"] and res["audio_stream"])
            long_ = Path(t, "l.mp4"); make_video(long_, 1080, 1920, 90)
            self.assertFalse(dict((n, ok) for n, ok, _ in studio.auto_checks(long_, "short"))["duration_20-60s"])
            self.assertTrue(dict((n, ok) for n, ok, _ in studio.auto_checks(long_, "story"))["duration_60-180s"])
            self.assertFalse({n: ok for n, ok, _ in studio.auto_checks(small)}["resolution>=1080x1920"])
            self.assertFalse({n: ok for n, ok, _ in studio.auto_checks(mute)}["audio_stream"])

    def test_qc_blocks_without_manual_signoff(self):
        with tempfile.TemporaryDirectory() as t:
            v = Path(t, "g.mp4")
            make_video(v, 1080, 1920, 25)
            ep = studio.ROOT / "episodes" / "ZZ-TEST"
            try:
                studio.main(["new", "ZZ-TEST", "--category", "funny", "--title", "x"])
                self.assertEqual(studio.main(["qc", "ZZ-TEST", "--file", str(v)]), 1)  # manual items open
                (ep / "qc.json").write_text(json.dumps({k: True for k in studio.MANUAL_QC}))
                self.assertTrue(all(ok for _, ok, _ in studio.auto_checks(v)))
                self.assertEqual(studio.main(["qc", "ZZ-TEST", "--file", str(v)]), 0)
                self.assertEqual(json.loads((ep / "meta.json").read_text())["status"], "approved")
            finally:
                import shutil
                shutil.rmtree(ep, ignore_errors=True)


if __name__ == "__main__":
    unittest.main()
