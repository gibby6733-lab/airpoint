#!/usr/bin/env python3
"""usage: gen_story.py cfg.json   -- (re)writes the story block for cfg['story'] into src/b/main.js"""
import json,sys,re
cfg=json.load(open(sys.argv[1])); M='src/b/main.js'
T=open(M).read(); L=T.split('\n')
S=cfg['story']; A=cfg['alias']
# template = radi block, taken once from the pristine copy
tpl=open('tpl_radi_block.txt').read().split('\n')
def js(x): return json.dumps(x)
def looks(c):
    return "\n".join("      %s: %s,"%(k,v) for k,v in c['looks'].items())
blk=list(tpl)
blk[0]="  if (QP.get('story') === '%s') { const IDLE3 = [[0, 'deadpan', 'rest']]; Object.assign(LOOK, {"%S
L1=[ "      %s: %s,"%(k,v) for k,v in cfg['looks'].items()]
L1[-1]=L1[-1].rstrip(',')+' });'
blk[1:6]=L1
sk=" ".join("sk.%s = skyTex(%s);"%(k,", ".join("'%s'"%c for c in v)) for k,v in cfg['skies'].items())
blk_i=blk.index(next(l for l in blk if l.strip().startswith('sk.')))
blk[blk_i]="    "+sk
i9=blk.index(next(l for l in blk if l.strip().startswith('const SNt')))
blk[i9]="    const SNt = ["+", ".join("addN(%s.%s, '%s', '%s', '%s')"%(A,s['fn'],s['look'],s['look'],s['label']) for s in cfg['sets'])+"];"
i=blk.index(next(l for l in blk if l.strip().startswith('const NB')))
blk[i]="    const NB = %s;"%js(cfg['NB']); blk[i+1]="    const NSC = %s;"%js(cfg['NSC'])
n=len(cfg['NSC']); dflt="{ p: [0, 3, 8], l: [0, 2.4, -4], fov: 46 }"
i=blk.index(next(l for l in blk if l.strip().startswith('const NAN =')))
blk[i+1:i+3]=["      "+", ".join([dflt]*n)+" ];"]
i=blk.index(next(l for l in blk if l.strip().startswith('const NTL')))
j=blk.index(next(l for l in blk if l.strip().startswith('const nAct')))
blk[i:j]=["    const NTL = {"]+["      %s: %s,"%(k,v) for k,v in cfg['NTL'].items()]+["    };"]
j=blk.index(next(l for l in blk if l.strip().startswith('const nAct')))
k2=blk.index(next(l for l in blk if l.strip().startswith('if (k === 4 && U.skel)')))
blk[k2]="      "+cfg.get('extraAct','')
nan2=json.load(open(cfg['nan2'])) if cfg.get('nan2') else []
i=blk.index(next(l for l in blk if l.strip().startswith('const NAN2')))
blk[i]="    const NAN2 = window.__NAN2 || %s; if (NAN2) NPlan.shots.forEach((sh, n) => { if (NAN2[n]) { sh.a = NAN2[n].a; sh.b = NAN2[n].b; sh.ease = MO.E.inOutSine; sh.path = null; sh.rack = null; } });"%js(nan2)
if cfg.get('shake'): blk[i]+=" const SHK = %s; NPlan.shots.forEach((sh, n) => { if (SHK[n]) sh.shake = true; });"%js(cfg['shake'])
i=blk.index(next(l for l in blk if l.strip().startswith('const NCAP')))
blk[i]="    const NCAP = %s;"%js(json.load(open(cfg['caps'])))
i=blk.index(next(l for l in blk if l.strip().startswith('window.renderDark')))
blk[i]="    window.renderDark = (T) => mkRender(NV, %s, NCAP)(T);"%cfg['dur']
new='\n'.join(blk)
# remove an older block for same story
s0=T.find("  if (QP.get('story') === '%s') {"%S)
if s0>=0:
    e0=T.find("\n  if (QP.get('story') === ",s0+10); T=T[:s0]+T[e0+1:]
w=T.find("  if (QP.get('story') === 'wombat') {")
T=T[:w]+new+'\n'+T[w:]
imp="import * as %s from './%s';"%(A,cfg['file'])
if imp not in T: T=T.replace("import * as RB from './scenes_radi.js';","import * as RB from './scenes_radi.js';\n"+imp)
gate="&& QP.get('story') !== '%s'"%S
if gate not in T: T=T.replace("QP.get('story') !== 'radi')","QP.get('story') !== 'radi' "+gate+")",1)
for lab in cfg['labels']:
    gf=T.split("giFront = {")[1].split("}")[0]
    if "%s: "%lab not in gf: T=T.replace("giFront = {","giFront = { %s: 14.3,"%lab,1)
for lab,v in cfg['gk'].items():
    gg=T.split("const gk = ({")[1].split("}")[0]
    if "%s: "%lab not in gg: T=T.replace("const gk = ({","const gk = ({ %s: %s,"%(lab,v),1)
open(M,'w').write(T); print('ok',S)
