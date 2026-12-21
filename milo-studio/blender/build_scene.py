"""Run inside Blender (or the bpy module):  build_scene.py -- --plan plan.json --out scene.blend [--quality medium] [--report r.json]"""
import sys, json, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from milo import util, scenebuild

def main():
    a = util.parse(); plan = json.load(open(a["plan"]))
    rep = scenebuild.build_scene(plan, a["out"], a.get("quality", "medium"))
    if a.get("report"): json.dump(rep, open(a["report"], "w"), indent=1, default=str)
    print("BUILD_OK", len(rep["warnings"]), "warnings")
    for w in rep["warnings"][:30]: print(" warn:", w)

if __name__ == "__main__": main()
