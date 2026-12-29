"""高義大叔 116/115 書單裡、目錄還沒有的學測總複習／題本。

出版社來自 giantbooks.com.tw / yidubooks.com.tw 商品頁，不杜撰。
封面圖另抓到 frontend/public/covers。
"""

GAOYI_BOOKS: tuple[dict[str, object], ...] = (
    {"seed_key": "shp-901", "subject": "國文", "title": "搶分祕笈 圖像筆記A++", "publisher": "龍騰", "stage": "總複習", "guide_order": 901, "blurb": "用圖整理課文重點，每課有混合題，含古文 15 篇。"},
    {"seed_key": "shp-902", "subject": "國文", "title": "古今悅讀一百", "publisher": "龍騰", "stage": "題本", "guide_order": 902, "blurb": "國文閱讀題本，古今對讀，附解答本。"},
    {"seed_key": "shp-903", "subject": "國文", "title": "F15 素養閱讀全面升級", "publisher": "龍騰", "stage": "題本", "guide_order": 903, "blurb": "從古文 15 篇延伸的閱讀題，五種題型都有，混合題有影音。"},
    {"seed_key": "shp-904", "subject": "國文", "title": "閱寫悅有感", "publisher": "龍騰", "stage": "題本", "guide_order": 904, "blurb": "閱讀加一點國寫，買書有國寫 AI 批閱。"},
    {"seed_key": "shp-905", "subject": "國文", "title": "閱讀的起點", "publisher": "晟景", "stage": "題本", "guide_order": 905, "blurb": "依議題收閱讀與混合題，題目偏難、份量較重。"},
    {"seed_key": "shp-906", "subject": "國文", "title": "神拿滿級分 國文學測總複習", "publisher": "三民", "stage": "總複習", "guide_order": 906, "blurb": "跨冊主題分類的國文總複習，不照課本順序。"},
    {"seed_key": "shp-907", "subject": "國文", "title": "獵模騎士 學測模考題本 國文", "publisher": "南一", "stage": "題本", "guide_order": 907, "blurb": "學測模考題本，回數多，各補習班老師命題。"},
    {"seed_key": "shp-908", "subject": "英文", "title": "克漏字開外掛", "publisher": "龍騰", "stage": "題本", "guide_order": 908, "blurb": "克漏字由易到難，綜合測驗、文意選填、篇章結構都有。"},
    {"seed_key": "shp-909", "subject": "英文", "title": "大模神 學測全真模擬題本 英文", "publisher": "翰林", "stage": "題本", "guide_order": 909, "blurb": "翰林的全真模擬題本，六回，附答題本和解答。"},
    {"seed_key": "shp-910", "subject": "數學A", "title": "大模神 學測全真模擬題本 數學（數A＋數B）", "publisher": "翰林", "stage": "題本", "guide_order": 910, "blurb": "一本收數 A 六回、數 B 兩回，混合題有影音。"},
    {"seed_key": "shp-911", "subject": "數學B", "title": "超模 數學B學測全真模擬題本", "publisher": "龍騰", "stage": "題本", "guide_order": 911, "blurb": "數學 B 的全真模擬，八回，附答題本。"},
    {"seed_key": "shp-912", "subject": "自然", "title": "大模神 學測全真模擬題本 自然", "publisher": "翰林", "stage": "題本", "guide_order": 912, "blurb": "自然科六回全真模擬，混合題有影音。"},
    {"seed_key": "shp-913", "subject": "自然", "title": "獵模騎士 學測模考題本 自然", "publisher": "南一", "stage": "題本", "guide_order": 913, "blurb": "先分科再合科的模考題本，另送線上模考。"},
    {"seed_key": "shp-914", "subject": "社會", "title": "獵模騎士 學測模考題本 社會", "publisher": "南一", "stage": "題本", "guide_order": 914, "blurb": "社會科模考題本，回數多，搭配模考範圍。"},
    {"seed_key": "shp-915", "subject": "社會", "title": "大模神 學測全真模擬題本 社會", "publisher": "翰林", "stage": "題本", "guide_order": 915, "blurb": "社會科六回全真模擬，長文題較多。"},
    {"seed_key": "shp-916", "subject": "社會", "title": "超好學 歷史學測複習講義", "publisher": "翰林", "stage": "總複習", "guide_order": 916, "blurb": "翰林的輕量複習講義，圖文整頁、讀完就有對應題。"},
    {"seed_key": "shp-917", "subject": "社會", "title": "超好學 地理學測複習講義", "publisher": "翰林", "stage": "總複習", "guide_order": 917, "blurb": "翰林的輕量複習講義，重點精簡，適合時間少時先求有。"},
    {"seed_key": "shp-918", "subject": "國文", "title": "搶救國文大作戰", "publisher": "龍騰", "stage": "總複習", "guide_order": 918, "blurb": "國學常識很完整的百科型講義，份量重。"},
    {"seed_key": "shp-919", "subject": "國文", "title": "大講堂文言文15篇", "publisher": "翰林", "stage": "總複習", "guide_order": 919, "blurb": "古文 15 篇的選文複習，資料量大，附混合題。"},
    {"seed_key": "shp-920", "subject": "國文", "title": "混合閱讀應試力", "publisher": "翰林", "stage": "題本", "guide_order": 920, "blurb": "全書混合題，白話文比例高，每主題有一篇寫作。"},
    {"seed_key": "shp-921", "subject": "國文", "title": "淬鍊讀寫力", "publisher": "三民", "stage": "題本", "guide_order": 921, "blurb": "依議題收閱讀題組和一篇寫作，適合已有基礎再加深。"},
    {"seed_key": "shp-922", "subject": "英文", "title": "Read for SDGs", "publisher": "龍騰", "stage": "題本", "guide_order": 922, "blurb": "SDGs 主題英文閱讀，全彩，每篇有混合題。"},
    {"seed_key": "shp-923", "subject": "數學A", "title": "智慧型 數學A學測複習講義", "publisher": "南一", "stage": "總複習", "guide_order": 923, "blurb": "南一的數學 A 總複習，重點和範例可掃 QR 看影音。"},
    {"seed_key": "shp-924", "subject": "國文", "title": "大模神 學測全真模擬題本 國文", "publisher": "翰林", "stage": "題本", "guide_order": 924, "blurb": "翰林的國文全真模擬題本，六回。"},
)

