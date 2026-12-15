'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { categoryLabel } from '@/lib/categories';
import { DemoStore, DemoSubmission, readDemoStore, reviewDemoSubmission } from '@/lib/demo-store';
import { isInKansasCity } from '@/lib/geocode';
import { isSupabaseConfigured } from '@/lib/supabase';
import { Database, LocationSubmission } from '@/types/database';

const rank = { pending: 0, approved: 1, rejected: 2 };

function sortSubmissions<T extends { status: LocationSubmission['status']; created_at: string }>(items: T[]) {
  return [...items].sort((a, b) => rank[a.status] - rank[b.status] || b.created_at.localeCompare(a.created_at));
}

function StatusPill({ status }: { status: LocationSubmission['status'] }) {
  const styles = {
    pending: 'bg-[#f8ead2] text-[#8a5a12]',
    approved: 'bg-[#e5f3f1] text-pine',
    rejected: 'bg-[#f8e6df] text-clay',
  }[status];
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${styles}`}>{status}</span>;
}

function DemoReview() {
  const [store, setStore] = useState<DemoStore | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setStore(readDemoStore());
  }, []);

  function review(id: string, status: 'approved' | 'rejected') {
    const result = reviewDemoSubmission(id, status);
    setStore(result.store);
    if (status === 'rejected') {
      setMessage('Rejected in this browser. It will not be added to the map.');
      return;
    }
    setMessage(
      result.mapped
        ? 'Approved. The place is on the demo map in this browser.'
        : 'Approved as a record. It has no Kansas City pin, so it was not added to the map.'
    );
  }

  if (!store) {
    return <p className="text-sm text-ink/70">Loading the review queue</p>;
  }

  const submissions = sortSubmissions(store.submissions);

  return (
    <div className="space-y-4">
      <p className="rounded-2xl border border-clay/20 bg-foam px-4 py-3 text-sm leading-6 text-ink/80">
        This queue is stored in your browser. Approving a place adds it to the map on this device only. Nothing is sent to a server.
      </p>
      {message && <p className="rounded-2xl bg-[#e5f3f1] px-4 py-3 text-sm text-ink">{message}</p>}
      {submissions.length === 0 ? (
        <div className="panel px-6 py-12 text-center">
          <h2 className="font-serif text-2xl">The queue is empty</h2>
          <p className="mt-2 text-sm text-ink/70">Suggestions you submit in this browser will show up here.</p>
          <Link href="/submit" className="btn-primary mt-6">
            Suggest a place
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {submissions.map((submission) => (
            <SubmissionCard
              key={submission.id}
              submission={submission}
              onApprove={() => review(submission.id, 'approved')}
              onReject={() => review(submission.id, 'rejected')}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function SubmissionCard({
  submission,
  onApprove,
  onReject,
}: {
  submission: DemoSubmission | LocationSubmission;
  onApprove: () => void;
  onReject: () => void;
}) {
  const sample = 'sample' in submission && submission.sample;
  const hasPin =
    typeof submission.latitude === 'number' &&
    typeof submission.longitude === 'number' &&
    isInKansasCity(submission.latitude, submission.longitude);

  return (
    <li className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-serif text-2xl">{submission.name}</h2>
            {sample && <span className="rounded-full bg-paper px-2 py-0.5 text-xs font-semibold text-ink/70">Sample</span>}
          </div>
          <p className="mt-1 text-sm text-ink/60">
            {categoryLabel(submission.category)}
            {' · '}
            {new Date(submission.created_at).toLocaleDateString()}
          </p>
        </div>
        <StatusPill status={submission.status} />
      </div>
      <p className="mt-3 text-sm leading-6 text-ink/80">{submission.description}</p>
      <dl className="mt-4 grid gap-2 text-sm text-ink/75 sm:grid-cols-2">
        <div>
          <dt className="font-semibold text-ink">Address</dt>
          <dd>{submission.address || 'Not provided'}</dd>
        </div>
        <div>
          <dt className="font-semibold text-ink">Map pin</dt>
          <dd>{hasPin ? 'Ready for the map' : 'No Kansas City pin yet'}</dd>
        </div>
        <div>
          <dt className="font-semibold text-ink">Submitted by</dt>
          <dd>{submission.submitted_by || 'Not provided'}</dd>
        </div>
      </dl>
      {submission.status === 'pending' && (
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={onApprove}>
            Approve
          </button>
          <button type="button" className="btn-secondary" onClick={onReject}>
            Reject
          </button>
        </div>
      )}
    </li>
  );
}

function LiveReview() {
  const [submissions, setSubmissions] = useState<LocationSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const supabase = createClientComponentClient<Database>();

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data, error: fetchError } = await supabase
        .from('location_submissions')
        .select('*')
        .order('created_at', { ascending: false });
      if (cancelled) return;
      if (fetchError) {
        setError('The review queue could not be loaded from the database.');
        setLoading(false);
        return;
      }
      setSubmissions(data ?? []);
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [supabase]);

  async function review(id: string, status: 'approved' | 'rejected') {
    setError(null);
    setMessage(null);
    const submission = submissions.find((item) => item.id === id);
    const { error: updateError } = await supabase.from('location_submissions').update({ status }).eq('id', id);
    if (updateError || !submission) {
      setError('The suggestion could not be updated.');
      return;
    }

    let mapped = false;
    if (
      status === 'approved' &&
      typeof submission.latitude === 'number' &&
      typeof submission.longitude === 'number' &&
      isInKansasCity(submission.latitude, submission.longitude)
    ) {
      const { error: insertError } = await supabase.from('locations').insert({
        title: submission.name,
        description: submission.description,
        category: submission.category,
        latitude: submission.latitude,
        longitude: submission.longitude,
        address: submission.address,
        website: submission.website,
        photo_url: submission.photo_url,
      });
      if (insertError) {
        setError('The suggestion was marked approved, but it could not be copied onto the map.');
      } else {
        mapped = true;
      }
    }

    setSubmissions((current) => current.map((item) => (item.id === id ? { ...item, status } : item)));
    if (status === 'approved') {
      setMessage(mapped ? 'Approved and added to the live map.' : 'Approved. It was not pinned because it has no Kansas City coordinates.');
    } else {
      setMessage('Rejected.');
    }
  }

  if (loading) return <p className="text-sm text-ink/70">Loading the review queue</p>;

  return (
    <div className="space-y-4">
      <p className="text-sm leading-6 text-ink/70">These suggestions come from the connected Supabase project.</p>
      {error && <p className="rounded-2xl border border-clay/30 bg-[#fff6ee] px-4 py-3 text-sm text-ink">{error}</p>}
      {message && <p className="rounded-2xl bg-[#e5f3f1] px-4 py-3 text-sm text-ink">{message}</p>}
      {submissions.length === 0 ? (
        <div className="panel px-6 py-12 text-center">
          <h2 className="font-serif text-2xl">No suggestions yet</h2>
          <p className="mt-2 text-sm text-ink/70">New ones appear here after someone uses the suggest page.</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {sortSubmissions(submissions).map((submission) => (
            <SubmissionCard
              key={submission.id}
              submission={submission}
              onApprove={() => review(submission.id, 'approved')}
              onReject={() => review(submission.id, 'rejected')}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ReviewQueue() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-pine">Review</p>
      <h1 className="mt-2 font-serif text-4xl text-ink sm:text-5xl">Suggestion queue</h1>
      <p className="mt-3 max-w-2xl text-lg leading-8 text-ink/75">
        Look through places people have suggested. Approve one to publish it on the map, or reject it to leave the map unchanged.
      </p>
      <div className="mt-8">
        {isSupabaseConfigured ? <LiveReview /> : <DemoReview />}
      </div>
      <p className="mt-8 text-sm text-ink/60">
        <Link href="/" className="font-semibold text-pine underline-offset-2 hover:underline">
          Back to the map
        </Link>
      </p>
    </div>
  );
}
