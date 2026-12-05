'use client';

import dynamic from 'next/dynamic';

const FactoryConsole = dynamic(
  () => import('@/components/factory/FactoryConsole'),
  {
    ssr: false,
    loading: () => (
      <main className="factory-console factory-loading" aria-label="正在加载智慧工厂演示">
        <span />正在加载智慧工厂演示…
      </main>
    ),
  }
);

export default function FactoryConsoleClient() {
  return <FactoryConsole />;
}