GAOYI_COVERS: dict[str, str] = {
    "shp-901": "/covers/shp-901.jpg",
    "shp-902": "/covers/shp-902.jpg",
    "shp-903": "/covers/shp-903.jpg",
    "shp-904": "/covers/shp-904.jpg",
    "shp-905": "/covers/shp-905.jpg",
    "shp-906": "/covers/shp-906.jpg",
    "shp-907": "/covers/shp-907.jpg",
    "shp-908": "/covers/shp-908.jpg",
    "shp-909": "/covers/shp-909.jpg",
    "shp-910": "/covers/shp-910.jpg",
    "shp-911": "/covers/shp-911.jpg",
    "shp-912": "/covers/shp-912.jpg",
    "shp-913": "/covers/shp-913.jpg",
    "shp-914": "/covers/shp-914.jpg",
    "shp-915": "/covers/shp-915.jpg",
    "shp-916": "/covers/shp-916.jpg",
    "shp-917": "/covers/shp-917.jpg",
    "shp-918": "/covers/shp-918.jpg",
    "shp-919": "/covers/shp-919.jpg",
    "shp-920": "/covers/shp-920.jpg",
    "shp-921": "/covers/shp-921.jpg",
    "shp-922": "/covers/shp-922.jpg",
    "shp-923": "/covers/shp-923.jpg",
    "shp-924": "/covers/shp-924.jpg",
}
