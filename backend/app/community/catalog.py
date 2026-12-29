"""116 學年度學測行事曆與社群起始內容。

考試日期與節次依大學入學考試中心 116 學年度簡章。
成績公布日一併列入里程碑，頁面上會註明以大考中心網站為準。
"""

from __future__ import annotations

SUBJECTS: tuple[str, ...] = ("國文", "英文", "數學A", "數學B", "社會", "自然")
BOARDS: tuple[str, ...] = SUBJECTS + ("升學", "考場", "心情")
STAGES: tuple[str, ...] = ("基礎", "總複習", "題本", "工具書", "在校")
POST_KINDS: tuple[str, ...] = ("board", "advice", "checkin", "question")
POST_TOPICS: tuple[str, ...] = (
    "",
    "心得",
    "成績",
    "進度",
    "討論",
    "求助",
    "倒數",
    "考題",
    "展示",
    "資源",
    "匿名",
)
CHALLENGE_SUBJECTS: tuple[str, ...] = (
    "國文",
    "英文",
    "數學A",
    "數學B",
    "物理",
    "化學",
    "生物",
    "地球科學",
)
RESOURCE_KINDS: tuple[str, ...] = ("筆記", "講義", "連結", "其他")
EXAM_TYPES: tuple[str, ...] = ("", "選擇", "選填", "混合", "非選", "寫作", "其他")

EXAM = {
    "label": "116學年度學科能力測驗",
    "source": "大學入學考試中心 116 學年度簡章",
    "source_url": "https://www.ceec.edu.tw/",
    "start": "2027-01-22",
    "end": "2027-01-24",
    "sessions": [
        {
            "date": "2027-01-22",
            "weekday": "五",
            "items": [
                {"name": "數學A", "start": "09:20", "end": "11:00", "minutes": 100},
                {"name": "自然", "start": "12:50", "end": "14:40", "minutes": 110},
            ],
        },
        {
            "date": "2027-01-23",
            "weekday": "六",
            "items": [
                {"name": "英文", "start": "09:20", "end": "11:00", "minutes": 100},
                {"name": "國綜", "start": "12:50", "end": "14:20", "minutes": 90},
                {"name": "國寫", "start": "15:20", "end": "16:50", "minutes": 90},
            ],
        },
        {
            "date": "2027-01-24",
            "weekday": "日",
            "items": [
                {"name": "數學B", "start": "09:20", "end": "11:00", "minutes": 100},
                {"name": "社會", "start": "12:50", "end": "14:40", "minutes": 110},
            ],
        },
    ],
    "milestones": [
        {"date": "2027-01-05", "label": "公布試場分配與應試號碼"},
        {"date": "2027-01-22", "label": "學測第一天"},
        {"date": "2027-01-24", "label": "學測最後一天"},
        {"date": "2027-02-25", "label": "公布成績"},
    ],
    "rules": [
        "預備鈴在開考前 5 分鐘響起，持應試有效證件正本即可入場。",
        "開考 20 分鐘後不得入場。",
        "開考後 60 分鐘內不得離場；生病或特殊原因並經監試人員同意者除外。",
        "上午 09:40 截止入場、10:20 起可離場。",
        "下午第一節 13:10 截止入場、13:50 起可離場。",
        "國寫 15:40 截止入場、16:20 起可離場。",
    ],
    "kit": [
        "准考證",
        "身分證或其他應試有效證件正本",
        "2B 鉛筆",
        "橡皮擦",
        "透明水壺",
        "手機、計算機、智慧手錶留在場外",
    ],
}

