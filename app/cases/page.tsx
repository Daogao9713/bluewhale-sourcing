import Link from "next/link";
import Image from "next/image";
import Layout from "@/components/XingyueyangSiteLayout";

import { publicCases } from "@/lib/cases/server";

export const dynamic = "force-dynamic";

type CaseRecord = {
  id: string;
  slug: string;
  title: string;
  image_url?: string | null;
  industry?: string | null;
  summary?: string | null;
};

export default async function Page() {
  const cases = (await publicCases()) as CaseRecord[];

  return (
    <Layout>
      <main className="ux-cases">
        {" "}
        <section className="ux-wrap py-16">
          <p className="text-xs tracking-[.2em] text-amber-800">
            ENGINEERING APPLICATIONS
          </p>
          <h1 className="mt-4 text-4xl sm:text-6xl font-semibold">工程案例</h1>
          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {cases.length ? (
              cases.map((c, i) => (
                <Link
                  key={c.id}
                  href={`/cases/${c.slug}`}
                  className={`${i === 0 ? "lg:col-span-2" : ""} bg-white group overflow-hidden rounded-none text-slate-950`}
                >
                  {c.image_url ? (
                    <div className="aspect-[16/10] overflow-hidden bg-slate-200">
                      <Image
                        unoptimized
                        src={c.image_url}
                        width={960}
                        height={600}
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.025]"
                        alt={c.title}
                      />
                    </div>
                  ) : (
                    <div className="grid aspect-[16/10] place-items-center bg-slate-200 text-slate-500">
                      工业现场
                    </div>
                  )}
                  <div className="relative border-t border-white/60 bg-white/30 p-6">
                    <div className="text-xs text-amber-600">
                      {c.industry || "CASE"}
                    </div>
                    <h2 className="mt-3 text-2xl font-semibold">{c.title}</h2>
                    <p className="mt-3 text-sm text-slate-600">{c.summary}</p>
                  </div>
                </Link>
              ))
            ) : (
              <div className="lg:col-span-3 rounded-none border border-dashed border-black/20 p-14 text-center text-slate-500">
                暂无公开案例，请联系技术团队了解适用方案。
              </div>
            )}
          </div>
        </section>
      </main>
    </Layout>
  );
}
