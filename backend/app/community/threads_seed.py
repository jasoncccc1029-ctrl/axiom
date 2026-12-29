"""Scripted classmates for 同屆.

These people are written so the feed has a pulse. They are not real students.
Posts, comments, and profiles from these accounts are labeled 示意.
Their votes, ranking activity, and posts are excluded from real scores.
"""

from __future__ import annotations

from datetime import timedelta

from sqlalchemy.orm import Session

from app.models import (
    BookVote,
    CommunityComment,
    CommunityPost,
    CommunityProfile,
    PostLike,
    ReferenceBook,
    User,
    utcnow,
)

PEOPLE: tuple[dict[str, object], ...] = (
    {"key": "an", "name": "安安", "handle": "an.reads", "grade": "高三", "city": "台北", "hue": 18, "bio": "自然組。選填先寫過程，這週只練這個。"},
    {"key": "yuen", "name": "予恩", "handle": "yuen.notes", "grade": "高三", "city": "新竹", "hue": 208, "bio": "社會組。數學B還行，英文閱讀會超時。"},
    {"key": "he", "name": "禾禾", "handle": "he.lab", "grade": "高三", "city": "台中", "hue": 152, "bio": "自然組。圖表題先寫單位，這個習慣有用。"},
    {"key": "nan", "name": "以南", "handle": "yinan.en", "grade": "高三", "city": "高雄", "hue": 262, "bio": "單字背得動，長篇一慌就回不去。"},
    {"key": "ziqi", "name": "子期", "handle": "ziqi.after", "grade": "115已考", "city": "台南", "hue": 28, "bio": "去年考完。只寫自己做過的做法。"},
    {"key": "jia", "name": "嘉嘉", "handle": "jia.day", "grade": "高三", "city": "桃園", "hue": 338, "bio": "十一點前收筆。超過就會拿隔天的數學還。"},
    {"key": "pu", "name": "阿樸", "handle": "pu.retry", "grade": "重考", "city": "台南", "hue": 198, "bio": "去年社會組。今年把國寫和數學B重練。"},
    {"key": "man", "name": "慢慢", "handle": "man.writes", "grade": "高三", "city": "台北", "hue": 8, "bio": "國寫一週兩篇。範文收藏夾已關掉。"},
    {"key": "yuan", "name": "高遠", "handle": "yuan.math", "grade": "115已考", "city": "新北", "hue": 222, "bio": "數學A當時死在選填。過程比格子重要。"},
    {"key": "wei", "name": "可薇", "handle": "wei.social", "grade": "高三", "city": "彰化", "hue": 32, "bio": "社會混合題先看圖，再決定要不要讀完整段。"},
    {"key": "chen", "name": "晨", "handle": "chen.am", "grade": "高三", "city": "台中", "hue": 168, "bio": "早自習只做一篇英文閱讀。"},
    {"key": "ning", "name": "寧寧", "handle": "ning.bio", "grade": "高三", "city": "高雄", "hue": 128, "bio": "生物還行。物理圖我需要把步驟寫出來。"},
)

BOOK_FACE: dict[str, tuple[str, str]] = {
    "book-chinese-write": ("ink", "會寫一段，但收不了尾"),
    "book-chinese-hanlin": ("wine", "想先認識題型，還不想限時"),
    "book-chinese-nani": ("paper", "選擇和混合要一起補"),
    "book-english-grammar": ("night", "文法觀念斷掉，不是來刷題"),
    "book-english-ivy": ("sea", "要練速度，不只要看懂"),
    "book-english-studio": ("sea", "中翻英寫不出完整的句子"),
    "book-math-a-lungteng": ("night", "選填常空，想用整份卷練"),
    "book-math-a-nani": ("moss", "想對題型，計算還不穩"),
    "book-math-a-hanlin": ("gold", "已經有主線，拿來對弱的章"),
    "book-math-b-lungteng": ("gold", "題目讀很久才懂在問什麼"),
    "book-math-b-hanlin": ("paper", "考前要把觀念收成一頁"),
    "book-social-sanmin": ("clay", "混合題會超時"),
    "book-social-lungteng": ("clay", "史地時間軸是散的"),
    "book-nature-hanlin": ("pine", "圖表題一看就慌"),
    "book-nature-nani": ("moss", "想知道哪一科最拖分"),
    "book-nature-lungteng": ("pine", "已有題本，只補章節"),
}

