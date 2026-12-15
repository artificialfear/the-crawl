#!/usr/bin/env python3
"""Build the GitHub Pages site from crawl.html (the single source).
Usage: build.py OUTDIR [--emu]   --emu points the app at local Firebase emulators (tests only)."""
import sys,os,shutil,json,hashlib
SRC=os.environ.get("CRAWL_SRC") or os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","crawl.html")
APP_DIR=os.path.join(os.path.dirname(os.path.abspath(__file__)),"..","app")
HERE=os.path.dirname(os.path.abspath(__file__))
FBV=os.environ.get("CRAWL_FBV","")  # firebase npm package dir; if missing, the vendor/ copies already in the output are kept
out=sys.argv[1];emu="--emu" in sys.argv
os.makedirs(out+"/vendor",exist_ok=True)
for f in ["firebase-app-compat.js","firebase-auth-compat.js","firebase-firestore-compat.js"]:
    if FBV and os.path.exists(f"{FBV}/{f}"):shutil.copy(f"{FBV}/{f}",f"{out}/vendor/{f}")
for f in ["manifest.webmanifest","icon-192.png","icon-512.png","sw.js","firestore.rules","README.md"]:
    if os.path.exists(f"{HERE}/{f}"):shutil.copy(f"{HERE}/{f}",f"{out}/{f}")
if os.path.isdir(f"{HERE}/sfx"):
    os.makedirs(f"{out}/sfx",exist_ok=True)
    for f in os.listdir(f"{HERE}/sfx"):shutil.copy(f"{HERE}/sfx/{f}",f"{out}/sfx/{f}")
if os.path.isdir(f"{HERE}/vo"):
    os.makedirs(f"{out}/vo",exist_ok=True)
    for f in os.listdir(f"{HERE}/vo"):
        if not f.startswith("."):shutil.copy(f"{HERE}/vo/{f}",f"{out}/vo/{f}")
if not os.path.exists(f"{out}/firebase-config.js"):
    shutil.copy(f"{HERE}/firebase-config.js",f"{out}/firebase-config.js")
# Since v3.31.0 the app lives in parts under src/app (ORDER lists them); they are joined with newlines, in order,
# into the one page. CRAWL_SRC (a single file) still wins when set.
if not os.environ.get("CRAWL_SRC") and os.path.exists(os.path.join(APP_DIR,"ORDER")):
    app="\n".join(open(os.path.join(APP_DIR,n)).read() for n in open(os.path.join(APP_DIR,"ORDER")).read().split() if n)
else:
    app=open(SRC).read()
ver=hashlib.sha1(app.encode()).hexdigest()[:10]
# Smaller download (v3.31.0): when tools/build has esbuild installed (cd tools/build && npm ci), the stylesheet and
# the main script are minified: whitespace and syntax only, never names, so the app (and the tests' __ev) behave the
# same. CRAWL_NOMIN=1 skips it. Without esbuild the page ships as written.
def _minify(app):
    import subprocess
    esb=os.path.join(HERE,"..","..","tools","build","node_modules",".bin","esbuild")
    if os.environ.get("CRAWL_NOMIN") or not os.path.exists(esb):return app
    def run(code,loader):
        r=subprocess.run([esb,f"--loader={loader}","--minify-whitespace","--minify-syntax","--charset=utf8","--log-level=error"],input=code.encode(),capture_output=True)
        if r.returncode:raise SystemExit("minify failed: "+r.stderr.decode()[:400])
        return r.stdout.decode().rstrip("\n")
    a=app.index("<style>")+7;b=app.index("</style>",a);app=app[:a]+run(app[a:b],"css")+app[b:]
    a=app.rindex("<script>")+8;b=app.rindex("</script>");return app[:a]+run(app[a:b],"js")+app[b:]
app=_minify(app)
import re
m=re.search(r'const CHANGELOG=\[\s*\{v:"([^"]+)",d:"([^"]+)",t:"([^"]+)"',app)
sfx=sorted(f for f in os.listdir(f"{out}/sfx") if f.endswith(".mp3")) if os.path.isdir(f"{out}/sfx") else []
json.dump({"build":ver,"v":m.group(1) if m else None,"t":m.group(3) if m else None,"sfx":sfx},open(f"{out}/version.json","w"))
emu_js='<script>window.CRAWL_EMU={auth:"http://127.0.0.1:9099",host:"127.0.0.1",port:8080};</script>' if emu else ""
head=f'''<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover,interactive-widget=resizes-content">
<meta name="theme-color" content="#0b0713">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="The Crawl">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-192.png">
<style>body{{margin:0}}</style>
<script src="vendor/firebase-app-compat.js"></script>
<script src="vendor/firebase-auth-compat.js"></script>
<script src="vendor/firebase-firestore-compat.js"></script>
<script src="firebase-config.js?v={ver}"></script>
<script>window.CRAWL_BUILD="{ver}";</script>
{emu_js}
<script>if("serviceWorker" in navigator&&location.protocol==="https:")addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{{}}));</script>
</head><body>
'''
open(f"{out}/index.html","w").write(head+app+"\n</body></html>\n")
print("built",out,ver)
