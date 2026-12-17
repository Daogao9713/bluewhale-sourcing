import Link from "next/link";

export default function InquirySuccessPage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto flex min-h-screen max-w-3xl items-center px-6 py-16">
        <div className="w-full !rounded-none border border-violet-100 bg-white p-8 shadow-sm md:p-10">
          <div className="inline-flex !rounded-none bg-violet-50 px-3 py-1 text-sm font-medium text-violet-700">
            已收到您的询价
          </div>

          <h1 className="mt-6 text-3xl font-semibold tracking-tight text-slate-950">
            感谢您提交采购需求
          </h1>

          <p className="mt-4 text-lg leading-8 text-slate-600">
            技术团队将根据您提供的检测对象与现场条件评估需求，并通过您留下的联系方式与您沟通。
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/"
              className="!rounded-none bg-slate-950 px-6 py-3 font-medium text-white transition hover:bg-violet-700"
            >
              返回首页
            </Link>

            <Link
              href="/inquiry"
              className="!rounded-none border border-slate-300 px-6 py-3 font-medium text-slate-700 transition hover:border-violet-600 hover:text-violet-700"
            >
              再提交一次
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
