import Link from "next/link";
import { SiteFooter, SiteNav } from "@/components/layout/SiteNav";

const CAPABILITIES = [
  {
    title: "先理解，再開口",
    body: "Axiom 會讀你的作答、錯因與掌握度，而不是每次從零開始聊天。教學建立在你現在的狀態上。",
  },
  {
    title: "對準弱點",
    body: "連續錯誤、題型缺口與概念掌握會被整理成下一步建議。練習題來自學習狀態，不是隨機出題。",
  },
  {
    title: "教學可收回",
    body: "提示、引導與完整講解分層進行。卡住時給一步，做對了再往下，過程可以被追蹤。",
  },
  {
    title: "看得見進步",
    body: "科目掌握、正確率與錯因模式會回到總覽。下次打開時，系統記得你卡在哪。",
  },
];

const STEPS = [
  { title: "帶入狀態", text: "登入或訪客即可開始。系統讀取進度、教材與近期對話。" },
  { title: "對症教學", text: "在教學裡提問、練題或上傳題目。解題則把過程拆成可讀的步驟。" },
  { title: "回饋循環", text: "對錯與錯因寫回學生模型，下一題與下一堂課會跟著調整。" },
];

export default function LandingPage() {
  return (
    <div className="min-h-dvh">
      <SiteNav />

      <main>
        <section className="relative">
          <div className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pb-20 sm:pt-24">
            <h1 className="max-w-3xl min-w-0 text-[2.4rem] font-semibold leading-[1.08] tracking-tight text-ink-950 [overflow-wrap:break-word] dark:text-ink-50 sm:text-5xl">
              先讀弱點，再開口。
            </h1>
            <p className="mt-5 max-w-[38rem] text-[16px] leading-7 text-ink-500 dark:text-ink-400 sm:text-[17px]">
              Axiom 讀你的作答、錯因與掌握度，再對症教學，並把成效寫回下一次練習。
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/login?next=/tutor" className="btn-primary h-11 px-5">
                開始學習
              </Link>
              <Link href="/home" className="btn-ghost h-11 px-5">
                查看總覽
              </Link>
            </div>
          </div>
        </section>

        <section id="product" className="border-t border-ink-200/70 dark:border-white/[0.06]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <h2 className="max-w-xl min-w-0 text-3xl font-semibold tracking-tight text-ink-950 [overflow-wrap:break-word] dark:text-ink-50">
              不是聊天機器人。是會跟著你學的系統。
            </h2>
            <p className="mt-4 max-w-[38rem] text-[15px] leading-7 text-ink-500 dark:text-ink-400">
              對話只是介面。背後是學生模型、錯因分析、教材脈絡與解題驗證。Axiom 把這些收成一次清楚的學習路徑。
            </p>
            <ul className="mt-10 divide-y divide-ink-200/80 dark:divide-white/[0.06]">
              {CAPABILITIES.map((item) => (
                <li
                  key={item.title}
                  className="grid gap-2 py-6 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] sm:gap-10"
                >
                  <h3 className="min-w-0 text-[16px] font-semibold tracking-tight text-ink-950 [overflow-wrap:break-word] dark:text-ink-50">
                    {item.title}
                  </h3>
                  <p className="max-w-[42rem] text-[14px] leading-6 text-ink-500 dark:text-ink-400">{item.body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-ink-200/70 dark:border-white/[0.06]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <h2 className="max-w-xl min-w-0 text-3xl font-semibold tracking-tight text-ink-950 [overflow-wrap:break-word] dark:text-ink-50">
              教學專注內容，解題專注過程。
            </h2>
            <div className="mt-12 grid gap-6 lg:grid-cols-2">
              <Link href="/tutor" className="group glass-card overflow-hidden p-6 sm:p-8">
                <h3 className="text-xl font-semibold tracking-tight text-ink-950 dark:text-ink-50">教學</h3>
                <p className="mt-2 text-[15px] font-medium tracking-tight text-ink-700 dark:text-ink-200">
                  依學習狀態出題與講解
                </p>
                <p className="mt-2 max-w-md text-sm leading-6 text-ink-500 dark:text-ink-400">
                  對話、練習題與教材在同一個空間。提示分層，避免一次灌完整解答。
                </p>
                <div className="mt-8 rounded-lg border border-ink-200/80 px-4 py-3 dark:border-white/10">
                  <p className="text-[13px] leading-6 text-ink-600 dark:text-ink-300">
                    「請用提問帶我理解二次函數的頂點，先不要給完整答案。」
                  </p>
                  <p className="mt-3 text-[13px] leading-6 text-ink-800 dark:text-ink-100">
                    頂點出現前，先確認對稱軸。你記得軸的公式嗎？
                  </p>
                </div>
                <span className="mt-6 inline-flex text-sm font-medium text-ink-700 dark:text-ink-200">
                  進入教學
                </span>
              </Link>

              <Link href="/solver" className="group overflow-hidden rounded-card glass-deep p-6 sm:p-8">
                <h3 className="text-xl font-semibold tracking-tight">解題</h3>
                <p className="mt-2 text-[15px] font-medium tracking-tight text-white/80">把過程拆開來看</p>
                <p className="mt-2 max-w-md text-sm leading-6 text-white/60">
                  打字或上傳題目。步驟、答案與驗證分開呈現，方便回頭核對。
                </p>
                <div className="mt-8 space-y-2.5 text-[13px] leading-6">
                  <div className="rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-white/80">
                    寫出已知與未知
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-white/80">
                    選公式，代入
                  </div>
                  <div className="rounded-lg border border-accent-400/30 bg-accent-500/15 px-3.5 py-2.5 text-accent-100">
                    核對單位與定義域
                  </div>
                </div>
                <span className="mt-6 inline-flex text-sm font-medium text-white/80 group-hover:text-white">
                  進入解題
                </span>
              </Link>
            </div>
          </div>
        </section>

        <section className="border-t border-ink-200/70 dark:border-white/[0.06]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <h2 className="min-w-0 text-3xl font-semibold tracking-tight text-ink-950 [overflow-wrap:break-word] dark:text-ink-50">
              三步進入循環
            </h2>
            <ol className="mt-10 divide-y divide-ink-200/80 dark:divide-white/[0.06]">
              {STEPS.map((step) => (
                <li
                  key={step.title}
                  className="grid gap-2 py-6 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] sm:gap-10"
                >
                  <h3 className="text-[16px] font-semibold tracking-tight text-ink-950 dark:text-ink-50">
                    {step.title}
                  </h3>
                  <p className="max-w-[42rem] text-sm leading-6 text-ink-500 dark:text-ink-400">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="border-t border-ink-200/70 dark:border-white/[0.06]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <div className="glass-deep rounded-container px-6 py-12 sm:px-12 sm:py-16">
              <h2 className="max-w-lg min-w-0 text-3xl font-semibold tracking-tight [overflow-wrap:break-word] sm:text-4xl">
                從你卡住的那一步開始。
              </h2>
              <p className="mt-4 max-w-lg text-[15px] leading-7 text-white/55">
                建立帳號以同步進度，或以訪客先試教學與解題。學習紀錄會跟著你的裝置與帳號走。
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/login?next=/tutor"
                  className="inline-flex h-11 items-center rounded-btn bg-white px-5 text-[13.5px] font-medium text-ink-950 hover:bg-white/90 active:translate-y-px"
                >
                  開始使用
                </Link>
                <Link
                  href="/solver"
                  className="inline-flex h-11 items-center rounded-btn border border-white/15 px-5 text-[13.5px] text-white/80 hover:border-white/30 hover:bg-white/[0.04] hover:text-white active:translate-y-px"
                >
                  先解一題
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
