import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col justify-center px-6">
      <h1 className="text-2xl font-semibold tracking-tight text-ink-950 dark:text-white">
        找不到這個頁面
      </h1>
      <p className="mt-2 text-sm leading-6 text-ink-500">路徑不存在，或已經被移動。</p>
      <Link href="/" className="btn-primary mt-6 w-fit">
        回首頁
      </Link>
    </div>
  );
}
