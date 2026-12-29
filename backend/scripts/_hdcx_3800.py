# -*- coding: utf-8 -*-
import re, sys, urllib.request
sys.stdout.reconfigure(encoding="utf-8")
UA={"User-Agent":"Mozilla/5.0"}
req=urllib.request.Request("https://www.giantbooks.com.tw/hdcx.html", headers=UA)
html=urllib.request.urlopen(req,timeout=20).read().decode("utf-8","ignore")
i=html.find("3800")
print("count 3800", html.count("3800"))
while i>=0:
    print(html[max(0,i-160):i+220].replace("\n"," ")[:380])
    print("---")
    i=html.find("3800", i+1)