# score lists are one vote per classmate, in PEOPLE order subset
VOTES: dict[str, tuple[tuple[str, int], ...]] = {
    "book-chinese-write": (("man", 5), ("ziqi", 4), ("pu", 5), ("an", 4), ("jia", 4)),
    "book-chinese-hanlin": (("man", 4), ("yuen", 3), ("wei", 4)),
    "book-chinese-nani": (("pu", 3), ("wei", 4), ("yuen", 3)),
    "book-english-grammar": (("nan", 5), ("chen", 4), ("yuen", 4), ("ziqi", 5)),
    "book-english-ivy": (("nan", 4), ("chen", 4), ("jia", 3), ("yuen", 4)),
    "book-english-studio": (("chen", 3), ("nan", 4), ("jia", 2)),
    "book-math-a-lungteng": (("an", 4), ("yuan", 3), ("he", 2), ("ning", 4)),
    "book-math-a-nani": (("an", 3), ("he", 3), ("ning", 2)),
    "book-math-a-hanlin": (("yuan", 5), ("an", 4), ("he", 4)),
    "book-math-b-lungteng": (("yuen", 4), ("pu", 5), ("wei", 4)),
    "book-math-b-hanlin": (("yuen", 3), ("pu", 4)),
    "book-social-sanmin": (("wei", 5), ("yuen", 4), ("pu", 4), ("ziqi", 4)),
    "book-social-lungteng": (("wei", 3), ("yuen", 3)),
    "book-nature-hanlin": (("he", 5), ("ning", 4), ("an", 4), ("yuan", 3)),
    "book-nature-nani": (("ning", 4), ("he", 3)),
    "book-nature-lungteng": (("he", 3), ("ning", 2), ("an", 3)),
}

