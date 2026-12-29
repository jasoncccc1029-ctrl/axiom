export type QuizStage = "國文" | "英文" | "數學A" | "數學B" | "社會" | "自然" | "混合";

export type QuizQuestion = {
  id: string;
  stage: Exclude<QuizStage, "混合">;
  prompt: string;
  choices: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
  explain: string;
};

export const QUIZ_STAGES: { id: QuizStage; hint: string }[] = [
  { id: "國文", hint: "字詞、閱讀、寫作判斷" },
  { id: "英文", hint: "文法、字彙、語用" },
  { id: "數學A", hint: "代數、機率、函數" },
  { id: "數學B", hint: "生活數學、資料、數列" },
  { id: "社會", hint: "歷史、地理、公民" },
  { id: "自然", hint: "物理、化學、生物、地科" },
  { id: "混合", hint: "六科抽題，最後一題翻倍" },
];

export const QUIZ_BANK: QuizQuestion[] = [
  { id: "zh-1", stage: "國文", prompt: "「差強人意」原本比較接近哪一個意思？", choices: ["令人失望", "還算令人滿意", "完全超出期待", "故意為難別人"], answer: 1, explain: "本義是還算能振奮人心，不是令人失望。" },
  { id: "zh-2", stage: "國文", prompt: "「學而時習之」的「之」用法比較接近？", choices: ["代詞", "助詞", "動詞", "嘆詞"], answer: 0, explain: "這裡的「之」代替前面學過的內容。" },
  { id: "zh-3", stage: "國文", prompt: "下列何者最接近「推敲」的本意？", choices: ["隨意決定", "反覆考慮用字", "大聲朗讀", "抄寫全文"], answer: 1, explain: "推敲指出於反覆斟酌用字。" },
  { id: "zh-4", stage: "國文", prompt: "議論文字若先給判斷再補證據，安排比較接近？", choices: ["先結論", "先寫景", "先對話", "先倒敘"], answer: 0, explain: "先結論再補理由，讀者比較快抓住主張。" },
  { id: "zh-5", stage: "國文", prompt: "「三人行，必有我師焉」強調的是？", choices: ["人多就安全", "隨處可向人學習", "老師一定同行", "考試要組隊"], answer: 1, explain: "意思是同行者中一定有值得學習的對象。" },
  { id: "zh-6", stage: "國文", prompt: "閱讀時先看標題與段落首句，主要是為了？", choices: ["加快抄寫", "掌握文章骨架", "計算字數", "找出錯字"], answer: 1, explain: "先抓結構，後面細節比較不容易迷路。" },
  { id: "zh-7", stage: "國文", prompt: "「汗牛充棟」形容的是？", choices: ["天氣很熱", "書籍極多", "房子倒塌", "牛隻生病"], answer: 1, explain: "書多到搬運時牛累得出汗，存放時堆到棟樑。" },
  { id: "zh-8", stage: "國文", prompt: "寫作時把同一意思連續講三次，最常見的問題是？", choices: ["論證更嚴密", "冗贅、推進慢", "一定比較感人", "符合字數規定"], answer: 1, explain: "重複而不推進，文章會顯得拖。" },

  { id: "en-1", stage: "英文", prompt: "She has lived here ___ 2019.", choices: ["for", "since", "during", "at"], answer: 1, explain: "since 接時間起點；for 接一段期間。" },
  { id: "en-2", stage: "英文", prompt: "He suggested that she ___ earlier.", choices: ["goes", "went", "go", "going"], answer: 2, explain: "suggest that 子句用原形動詞。" },
  { id: "en-3", stage: "英文", prompt: "I look forward to ___ you next week.", choices: ["see", "seeing", "saw", "seen"], answer: 1, explain: "look forward to 的 to 是介系詞，後面用動名詞。" },
  { id: "en-4", stage: "英文", prompt: "Neither the coach nor the players ___ ready.", choices: ["is", "are", "was", "be"], answer: 1, explain: "neither...nor 的動詞通常跟最近的主詞一致，players 為複數。" },
  { id: "en-5", stage: "英文", prompt: "The word “borrow” is closest to?", choices: ["keep forever", "take and return later", "sell quickly", "hide away"], answer: 1, explain: "borrow 是借入，之後要歸還。" },
  { id: "en-6", stage: "英文", prompt: "If it ___ tomorrow, we will stay home.", choices: ["rain", "rains", "rained", "raining"], answer: 1, explain: "真實條件句：if 子句用現在式，主要子句用未來式。" },
  { id: "en-7", stage: "英文", prompt: "Which sentence is correct?", choices: ["He don't like tea.", "He doesn't likes tea.", "He doesn't like tea.", "He not like tea."], answer: 2, explain: "第三人稱否定用 doesn't + 原形。" },
  { id: "en-8", stage: "英文", prompt: "“Despite the rain” means the rain?", choices: ["stopped the plan completely", "happened, but did not stop the action", "never happened", "will happen tomorrow"], answer: 1, explain: "despite 表示讓步：雖然下雨，事情仍發生。" },

  { id: "ma-1", stage: "數學A", prompt: "若 f(x)=2x+3，則 f(4) 等於？", choices: ["8", "11", "14", "7"], answer: 1, explain: "2×4+3=11。" },
  { id: "ma-2", stage: "數學A", prompt: "方程式 x²-5x+6=0 的兩根之和是？", choices: ["6", "5", "-5", "1"], answer: 1, explain: "兩根之和等於一次項係數的相反數。" },
  { id: "ma-3", stage: "數學A", prompt: "擲一顆公正骰子，出現偶數的機率是？", choices: ["1/3", "1/2", "2/3", "1/6"], answer: 1, explain: "偶數有 2、4、6，共 3 面，3/6=1/2。" },
  { id: "ma-4", stage: "數學A", prompt: "等差數列 2, 5, 8, … 的第 6 項是？", choices: ["14", "17", "20", "15"], answer: 1, explain: "首項 2、公差 3，第 6 項是 2+5×3=17。" },
  { id: "ma-5", stage: "數學A", prompt: "直線 y=3x-1 的斜率是？", choices: ["-1", "3", "1/3", "0"], answer: 1, explain: "斜截式 y=mx+b 中，m 就是斜率。" },
  { id: "ma-6", stage: "數學A", prompt: "若 sinθ=3/5 且 θ 為銳角，則 cosθ 等於？", choices: ["4/5", "3/4", "5/3", "2/5"], answer: 0, explain: "銳角時 cosθ=√(1-sin²θ)=4/5。" },
  { id: "ma-7", stage: "數學A", prompt: "集合 {1,2,3} 的子集合共有幾個？", choices: ["6", "8", "9", "3"], answer: 1, explain: "n 個元素的集合有 2ⁿ 個子集合，2³=8。" },
  { id: "ma-8", stage: "數學A", prompt: "log₁₀100 等於？", choices: ["1", "2", "10", "100"], answer: 1, explain: "10²=100，所以對數是 2。" },

  { id: "mb-1", stage: "數學B", prompt: "某商品原價 200 元，打八折後售價是？", choices: ["160", "180", "40", "240"], answer: 0, explain: "200×0.8=160。" },
  { id: "mb-2", stage: "數學B", prompt: "資料 2, 4, 6, 8 的平均數是？", choices: ["4", "5", "6", "20"], answer: 1, explain: "(2+4+6+8)/4=5。" },
  { id: "mb-3", stage: "數學B", prompt: "等差數列 3, 7, 11, … 的第 5 項是？", choices: ["15", "19", "23", "18"], answer: 1, explain: "公差 4，第 5 項是 3+4×4=19。" },
  { id: "mb-4", stage: "數學B", prompt: "一打鉛筆有 12 枝，買 3 打共有幾枝？", choices: ["15", "24", "36", "48"], answer: 2, explain: "12×3=36。" },
  { id: "mb-5", stage: "數學B", prompt: "某班 40 人，女生佔 45%，女生有幾人？", choices: ["16", "18", "20", "22"], answer: 1, explain: "40×0.45=18。" },
  { id: "mb-6", stage: "數學B", prompt: "地圖比例尺 1:1000，圖上 3 公分代表實際？", choices: ["30 公尺", "300 公尺", "3 公尺", "3000 公尺"], answer: 0, explain: "3×1000=3000 公分=30 公尺。" },
  { id: "mb-7", stage: "數學B", prompt: "擲兩枚公正硬幣，兩枚都是正面的機率是？", choices: ["1/2", "1/3", "1/4", "1"], answer: 2, explain: "四種等可能結果裡只有一種是正正。" },
  { id: "mb-8", stage: "數學B", prompt: "本金 1000 元、年利率 2%、一年單利利息是？", choices: ["2 元", "20 元", "200 元", "1020 元"], answer: 1, explain: "1000×0.02=20。" },

  { id: "so-1", stage: "社會", prompt: "台灣的中央民意機關是？", choices: ["行政院", "立法院", "司法院", "考試院"], answer: 1, explain: "立法院是中央民意機關，負責立法與監督。" },
  { id: "so-2", stage: "社會", prompt: "經線的特性比較接近？", choices: ["長度都相等且交會於兩極", "彼此平行且等長", "只有赤道最長", "全部是東西向"], answer: 0, explain: "經線連接南北極，長度相等。" },
  { id: "so-3", stage: "社會", prompt: "供給增加、需求不變時，均衡價格通常會？", choices: ["上升", "下降", "不變", "先升後降"], answer: 1, explain: "供給增加會使均衡價格下降、數量上升。" },
  { id: "so-4", stage: "社會", prompt: "台灣海峽位於台灣與哪一地之間？", choices: ["日本", "菲律賓", "中國福建沿海", "韓國"], answer: 2, explain: "台灣海峽隔開台灣與中國福建沿海。" },
  { id: "so-5", stage: "社會", prompt: "憲法保障的參政權不包括下列何者？", choices: ["選舉", "罷免", "創制", "納稅義務本身"], answer: 3, explain: "納稅是義務；選舉、罷免、創制、複決屬參政權。" },
  { id: "so-6", stage: "社會", prompt: "工業革命最早發生於？", choices: ["英國", "美國", "日本", "德國"], answer: 0, explain: "工業革命首先在英國展開。" },
  { id: "so-7", stage: "社會", prompt: "人口金字塔底部很寬，通常代表？", choices: ["幼年人口比例高", "老年人口比例高", "出生率極低", "人口完全靜止"], answer: 0, explain: "底部寬表示幼年人口多、出生率較高。" },
  { id: "so-8", stage: "社會", prompt: "機會成本指的是？", choices: ["所有支出的總和", "為了某選擇而放棄的最高價值", "商品標價", "政府稅收"], answer: 1, explain: "機會成本是被放棄選項中價值最高的那一個。" },

  { id: "na-1", stage: "自然", prompt: "速度的國際單位是？", choices: ["km/h", "m/s", "cm/s", "mph"], answer: 1, explain: "國際單位制裡速度是公尺每秒。" },
  { id: "na-2", stage: "自然", prompt: "牛頓第一定律又稱為？", choices: ["加速度定律", "慣性定律", "作用力定律", "萬有引力定律"], answer: 1, explain: "第一定律描述物體維持原運動狀態的慣性。" },
  { id: "na-3", stage: "自然", prompt: "水的化學式是？", choices: ["H2O", "CO2", "O2", "NaCl"], answer: 0, explain: "水分子由兩個氫原子和一個氧原子組成。" },
  { id: "na-4", stage: "自然", prompt: "25°C 時 pH=7 的水溶液比較接近？", choices: ["酸性", "中性", "鹼性", "無法判斷"], answer: 1, explain: "25°C 時 pH=7 為中性。" },
  { id: "na-5", stage: "自然", prompt: "光合作用主要在哪個胞器進行？", choices: ["粒線體", "葉綠體", "細胞核", "核糖體"], answer: 1, explain: "葉綠體含葉綠素，是光合作用的場所。" },
  { id: "na-6", stage: "自然", prompt: "人體血液中負責攜氧的是？", choices: ["白血球", "血小板", "紅血球", "血漿蛋白"], answer: 2, explain: "紅血球含血紅素，負責攜氧。" },
  { id: "na-7", stage: "自然", prompt: "地球自轉一圈大約需要？", choices: ["一天", "一年", "一月", "一小時"], answer: 0, explain: "地球自轉造成晝夜，週期約一天。" },
  { id: "na-8", stage: "自然", prompt: "造成四季變化的主因比較接近？", choices: ["月球繞地球", "地球公轉與地軸傾斜", "太陽自轉", "潮汐摩擦"], answer: 1, explain: "四季主要來自公轉加上地軸傾斜。" },
];

export function questionsFor(stage: QuizStage, count = 6): QuizQuestion[] {
  const pool = stage === "混合" ? [...QUIZ_BANK] : QUIZ_BANK.filter((item) => item.stage === stage);
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export function scoreAnswer(correct: boolean, remainMs: number, combo: number, last: boolean) {
  if (!correct) return 0;
  const speed = Math.round(100 * Math.max(0, Math.min(1, remainMs / 10000)));
  const comboBonus = Math.max(0, combo - 1) * 20;
  const raw = 100 + speed + comboBonus;
  return last ? raw * 2 : raw;
}
