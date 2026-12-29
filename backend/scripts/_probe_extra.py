# -*- coding: utf-8 -*-
import re, sys, urllib.request
sys.stdout.reconfigure(encoding="utf-8")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0"}

def fetch(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode("utf-8", "ignore")

html = fetch("https://www.giantbooks.com.tw/hdcx.html")
for key in ("3800", "社會考科"):
    i = html.find("3800")
print("hdcx 3800 idx", html.find("3800"))
m = re.search(r'title="([^"]*3800[^"]*社會[^"]*)"[^>]+href="(product-detail-\d+\.html)"', html)
print("match", m.groups() if m else None)
m2 = re.search(r'href="(product-detail-\d+\.html)"[^>]*title="([^"]*3800[^"]*社會[^"]*)"', html)
print("match2", m2.groups() if m2 else None)
# dump nearby
i = html.find("3800歷屆模擬試題彙編社會")
print("snippet", html[max(0,i-180):i+220].replace("\n"," ")[:400] if i>=0 else "no")