POSTS: tuple[dict[str, object], ...] = (
    {
        "seed_key": "tj-checkin-an",
        "who": "an",
        "kind": "checkin",
        "board": "數學A",
        "hours": 1,
        "title": "今晚只重做 6 題選填",
        "body": "今晚不開新範圍。把上次空白的 6 題選填重做，只寫當初卡住的那一行。寫完就關書。",
        "book": "book-math-a-hanlin",
        "likes": ("yuan", "he", "jia"),
        "comments": (("yuan", 1, "空白的題不要重算整題。先寫你當時看不懂的條件。"),),
    },
    {
        "seed_key": "tj-q-man",
        "who": "man",
        "kind": "question",
        "board": "國文",
        "hours": 2,
        "title": "國寫最後 20 分鐘你在做什麼",
        "body": "限時 90 分鐘，我常常 70 分鐘才寫完兩段。最後 20 分鐘有人是在收結尾，還是乾脆補例子？想聽真的寫得完的人。",
        "likes": ("ziqi", "pu", "yuen", "an"),
        "comments": (
            ("ziqi", 2, "我最後 15 分鐘只改結尾，不補新例子。新例子通常會寫不完。"),
            ("pu", 1, "我反過來。結尾用固定兩句，時間拿去補第二段的具體例子。"),
        ),
    },
    {
        "seed_key": "tj-book-nan",
        "who": "nan",
        "kind": "board",
        "board": "英文",
        "hours": 3,
        "title": "文法俱樂部不是題本",
        "body": "這本我拿來查「為什麼這樣寫」。拿去當練習題會很挫折，因為它根本不是在訓練學測速度。閱讀還是要另找一份歷屆。",
        "book": "book-english-grammar",
        "likes": ("chen", "yuen", "ziqi", "jia", "he"),
        "comments": (("chen", 2, "同意。我現在早自習只計時做閱讀，文法書放在看不懂的句子旁邊。"),),
    },
    {
        "seed_key": "tj-advice-ziqi",
        "who": "ziqi",
        "kind": "advice",
        "board": "國文",
        "hours": 5,
        "title": "國寫最後兩個月我停掉的事",
        "body": "我停掉三件事：收集新範文、同一篇改超過兩次、跟同學比誰寫得比較有文采。留下的是每週兩篇限時，改的時候只處理最弱的那一段。",
        "cohort": "115學測",
        "highlight": "國文沒有頂標",
        "book": "book-chinese-write",
        "likes": ("man", "pu", "an", "wei", "jia", "yuen"),
        "comments": (("man", 4, "「只改一段」我這週試了，比整篇重寫不容易放棄。"),),
    },
    {
        "seed_key": "tj-q-he",
        "who": "he",
        "kind": "question",
        "board": "自然",
        "hours": 6,
        "title": "圖表題的橫軸你們會先寫下來嗎",
        "body": "自然圖一多我就會直接開始算，然後單位看錯。有人真的每題都先把橫軸、縱軸、單位抄在旁邊嗎？還是只有實驗題才做？",
        "book": "book-nature-hanlin",
        "likes": ("ning", "an", "yuan"),
        "comments": (("ning", 5, "我現在每張圖都寫。多花 20 秒，少錯一整題。物理圖尤其要。"),),
    },
    {
        "seed_key": "tj-checkin-chen",
        "who": "chen",
        "kind": "checkin",
        "board": "英文",
        "hours": 8,
        "title": "早自習一篇閱讀，18 分鐘",
        "body": "今天早自習只做一篇學測閱讀，18 分鐘，錯 2 題，兩題都是看懂單字但看錯代名詞。明天只練這個，不加新單字。",
        "likes": ("nan", "jia"),
        "comments": (),
    },
    {
        "seed_key": "tj-book-yuan",
        "who": "yuan",
        "kind": "advice",
        "board": "數學A",
        "hours": 11,
        "title": "選填沒有部分分數，但過程要留",
        "body": "我去年選填常空白，因為想直接填。後來規定自己先寫一行「這題在問哪個量」。寫不出那一行就跳過，不要在格子裡猜。大碩那本我只拿來對弱章，沒有從頭讀。",
        "cohort": "115學測",
        "highlight": "數學A 11 級分左右",
        "book": "book-math-a-hanlin",
        "likes": ("an", "he", "ning", "ziqi"),
        "comments": (("an", 9, "「寫不出那一行就跳過」我今晚就用這個規則。"),),
    },
    {
        "seed_key": "tj-q-wei",
        "who": "wei",
        "kind": "question",
        "board": "社會",
        "hours": 14,
        "title": "混合題 110 分鐘怎麼切",
        "body": "我現在是看到圖就整段讀完，後面的題一定趕。有人用固定時間切嗎？例如一張圖最多 4 分鐘？",
        "book": "book-social-sanmin",
        "likes": ("yuen", "pu", "ziqi"),
        "comments": (
            ("yuen", 12, "我先看問題有沒有年份和單位，再回圖上找，不先讀完說明。"),
            ("pu", 10, "去年我就死在讀完。今年每大題先標一個離開時間。"),
        ),
    },
    {
        "seed_key": "tj-checkin-jia",
        "who": "jia",
        "kind": "checkin",
        "board": "心情",
        "hours": 16,
        "title": "今天 10:40 收筆",
        "body": "今天沒有讀比較多。10:40 把鉛筆放回鉛筆盒，沒有再跟自己講「再一題」。明天的數學需要這個。",
        "likes": ("an", "man", "chen", "pu"),
        "comments": (("man", 15, "收筆這件事比多讀 40 分鐘難。我明天跟。"),),
    },
    {
        "seed_key": "tj-book-pu",
        "who": "pu",
        "kind": "board",
        "board": "數學B",
        "hours": 20,
        "title": "數學B 講義和模擬卷分開用",
        "body": "兩本一起開的時候，我會一直在比哪本講得比較好，題目一題都沒寫完。重考這次只留講義當主線，這份千華模擬卷拿來考前計時。",
        "book": "book-math-b-lungteng",
        "likes": ("yuen", "wei"),
        "comments": (),
    },
    {
        "seed_key": "tj-q-ning",
        "who": "ning",
        "kind": "question",
        "board": "自然",
        "hours": 26,
        "title": "物理圖和生物圖要分開練嗎",
        "body": "我生物圖還可以，物理圖的斜率和單位會看反。把自然當一科練，弱的那個會被平均掉。你們是拆開計時的嗎？",
        "likes": ("he", "an"),
        "comments": (("he", 20, "我拆。物理圖每天 3 題，生物維持整回裡的速度。不要用總分安慰自己。"),),
    },
    {
        "seed_key": "tj-advice-ziqi-2",
        "who": "ziqi",
        "kind": "advice",
        "board": "考場",
        "hours": 30,
        "title": "考前一晚我真的檢查的東西",
        "body": "准考證、身分證正本、兩枝 2B、橡皮擦。手機前一天晚上就放進另一個袋子。不是考試當天早上才想起智慧手錶還在手上。試場 1 月 5 日公布，那天再對一次地址。",
        "cohort": "115學測",
        "highlight": "入場",
        "likes": ("jia", "chen", "wei", "man", "an", "yuen", "pu"),
        "comments": (("jia", 28, "手錶這件事我去年模考就犯過。已寫進清單。"),),
    },
    {
        "seed_key": "tj-checkin-yuen",
        "who": "yuen",
        "kind": "checkin",
        "board": "英文",
        "hours": 34,
        "title": "閱讀超時 6 分鐘",
        "body": "一整回英文閱讀超時 6 分鐘，而且超時的那篇錯最多。下一回我打算先做題幹短的，長篇留到最後 25 分鐘。想知道有沒有人這樣切反而更糟。",
        "book": "book-english-ivy",
        "likes": ("nan", "chen"),
        "comments": (("nan", 30, "我試過先做短的，長篇會更慌。我改成每篇最多 8 分鐘就走。"),),
    },
    {
        "seed_key": "tj-book-man",
        "who": "man",
        "kind": "board",
        "board": "國文",
        "hours": 40,
        "title": "這本國寫我只拿來限時",
        "body": "看解答的時候很爽，限時就露出原形。所以這本在我這裡的用法只有一個：星期六下午寫一篇，時間到就停。不在通勤時翻範文。",
        "book": "book-chinese-write",
        "likes": ("ziqi", "pu", "wei"),
        "comments": (),
    },
    {
        "seed_key": "tj-q-an",
        "who": "an",
        "kind": "question",
        "board": "數學A",
        "hours": 46,
        "title": "錯題本要重抄整題嗎",
        "body": "我的錯題本已經厚到不想打開。有人只貼「卡住的那一步」和正確的下一行嗎？整題重抄我維持不到一週。",
        "likes": ("yuan", "he", "ning", "jia"),
        "comments": (("yuan", 40, "只留那一步。整題重抄是在懲罰自己，不是在複習。"),),
    },
    {
        "seed_key": "tj-checkin-wei",
        "who": "wei",
        "kind": "checkin",
        "board": "社會",
        "hours": 52,
        "title": "一張圖 4 分鐘，做到了 5 張",
        "body": "今天用 4 分鐘一張圖練了 5 張。有 2 張超時，都是我又把說明讀完。超時的貼在明天的第一件事情。",
        "book": "book-social-sanmin",
        "likes": ("yuen", "pu"),
        "comments": (),
    },
    {
        "seed_key": "tj-board-he",
        "who": "he",
        "kind": "board",
        "board": "自然",
        "hours": 60,
        "title": "生物講義的圖比文字有用",
        "body": "文字我讀得懂，一到圖就不會。這本生物的圖多，我只做一件事：每張圖先用一句話說它在比什麼，再去看題目。已經讀得懂課文的人，可以先翻圖再決定要不要買。",
        "book": "book-nature-hanlin",
        "likes": ("ning", "an", "yuan"),
        "comments": (("ning", 50, "我就是缺圖。今天去書店只翻了圖的那幾頁，沒有從第一章開始。"),),
    },
    {
        "seed_key": "tj-advice-pu",
        "who": "pu",
        "kind": "advice",
        "board": "升學",
        "hours": 72,
        "title": "重考那年我不會再做的比較",
        "body": "不要每天問同學讀幾小時。問「今天哪一題你留下了」。小時數會讓人想再坐久一點，留下的題目才會讓明天知道要打開哪一頁。",
        "cohort": "重考",
        "highlight": "社會組改衝數學B",
        "likes": ("jia", "an", "man", "yuen", "ziqi"),
        "comments": (),
    },
    {
        "seed_key": "tj-q-jia",
        "who": "jia",
        "kind": "question",
        "board": "心情",
        "hours": 80,
        "title": "讀不下去的晚上你們怎麼開始",
        "body": "不是不想考。是坐下之後會先滑十分鐘，然後覺得今天已經廢了。有沒有一個很小的開始，小到不需要打起精神？",
        "likes": ("man", "chen", "pu", "nan", "wei"),
        "comments": (
            ("chen", 76, "我把開始定義成「打開閱讀、按下計時」。不是讀完。計時按下去就算今天有開始。"),
            ("man", 70, "我只允許自己先寫國寫的題目，不寫答案。題目抄完通常就會想寫第一句。"),
        ),
    },
    {
        "seed_key": "tj-book-yuen",
        "who": "yuen",
        "kind": "board",
        "board": "社會",
        "hours": 96,
        "title": "模擬卷先看圖再決定買",
        "body": "書店裡我沒從目錄開始。我翻了三張混合題的圖，看自己能不能在 4 分鐘內指出題目要的數字。這本是整份模擬卷，圖印得清楚，但沒有講解，要搭一本整理觀念的書。",
        "book": "book-social-sanmin",
        "likes": ("wei", "pu"),
        "comments": (),
    },
)


