"""Reads Tables 2, 3 and 15 of the Learning to Bound arXiv paper out of `pdftotext -layout` output.
usage: python3 parse_tables.py paper_layout.txt tables.json"""
import json, re, sys
txt = open(sys.argv[1], encoding="utf8").read()
num = r"[-+]?\d+(?:\.\d+)?"
pm = rf"({num})±({num})"

# Table 15: MB, JGLP, then (cov, gap) for SMNN and UMLP at gamma 0.95, 0.99, 0.999
start = txt.index("Table 15: Calibrated upper-bound quality")
end = txt.index("Table 16:", start)
rows = []
fam_of = lambda n: ("bn" if n.startswith("BN") else "grid" if n.startswith("grid") else "seg" if n.startswith("Segm")
                    else "rus" if n.startswith("rus") else "wcsp" if n.startswith("wcsp") else "objdet" if n.startswith("Object") else "pf")
for line in txt[start:end].splitlines():
    m = re.match(rf"\s*(\S+)\s+({num})(\*?)\s+{pm}\s+{pm}\s+(.*)$", line)
    if not m: continue
    name, mpe, star = m.group(1), float(m.group(2)), m.group(3) == "*"
    mb, mbsd, jg, jgsd = map(float, m.group(4, 5, 6, 7))
    rest = re.findall(rf"({num})\s+{pm}", m.group(8))
    assert len(rest) == 6, (name, rest)
    cells = [{"cov": float(c), "gap": float(g), "sd": float(s)} for c, g, s in rest]
    gam = {}
    for gi, gname in enumerate(["0.95", "0.99", "0.999"]):
        gam[gname] = {"smnn": cells[2 * gi], "umlp": cells[2 * gi + 1]}
    rows.append({"name": name, "fam": fam_of(name), "mpe": mpe, "exact": star, "mb": [mb, mbsd], "jglp": [jg, jgsd], "g": gam})
assert len(rows) == 30, len(rows)

# Table 2: violations by family
t2 = txt[txt.index("Table 2: Path-monotonicity"):txt.index("Tightness alone does not make")]
fam2 = []
for line in t2.splitlines():
    m = re.match(r"\s*(Bayesian networks|Grids|Segmentation|Random uniform|WCSP|Object detection|Protein folding)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*$", line)
    if m: fam2.append({"family": m.group(1), "pairs": int(m.group(2)), "umlp_raw": int(m.group(3)), "umlp_cal": int(m.group(4)), "smnn_raw": int(m.group(5)), "smnn_cal": int(m.group(6))})
assert len(fam2) == 7 and sum(f["pairs"] for f in fam2) == 3000

# Table 3: anytime AOBB, 11 high-treewidth instances, SMNN and UMLP rows
t3 = txt[txt.index("Table 3: Anytime AOBB"):txt.index("6    Conclusion")]
aobb, cur = [], None
cell = r"([-+]\d\.\d+|–)"
for line in t3.splitlines():
    m = re.match(rf"\s*(SMNN|UMLP)\s+" + r"\s+".join([cell] * 6) + r"\s*$", line)
    if m:
        vals = [None if v == "–" else float(v) for v in m.groups()[1:]]
        pending = (m.group(1), vals)
        if m.group(1) == "SMNN": cur = {"smnn": vals}
        else: cur["umlp"] = vals; aobb.append(cur)
        continue
    m = re.match(r"\s*(\S+)\s+(\d+)\s*$", line)
    if m and cur is not None and "name" not in cur: cur["name"], cur["w"] = m.group(1), int(m.group(2))
assert len(aobb) == 11 and all("name" in r and "umlp" in r for r in aobb), aobb
json.dump({"bounds": rows, "paths": fam2, "aobb": aobb}, open(sys.argv[2], "w"), indent=1)
print("ok", len(rows), len(fam2), len(aobb))
