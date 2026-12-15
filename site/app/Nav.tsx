'use client';
// Scroll-spy navigation: the sidebar, the mobile chip bar and the "On this page" rail all follow the section in view.
import { useEffect, useState } from 'react';

export type NavGroup = { title: string; items: { id: string; label: string }[] };

function useActive(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY + 140;
      let cur = ids[0];
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= y) cur = id;
      }
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) cur = ids[ids.length - 1];
      setActive(cur);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [ids]);
  return active;
}

export function Sidebar({ groups }: { groups: NavGroup[] }) {
  const ids = groups.flatMap((g) => g.items.map((i) => i.id));
  const active = useActive(ids);
  return (
    <>
      <nav className="side" aria-label="Sections">
        {groups.map((g) => (
          <div key={g.title}>
            <h6>{g.title}</h6>
            {g.items.map((i) => (
              <a key={i.id} href={`#${i.id}`} className={active === i.id ? 'on' : ''}>
                {i.label}
              </a>
            ))}
          </div>
        ))}
      </nav>
    </>
  );
}

export function MobileNav({ groups }: { groups: NavGroup[] }) {
  const items = groups.flatMap((g) => g.items);
  const active = useActive(items.map((i) => i.id));
  // keep the active chip in view by scrolling the chip bar only; scrollIntoView would also move the page
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('.mobilenav');
    const chip = bar?.querySelector<HTMLElement>(`a[href="#${active}"]`);
    if (bar && chip) bar.scrollTo({ left: chip.offsetLeft - bar.clientWidth / 2 + chip.clientWidth / 2, behavior: 'smooth' });
  }, [active]);
  return (
    <nav className="mobilenav" aria-label="Sections">
      {items.map((i) => (
        <a key={i.id} href={`#${i.id}`} className={active === i.id ? 'on' : ''}>
          {i.label}
        </a>
      ))}
    </nav>
  );
}

export function TopNav({ groups }: { groups: NavGroup[] }) {
  const firsts = groups.map((g) => ({ id: g.items[0].id, title: g.title, ids: g.items.map((i) => i.id) }));
  const active = useActive(groups.flatMap((g) => g.items.map((i) => i.id)));
  return (
    <div className="topnav">
      {firsts.map((g) => (
        <a key={g.id} href={`#${g.id}`} className={g.ids.includes(active) ? 'on' : ''}>
          {g.title}
        </a>
      ))}
    </div>
  );
}

export function Toc({ groups }: { groups: NavGroup[] }) {
  const active = useActive(groups.flatMap((g) => g.items.map((i) => i.id)));
  const group = groups.find((g) => g.items.some((i) => i.id === active)) ?? groups[0];
  return (
    <aside className="toc">
      <p>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M2 4h12M2 8h8M2 12h10" />
        </svg>
        On this page
      </p>
      {group.items.map((i) => (
        <a key={i.id} href={`#${i.id}`} className={active === i.id ? 'on' : ''}>
          {i.label}
        </a>
      ))}
    </aside>
  );
}

export function CopyLink() {
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn"
      onClick={() => {
        navigator.clipboard?.writeText(window.location.href.split('#')[0]);
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}>
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="5" y="5" width="9" height="9" rx="2" />
        <path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5" />
      </svg>
      {done ? 'Copied' : 'Copy link'}
    </button>
  );
}