def seed_threads(db: Session) -> None:
    now = utcnow()
    users: dict[str, User] = {}
    for person in PEOPLE:
        email = f"tongjie-seed-{person['key']}@tongjie.local"
        user = db.query(User).filter(User.email == email).one_or_none()
        if user is None:
            user = User(name=str(person["name"]), email=email, password_hash=None)
            db.add(user)
            db.flush()
        elif user.name != person["name"]:
            user.name = str(person["name"])
        profile = db.query(CommunityProfile).filter(CommunityProfile.user_id == user.id).one_or_none()
        if profile is None:
            profile = CommunityProfile(
                user_id=user.id,
                handle=str(person["handle"]),
                grade=str(person["grade"]),
                city=str(person["city"]),
                bio=str(person["bio"]),
                hue=int(person["hue"]),
            )
            db.add(profile)
        else:
            profile.handle = str(person["handle"])
            profile.grade = str(person["grade"])
            profile.city = str(person["city"])
            profile.bio = str(person["bio"])
            profile.hue = int(person["hue"])
        users[str(person["key"])] = user
    db.flush()

    # Keep the written prompts, but don't let them sit on top of tonight's posts.
    cutoff = now - timedelta(days=12)
    for old in db.query(CommunityPost).filter(CommunityPost.editorial.is_(True)).all():
        if old.created_at is None or old.created_at > cutoff:
            old.created_at = cutoff

    books = {
        book.seed_key: book
        for book in db.query(ReferenceBook).filter(ReferenceBook.seed_key.isnot(None)).all()
    }
    for seed_key, (palette, audience) in BOOK_FACE.items():
        book = books.get(seed_key)
        if book is None:
            continue
        book.palette = palette
        book.audience = audience

    for seed_key, votes in VOTES.items():
        book = books.get(seed_key)
        if book is None:
            continue
        for person_key, score in votes:
            user = users.get(person_key)
            if user is None:
                continue
            existing = (
                db.query(BookVote)
                .filter(BookVote.book_id == book.id, BookVote.user_id == user.id)
                .one_or_none()
            )
            if existing is None:
                db.add(BookVote(book_id=book.id, user_id=user.id, score=score, updated_at=now))
            else:
                existing.score = score

    for item in POSTS:
        author = users[str(item["who"])]
        post = db.query(CommunityPost).filter(CommunityPost.seed_key == item["seed_key"]).one_or_none()
        book = books.get(str(item.get("book") or ""))
        if post is None:
            post = CommunityPost(
                seed_key=str(item["seed_key"]),
                author_id=author.id,
                kind=str(item["kind"]),
                board=str(item["board"]),
                title=str(item["title"]),
                body=str(item["body"]),
                cohort=str(item.get("cohort") or ""),
                highlight=str(item.get("highlight") or ""),
                book_id=book.id if book is not None else None,
                editorial=False,
                created_at=now - timedelta(hours=int(item["hours"])),
                updated_at=now - timedelta(hours=int(item["hours"])),
            )
            db.add(post)
            db.flush()
        else:
            post.book_id = book.id if book is not None else None
            post.kind = str(item["kind"])
            post.body = str(item["body"])
            post.title = str(item["title"])
            post.highlight = str(item.get("highlight") or "")
            post.cohort = str(item.get("cohort") or "")

        for person_key in item.get("likes") or ():
            user = users.get(str(person_key))
            if user is None:
                continue
            liked = (
                db.query(PostLike)
                .filter(PostLike.post_id == post.id, PostLike.user_id == user.id)
                .one_or_none()
            )
            if liked is None:
                db.add(
                    PostLike(
                        post_id=post.id,
                        user_id=user.id,
                        created_at=now - timedelta(hours=max(int(item["hours"]) - 1, 0)),
                    )
                )
        for person_key, hours, body in item.get("comments") or ():
            user = users.get(str(person_key))
            if user is None:
                continue
            exists = (
                db.query(CommunityComment)
                .filter(
                    CommunityComment.post_id == post.id,
                    CommunityComment.author_id == user.id,
                    CommunityComment.body == body,
                )
                .one_or_none()
            )
            if exists is None:
                db.add(
                    CommunityComment(
                        post_id=post.id,
                        author_id=user.id,
                        body=str(body),
                        created_at=now - timedelta(hours=int(hours)),
                    )
                )
    db.commit()