# 起始書單只是討論起點，名次由同學投票決定，不是官方推薦。
SEED_BOOKS: tuple[dict[str, object], ...] = (
    {"seed_key": "book-chinese-write", "subject": "國文", "title": "無痛學作文：最新學測國寫應考技巧實戰練習", "publisher": "遠流", "stage": "題本", "guide_order": 10, "blurb": "國寫的技巧和練習題。先自己限時寫，再對照書裡的做法。"},
    {"seed_key": "book-chinese-hanlin", "subject": "國文", "title": "國寫笨作文：學測實戰篇", "publisher": "遠見天下文化", "stage": "題本", "guide_order": 20, "blurb": "把學測國寫拆成幾個步驟，適合還沒有寫作套路的人。"},
    {"seed_key": "book-chinese-nani", "subject": "國文", "title": "學霸作文 1（高中篇）", "publisher": "遠流", "stage": "基礎", "guide_order": 30, "blurb": "收了高分學生的作文，看他們怎麼開頭、怎麼收尾。"},
    {"seed_key": "book-english-grammar", "subject": "英文", "title": "1 本就通！高中英文文法", "publisher": "國際學村", "stage": "工具書", "guide_order": 10, "blurb": "文法觀念斷掉時拿來查，附音檔。不適合當唯一的題本。"},
    {"seed_key": "book-english-ivy", "subject": "英文", "title": "常春藤解析英語", "publisher": "常春藤", "stage": "基礎", "guide_order": 20, "blurb": "每月一期的英語雜誌，每天讀一篇，量夠了閱讀才會快。"},
    {"seed_key": "book-english-studio", "subject": "英文", "title": "高中英文句型 學測中譯英 高分總攻略", "publisher": "希伯崙", "stage": "題本", "guide_order": 30, "blurb": "專練中翻英的句型，每天寫幾句。"},
    {"seed_key": "book-math-a-lungteng", "subject": "數學A", "title": "114 年升大學測數學 (A) 科全真模擬考", "publisher": "千華", "stage": "題本", "guide_order": 10, "blurb": "整份模擬卷，選填先寫過程再填格，錯題只重做卡住的那一步。"},
    {"seed_key": "book-math-a-nani", "subject": "數學A", "title": "贏戰－高中數學A學測搶分寶典", "publisher": "全華", "stage": "總複習", "guide_order": 20, "blurb": "照單元整理，附解答本。做完一單元就回頭看計算紙上的錯誤類型。"},
    {"seed_key": "book-math-a-hanlin", "subject": "數學A", "title": "學測制霸 高中數學（數A）", "publisher": "大碩", "stage": "題本", "guide_order": 30, "blurb": "按單元的素養題本，已經有主線的人拿來補弱的章。"},
    {"seed_key": "book-math-b-lungteng", "subject": "數學B", "title": "115 年升大學測數學 (B) 科全真模擬考", "publisher": "千華", "stage": "題本", "guide_order": 10, "blurb": "數學 B 很吃閱讀題意，拿整份卷練把條件畫成圖。"},
    {"seed_key": "book-math-b-hanlin", "subject": "數學B", "title": "學測制霸 高中數學（數B）", "publisher": "大碩", "stage": "題本", "guide_order": 20, "blurb": "數學 B 的素養題本，考前把觀念收成一頁時拿來對。"},
    {"seed_key": "book-social-sanmin", "subject": "社會", "title": "115 年升大學測社會科全真模擬考", "publisher": "千華", "stage": "題本", "guide_order": 10, "blurb": "整份模擬卷，拿來練混合題的時間分配。"},
    {"seed_key": "book-social-lungteng", "subject": "社會", "title": "好好學 公民與社會學測總複習講義", "publisher": "龍騰", "stage": "總複習", "guide_order": 20, "blurb": "公民的觀念整理，適合在做完模擬卷後補弱的單元。"},
    {"seed_key": "book-nature-hanlin", "subject": "自然", "title": "好好學 生物學測總複習講義", "publisher": "龍騰", "stage": "總複習", "guide_order": 10, "blurb": "生物的觀念和圖表都有，做題前先把圖看懂。"},
    {"seed_key": "book-nature-nani", "subject": "自然", "title": "115 年升大學測自然科全真模擬考", "publisher": "千華", "stage": "題本", "guide_order": 20, "blurb": "整份自然卷，做完分科記錯因，看哪一科拖分。"},
    {"seed_key": "book-nature-lungteng", "subject": "自然", "title": "好好學 地球科學學測總複習講義", "publisher": "龍騰", "stage": "總複習", "guide_order": 30, "blurb": "地科的名詞和圖表整理，考前一週用來快速掃過。"},
)

from app.community.catalog_extra import EXTRA_BOOKS, EXTRA_COVERS  # noqa: E402

from app.community.catalog_shopee import SHOPEE_BOOKS, SHOPEE_COVERS, SOLD  # noqa: E402

from app.community.catalog_shopee2 import SHOPEE2_BOOKS, SHOPEE2_COVERS, SOLD2  # noqa: E402

from app.community.catalog_shopee3 import SHOPEE3_BOOKS, SOLD3  # noqa: E402

from app.community.catalog_shopee4 import SHOPEE4_BOOKS, SOLD4  # noqa: E402

from app.community.catalog_shopee5 import SHOPEE5_BOOKS, SOLD5  # noqa: E402
from app.community.catalog_covers_gen import GENERATED_COVERS  # noqa: E402
from app.community.catalog_gaoyi import GAOYI_BOOKS, GAOYI_COVERS  # noqa: E402

SEED_BOOKS = (
    SEED_BOOKS
    + EXTRA_BOOKS
    + SHOPEE_BOOKS
    + SHOPEE2_BOOKS
    + SHOPEE3_BOOKS
    + SHOPEE4_BOOKS
    + SHOPEE5_BOOKS
    + GAOYI_BOOKS
)
SOLD.update(SOLD4)
SOLD.update(SOLD2)
SOLD.update(SOLD3)
SOLD.update(SOLD5)

