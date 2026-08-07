import type { Metadata } from 'next';
import { PageIntro } from '@/components/ui/PageIntro';

export const metadata: Metadata = {
  title: 'Klub',
};

export default function Page() {
  return <PageIntro title="Klub" />;
}
