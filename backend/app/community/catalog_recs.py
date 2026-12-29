"""高義大叔學測書單的星等／避雷（116 為主，115 補仍在印的書）。

短評是同屆頁面上的摘要，不是部落格原文。
"""

from __future__ import annotations

SRC116 = "高義大叔・116學測書單"
SRC115 = "高義大叔・115學測書單"
SRC116_URL = "https://unclegaoyi.pixnet.net/blog/posts/932894436096586382"
SRC115_URL = "https://unclegaoyi.pixnet.net/blog/posts/16184532029"


def _label(stars: float | None, avoid: bool) -> str:
    if avoid:
        return "避雷"
    if stars is None:
        return ""
    full = int(stars)
    half = stars - full >= 0.4
    return "★" * full + ("☆" if half else "")


def _rec(
    *,
    stars: float | None = None,
    avoid: bool = False,
    blurb: str,
    source: str = "116",
    order: int,
) -> dict[str, object]:
    year = 116 if source == "116" else 115
    return {
        "stars": stars,
        "avoid": avoid,
        "label": _label(stars, avoid),
        "blurb": blurb,
        "source": SRC116 if year == 116 else SRC115,
        "source_url": SRC116_URL if year == 116 else SRC115_URL,
        "year": year,
        "order": order,
    }


