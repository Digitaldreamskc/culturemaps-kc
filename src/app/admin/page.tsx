import type { Metadata } from 'next';
import ReviewQueue from '@/components/ReviewQueue';

export const metadata: Metadata = {
  title: 'Review queue',
  description: 'Review suggested cultural places before they are added to the CultureMap KC map.',
};

export default function AdminPage() {
  return <ReviewQueue />;
}