COVERS: dict[str, str] = {
    "book-math-a-nani": "/covers/book-math-a-nani.jpg",
    "book-math-a-hanlin": "/covers/book-math-a-hanlin.jpg",
    "book-math-b-hanlin": "/covers/book-math-b-hanlin.jpg",
    "book-chinese-write": "/covers/book-chinese-write.jpg",
    "book-chinese-hanlin": "/covers/book-chinese-hanlin.jpg",
    "book-chinese-nani": "/covers/book-chinese-nani.jpg",
    "book-english-ivy": "/covers/book-english-ivy.jpg",
    "book-nature-nani": "/covers/book-nature-nani.jpg",
    "book-english-studio": "/covers/book-english-studio.jpg",
    "book-english-grammar": "/covers/book-english-grammar.jpg",
    "book-math-b-lungteng": "/covers/book-math-b-lungteng.jpg",
    "book-math-a-lungteng": "/covers/book-math-a-lungteng.jpg",
    "book-social-sanmin": "/covers/book-social-sanmin.jpg",
    "book-social-lungteng": "/covers/book-social-lungteng.jpg",
    "book-nature-hanlin": "/covers/book-nature-hanlin.jpg",
    "book-nature-lungteng": "/covers/book-nature-lungteng.jpg",
}
COVERS.update(EXTRA_COVERS)
COVERS.update(SHOPEE_COVERS)
COVERS.update(SHOPEE2_COVERS)
COVERS.update(GENERATED_COVERS)
COVERS.update(GAOYI_COVERS)


SEED_POSTS: tuple[dict[str, object], ...] = (
    {
        "seed_key": "post-chinese-write",
        "kind": "board",
        "board": "國文",
        "title": "國寫限時 90 分鐘，大家怎麼分配？",
        "body": "國寫一節 90 分鐘。你可以分享：先讀題幾分鐘、大綱要不要寫在題本、寫不完時先保哪一段。\n\n留言請寫你實際做過的做法，少貼空泛的「多寫就會」。",
    },
    {
        "seed_key": "post-english-vocab",
        "kind": "board",
        "board": "英文",
        "title": "單字要背到能用，還是看到懂就好？",
        "body": "學測英文閱讀和文法都要顧。你怎麼確認自己真的會？遮中文、造句，還是直接丟進閱讀裡？",
    },
    {
        "seed_key": "post-math-a-grid",
        "kind": "board",
        "board": "數學A",
        "title": "選填不會整題，過程要寫到哪？",
        "body": "選填沒有部分給分，但過程會決定你下次還會不會。分享你錯題本裡只重做「卡住那一步」的方式。",
    },
    {
        "seed_key": "post-social-mix",
        "kind": "board",
        "board": "社會",
        "title": "混合題的圖表，你先看哪裡？",
        "body": "社會 110 分鐘。請分享你讀圖的順序：標題、單位、年份，還是先看問題再回頭找。",
    },
    {
        "seed_key": "post-nature-graph",
        "kind": "board",
        "board": "自然",
        "title": "自然圖表題一看就慌，有沒有固定步驟？",
        "body": "先寫軸和單位，再判斷是正相關還是實驗組。你有用得下去的三個步驟嗎？貼出來給還沒有套路的人。",
    },
    {
        "seed_key": "post-exam-kit",
        "kind": "board",
        "board": "考場",
        "title": "入場前一晚，你會再檢查什麼？",
        "body": "准考證、證件正本、2B 鉛筆、橡皮擦。手機和計算機不能帶進場。\n\n試場分配 1 月 5 日公布。學校或補習班提醒過、簡章沒寫的細節，也可以補上，記得寫出處。",
    },
    {
        "seed_key": "advice-how-to",
        "kind": "advice",
        "board": "升學",
        "title": "怎麼寫一則別人用得上的建議",
        "cohort": "",
        "highlight": "寫給還在準備的人",
        "body": "學長姐的建議最好寫三件事：當時的程度、實際的做法、之後不再做的事。\n\n例如「國文 13 級分，最後兩個月每週兩篇限時國寫，不再收集新的範文」。分數可以寫，做法比級分有用。這篇是編輯整理的，不是哪一位學長姐的真實分數。",
    },
    {
        "seed_key": "advice-two-weeks",
        "kind": "advice",
        "board": "升學",
        "title": "考前兩週還值得做的事",
        "cohort": "",
        "highlight": "收斂，不開新範圍",
        "body": "兩週內優先做這四件：\n1. 每科只留一份最近的錯題。\n2. 國寫維持手寫，不要改成只看範文。\n3. 英文把閱讀速度用一整回歷屆驗一次。\n4. 社會和自然各練一份混合題，先決定每大題的時間。\n\n新的參考書如果現在才到，拿來查不會的單元，不要從頭讀。",
    },
)

SPRINT_TASKS: tuple[tuple[str, str], ...] = (
    ("國文", "限時寫一篇國寫，改的時候只處理最弱的那一段"),
    ("英文", "用學測速度寫一份閱讀，把讀不懂的句子另抄"),
    ("數學A", "重做最近 10 題錯題，只寫當初卡住的那一步"),
    ("數學B", "寫一份選擇題，標出其實是猜對的題"),
    ("社會", "練一份混合題，先花 3 分鐘看完圖表再作答"),
    ("自然", "練一份自然，圖表題先寫下橫軸、縱軸和單位"),
    ("國文", "準備 6 則自己的例子，作文可以換題目仍用得上"),
    ("英文", "把本週錯的字做成 20 個會遮住中文的卡片"),
    ("考場", "對準考證、證件和 2B 鉛筆，走一次出門要帶的東西"),
)
