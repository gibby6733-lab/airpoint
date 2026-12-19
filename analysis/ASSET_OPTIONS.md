# Phase 2: anatomy structures and source options (DRAFT, nothing downloaded)

Findings below come from web-search summaries. The official download and license pages could not be opened in this session (hosts blocked), so every license statement must be **re-checked on the official page on the day of download** and recorded in `analysis/ASSETS.md`.

## Structures needed and detail level

| Structure | Beats | Detail needed | Plan |
|---|---|---|---|
| Body silhouette (translucent torso, arm, hand, leg) | 0, 1, 5, 6 | Smooth outer shape, no skin detail | Mesh from atlas if available, else built in code |
| Brain | 0, 1, 2, 5, 8 | Surface folds visible, cerebrum, cerebellum, brainstem | **Atlas mesh preferred** (hard to build credibly in code) |
| Spinal cord with spinal nerve roots | 1, 5, 6 | Cord, roots, a cross-section with grey and white matter | Atlas mesh if present; cross-section built in code |
| Peripheral nerve trunks (arm, leg) | 0, 1, 5 | Simplified branching tubes | **Built in code** (curve tubes, disclosed as simplified) |
| Neuron (dendrites, cell body, axon, myelin segments, nodes, terminal) | 2, 3 | Stylised, clearly illustrative | **Built in code** (procedural) |
| Synapse (terminal, vesicles, cleft, receptors) | 4 | Stylised, gap enlarged and labelled | **Built in code** |
| Heart and gut (as autonomic targets) | 7 | Recognisable simple shapes | Atlas mesh if present, else simplified in code |
| Hand and fingertip, warm cup | 6 | Simple, no skin injury | Built in code or atlas hand |

## Source options

| Source | License (per search results, to re-verify) | Attribution | Size | Fit |
|---|---|---|---|---|
| **BodyParts3D** (DBCLS) | Current official page reportedly **CC BY 4.0**; older releases CC BY-SA 2.1 Japan. The two differ in share-alike. Which applies depends on the release downloaded | Required: "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International" (wording to be copied from the official page) | OBJ, 99% polygon-reduced: IS-A tree about **136 MB**; PART-OF tree about **62 MB** | Whole-body anatomy including nervous-system parts. Meshes are low-poly (reduced), so close-ups need smoothing or must stay stylised |
| **HuBMAP Human Reference Atlas 3D objects** | **CC BY 4.0** for the reference-object library per its page. The Allen-derived brain may carry a separate term and needs a check | Required (credit HuBMAP / HRA and the brain's origin) | Not confirmed; GLB format | Organ-level objects (brain, heart, others). A spinal cord object was **not** confirmed |
| NIH 3D | Per-model licenses vary | Per model | Per model | Not planned unless the two above miss a structure |

Not recommended: any model with an unclear or non-commercial license, stock footage or AI-generated meshes.

## What I'd build in code regardless

Neuron, synapse, vesicles, peripheral nerve trunks, spinal cross-section, hand, cup, glows and pulses. Code-built parts have no third-party license, which keeps the credit short.

## Risks to the plan

- **Network:** BodyParts3D and HRA hosts are blocked in this session; I need them allowed to read the license pages and download.
- **Mesh quality:** 99% reduced meshes will look faceted close up. Mitigation: keep the brain at moderate distance, subdivide and smooth, show it translucent; the neuron macro is code-built.
- **License mixing:** BodyParts3D and HRA are different licenses; each asset is credited separately and none is placed under any other license.
- **Size:** BodyParts3D PART-OF (about 62 MB) is over the 50 MB confirm-first limit, so it needs your explicit yes.
