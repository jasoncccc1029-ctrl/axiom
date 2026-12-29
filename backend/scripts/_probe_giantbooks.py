# -*- coding: utf-8 -*-
import re, sys, urllib.request
sys.stdout.reconfigure(encoding="utf-8")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0 Safari/537.36",
      "Accept": "text/html"}
url = "https://www.giantbooks.com.tw/"
req = urllib.request.Request(url, headers=UA)
with urllib.request.urlopen(req, timeout=20) as r:
    html = r.read().decode("utf-8", "ignore")
print("len", len(html))
links = re.findall(r'href=["\']([^"\']+\.html)["\']', html)
for l in sorted(set(links)):
    if "product" in l or l.count("/") <= 3:
        print(l)
