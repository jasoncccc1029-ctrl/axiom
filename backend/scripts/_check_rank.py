import json
import sys
import urllib.request

sys.stdout.reconfigure(encoding="utf-8")
req = urllib.request.Request("http://127.0.0.1:8001/api/community/books")
with urllib.request.urlopen(req, timeout=20) as r:
    books = json.loads(r.read().decode())
gsat = [b for b in books if b.get("stage") != "在校"]
print("total", len(books), "gsat", len(gsat))
print("first8:")
for b in gsat[:8]:
    print(b.get("rec_label") or "-", b.get("rec_stars"), b["title"], "cover", bool(b.get("cover")))
print("has image notes", any("圖像筆記" in b["title"] for b in books))
print("avoid:")
for b in gsat:
    if b.get("rec_avoid"):
        print(" ", b["title"])
print("last3", [b["title"] for b in gsat[-3:]])
