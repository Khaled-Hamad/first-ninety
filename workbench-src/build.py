"""Builds workbench/ (Manager360 inside First Ninety) from workbench-src/src.
Run `npm install` here once, then `python3 build.py`."""
import pathlib, re, shutil
root = pathlib.Path(__file__).resolve().parent
out = root.parent / "workbench"; out.mkdir(exist_ok=True)
js = "\n".join(f.read_text(encoding="utf-8") for f in sorted((root / "src").glob("*.js")))
assert not re.search("[\x00-\x08\x0b\x0e-\x1f]", js), "control character in source"
(out / "app.js").write_text(js, encoding="utf-8")
# A tap leaves :hover stuck on a touch screen, so every hover style goes behind (hover: hover); the rest of its selector list stays.
def hover(css):
    def rule(m):
        lead, sel, body = m[1], m[2], m[3]
        parts = [x.strip() for x in re.split(r",(?![^()]*\))", sel)]
        hov, rest = [x for x in parts if ":hover" in x], [x for x in parts if ":hover" not in x]
        return lead + (", ".join(rest) + " {" + body + "}\n" if rest else "") + "@media (hover: hover) { " + ", ".join(hov) + " {" + body + "} }"
    return re.sub(r"((?:\s|/\*.*?\*/)*)([^{}/;]*:hover[^{}]*)\{([^{}]*)\}", rule, css, flags=re.S)
for name, src in {"app.css": ["styles.css"], "look.css": ["font.css", "look.css", "fresh.css"]}.items():
    (out / name).write_text("".join(f if "@font-face" in f else hover(f) for f in ((root / "src" / x).read_text(encoding="utf-8") for x in src)), encoding="utf-8")
for name, path in {"jszip.js": "jszip/dist/jszip.min.js", "pptxgen.js": "pptxgenjs/dist/pptxgen.min.js", "docx.js": "docx/dist/index.iife.js"}.items():
    shutil.copy(root / "node_modules" / path, out / name)
(out / "index.html").write_text("""<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://lh3.googleusercontent.com; font-src data:; connect-src data: blob:; form-action 'none'; base-uri 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="color-scheme" content="light dark">
<title>Manager360</title>
<link rel="stylesheet" href="app.css?v=28">
<link rel="stylesheet" href="../css/app.css?v=28">
<link rel="stylesheet" href="look.css?v=28">
</head>
<body>
<div class="app" id="app">
<div class="shell">
<aside class="sidebar" id="sidebar" aria-label="Navigation"></aside>
<div class="main">
<header class="suitebar" id="suitebar"></header>
<div class="topbar" id="topbar"></div>
<div id="banner"></div>
<main class="view" id="view" tabindex="-1"><p class="muted">Loading the workbench\u2026</p></main>
</div>
</div>
</div>
<div id="modal-root"></div>
<div id="toast-root" aria-live="polite"></div>
<div class="progress" id="progress" hidden><div class="spinner"></div><span>Working\u2026</span></div>
<script src="jszip.js?v=28"></script>
<script src="pptxgen.js?v=28"></script>
<script src="docx.js?v=28"></script>
<script src="app.js?v=28"></script>
</body>
</html>
""", encoding="utf-8")
print("built", sum(f.stat().st_size for f in out.iterdir()) // 1024, "KB")
