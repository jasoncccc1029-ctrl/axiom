# -*- coding: utf-8 -*-
import re, sys, urllib.request, html as htmlmod
sys.stdout.reconfigure(encoding="utf-8")
UA = {"User-Agent": "Mozilla/5.0"}
url = "https://www.giantbooks.com.tw/scfg.html"
req = urllib.request.Request(url, headers=UA)
html = urllib.request.urlopen(req, timeout=20).read().decode("utf-8", "ignore")
# print chunks around 週攻略 and 刷霸
for key in ("週攻略", "刷霸666數學", "3800", "試試come數學"):
    i = html.find(key)
    print("===", key, "idx", i)
    if i >= 0:
        print(html[max(0, i-200):i+200].replace("\n", " ")[:400])
        print()
ids = re.findall(r"product-detail-(\d+)\.html", html)
print("ids", len(set(ids)))
