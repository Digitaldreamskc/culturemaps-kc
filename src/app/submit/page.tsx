import type { Metadata } from 'next';
import SubmitLocationForm from '@/components/SubmitLocationForm';
import { isSupabaseConfigured } from '@/lib/supabase';

export const metadata: Metadata = {
  title: 'Suggest a place',
  description: 'Suggest a cultural place in Kansas City for the CultureMap KC review queue.',
};

export default function SubmitPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-pine">Suggest</p>
      <h1 className="mt-2 font-serif text-4xl text-ink sm:text-5xl">Add a cultural place</h1>
      <p className="mt-3 max-w-2xl text-lg leading-8 text-ink/75">
        {isSupabaseConfigured
          ? 'Your suggestion is saved to the connected database for a reviewer.'
          : 'In this demo, your suggestion is saved in this browser and shows up in the review queue. It is not sent to a server.'}
      </p>
      <div className="mt-8">
        <SubmitLocationForm />
      </div>
    </div>
  );
}
