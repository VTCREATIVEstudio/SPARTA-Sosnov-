import type { Metadata } from 'next';
import { PageIntro } from '@/components/ui/PageIntro';

export const metadata: Metadata = {
  title: 'Aktuality',
};

export default function Page() {
  return <PageIntro title="Aktuality" />;
}
