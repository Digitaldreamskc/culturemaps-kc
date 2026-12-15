import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-pine">404</p>
      <h1 className="mt-3 font-serif text-4xl">We could not find that page</h1>
      <p className="mt-4 text-ink/70">The link may be out of date. The cultural map is still available.</p>
      <Link href="/map/" className="btn-primary mt-8">
        Back to the map
      </Link>
    </div>
  );
}
