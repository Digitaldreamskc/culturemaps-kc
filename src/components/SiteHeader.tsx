'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/', label: 'Saturday' },
  { href: '/map', label: 'Map' },
  { href: '/access', label: 'Access' },
  { href: '/submit', label: 'Suggest' },
  { href: '/admin', label: 'Review' },
  { href: '/about', label: 'About' },
];

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname === `${href}/`;
}

export default function SiteHeader() {
  const pathname = usePathname() || '/';

  return (
    <header className="sticky top-0 z-40 border-b border-mist/80 bg-paper/90 backdrop-blur">
      <div className="page-grid flex flex-col gap-3 py-3 sm:h-16 sm:flex-row sm:items-center sm:justify-between sm:py-0">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-2xl bg-pine font-serif text-sm text-foam shadow-sm">
            KC
          </span>
          <span className="font-serif text-xl tracking-tight text-ink">CultureMap KC</span>
        </Link>
        <nav aria-label="Primary" className="flex flex-wrap gap-0.5">
          {LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-full px-2 py-1.5 text-[13px] sm:px-2.5 sm:text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pine ${
                  active ? 'bg-pine text-foam' : 'text-ink/75 hover:bg-white hover:text-ink'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
