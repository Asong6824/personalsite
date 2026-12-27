import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: '数据集图表演示',
  description: '用于开发与回归验证的数据集和行情图表演示页。',
  robots: {
    index: false,
    follow: false,
  },
};

export default function DatasetsDemoLayout({ children }: { children: ReactNode }) {
  return children;
}