# 116 文中出現順序；同分時照這個排。115 補列放 200 起。
RECS: dict[str, dict[str, object]] = {
    # 國文 116
    "shp-901": _rec(stars=5, order=10, blurb="圖解課文、每課混合題，理組很常用。"),
    "shp-906": _rec(stars=3, order=20, blurb="跨冊主題複習，想從頭讀一遍再看。"),
    "shp-201": _rec(stars=4, order=30, blurb="地毯式整理，國學概念講得滿，要有時間。"),
    "shp-902": _rec(stars=5, order=40, blurb="國文閱讀口碑書，解析細、份量重。"),
    "shp-903": _rec(stars=4, order=50, blurb="古文 15 篇長出來的閱讀書，混合題有影音。"),
    "shp-904": _rec(stars=4, order=60, blurb="閱讀兼國寫，份量不多，有 AI 批閱。"),
    "shp-905": _rec(stars=4, order=70, blurb="題型雜、題目偏難，想衝滿級分再買。"),
    "shp-253": _rec(stars=5, order=80, blurb="照模考冊次出題，混合題有影音。"),
    "shp-907": _rec(stars=2, order=90, blurb="題量大，命題來源較雜，要買就早買。"),
    "shp-258": _rec(stars=4, order=100, blurb="素養模擬偏難，倒數階段有餘力再寫。"),
    "shp-248": _rec(stars=3, order=110, blurb="歷屆模考彙編；題目網路上也找得到。"),
    # 英文 116
    "shp-235": _rec(stars=4.5, order=200, blurb="文法補得很細，要有程度才讀得進去。"),
    "shp-217": _rec(stars=5, order=210, blurb="高頻單字和一字多義，中等到中上用一本掃完。"),
    "shp-204": _rec(stars=3, order=220, blurb="翰林總複習，不少內容來自歷屆，注意重複。"),
    "shp-274": _rec(stars=3, order=230, blurb="克漏字老字號，文章偏硬，程度好再買。"),
    "shp-908": _rec(stars=5, order=240, blurb="克漏字由淺入深，解析厚，高二就能開始。"),
    "shp-259": _rec(stars=5, order=250, blurb="全真模擬最貼學測，詳解有範文拆解。"),
    "shp-254": _rec(stars=4, order=260, blurb="照模考進度刷題，高三開學跟著寫。"),
    "shp-909": _rec(stars=3.5, order=270, blurb="題目新，仿學測程度沒那麼到位。"),
    # 數 A 116
    "shp-218": _rec(stars=4, order=300, blurb="主題式併高一高二，均標到前標、喜歡跨冊的人。"),
    "shp-202": _rec(stars=3.5, order=310, blurb="安全牌總複習，份量多，別拖到衝刺才打開。"),
    "shp-260": _rec(stars=5, order=320, blurb="寫起來最接近學測，考前維持手感。"),
    "shp-255": _rec(stars=4, order=330, blurb="對齊模考範圍，邊複習邊驗收。"),
    "shp-910": _rec(stars=3, order=340, blurb="題目較新，命題方向跟學測有一段距離。"),
    # 數 B 116
    "shp-219": _rec(stars=4.5, order=400, blurb="數 B 主題複習最完整，均標到頂標一本到位。"),
    "shp-247": _rec(stars=3, order=410, blurb="搶分精要，想先求有、快速掃過範圍。"),
    "shp-911": _rec(stars=4, order=420, blurb="數 B 試題書選擇少，複習完刷題就這本。"),
    # 自然合科 116
    "shp-256": _rec(stars=4, order=500, blurb="對齊全國模考，錯題本收低答對率題。"),
    "shp-261": _rec(stars=4.5, order=510, blurb="八回仿真、卷卡合一，考前四到八週練手感。"),
    "shp-912": _rec(stars=4, order=520, blurb="六回全真，非選較單純，考前刷題起手。"),
    "shp-913": _rec(stars=4, order=530, blurb="先分科再合科，還送線上模考抓弱點。"),
    # 物理 116
    "shp-205": _rec(stars=4, order=540, blurb="題精量少、範例難，程度好再拿來掃盲。"),
    "shp-213": _rec(stars=4, order=550, blurb="圖解多、題偏難，目標頂大、想把觀念看透。"),
    "shp-224": _rec(stars=4, order=560, blurb="表格統整，可搭作者線上課，適合救急。"),
    # 化學 116
    "shp-214": _rec(stars=5, order=570, blurb="圖解清楚、題偏硬，打底紮實、挑戰頂大。"),
    "book-x-g4npeqaaqbaj": _rec(stars=4, order=580, blurb="表格好讀、題量大，地毯複習的安全牌。"),
    "shp-206": _rec(stars=4, order=590, blurb="難度高，有影音，考前掃難題。"),
    "shp-246": _rec(avoid=True, order=900, blurb="題量和素養題都偏不足，不建議當主複習。"),
    # 生物 116
    "book-nature-hanlin": _rec(stars=5, order=600, blurb="表格清楚、題量夠，生物總複習首選。"),
    "shp-215": _rec(stars=4, order=610, blurb="圖解新、有諾貝爾題和跨科本，頂大向。"),
    "shp-207": _rec(stars=3.5, order=620, blurb="學測和分科範圍放一起，打算考分科較划算。"),
    # 地科 116
    "shp-216": _rec(stars=5, order=630, blurb="地科口碑書，圖解和架構幾乎沒有替代。"),
    # 社會合科 116
    "shp-257": _rec(stars=5, order=700, blurb="解析最完整，非選評分靠近學測。"),
    "shp-914": _rec(stars=4, order=710, blurb="回數最多，要題量的人選這本。"),
    "shp-262": _rec(stars=4, order=720, blurb="混合和非選比例最像現在學測。"),
    "shp-915": _rec(stars=3, order=730, blurb="長文題接近學測，只編六回，寫完會不夠。"),
    # 歷史 116
    "shp-221": _rec(stars=5, order=740, blurb="時序清楚、廢話少，題目新，衝頂標。"),
    "shp-209": _rec(stars=4.5, order=750, blurb="整理完整但較囉嗦，歷屆收到 114。"),
    "shp-220": _rec(stars=4, order=760, blurb="版面鬆、字少圖多，短時間拉到前標。"),
    "shp-916": _rec(stars=3.5, order=770, blurb="整頁圖文，讀一小段就能練，靠圖解的人。"),
    # 地理 116
    "book-x-fsy2eqaaqbaj": _rec(stars=5, order=780, blurb="份量、整理、試題都齊，口碑高。"),
    "shp-222": _rec(stars=4, order=790, blurb="上下冊份量多，基礎不穩、觀念卡的人。"),
    "shp-210": _rec(stars=3.5, order=800, blurb="圖夠大，題目偏少，歷屆不夠新。"),
    "shp-917": _rec(stars=3, order=810, blurb="整理極精簡，時間緊先求均標。"),
    # 公民 116
    "shp-223": _rec(stars=5, order=820, blurb="重點和試題都強，會用學測原題教解法。"),
    "shp-211": _rec(stars=4, order=830, blurb="整理完整但較堆砌，時事題組新。"),
    "book-social-lungteng": _rec(stars=4, order=840, blurb="用字嚴、新聞題新，重視閱讀品質。"),
    "shp-242": _rec(stars=4, order=850, blurb="份量少、抓重點快；時事題本素材偏舊。"),
    # 115 仍在印、116 沒列星等的補：搶救有星；刷霸數 A 避雷仍適用
    "shp-918": _rec(stars=3, source="115", order=210, blurb="百科型國文，常識完整，但常識佔比已下降。"),
    "shp-413": _rec(avoid=True, source="115", order=910, blurb="題目錯誤率被點名，不建議拿來賭。"),
}


def rec_for(seed_key: str | None) -> dict[str, object] | None:
    if not seed_key:
        return None
    return RECS.get(seed_key)
