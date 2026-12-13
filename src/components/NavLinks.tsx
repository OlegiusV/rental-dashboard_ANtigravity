"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Calendar as CalendarIcon, List } from 'lucide-react';

export default function NavLinks() {
  const pathname = usePathname();

  const isDashboard = pathname?.startsWith('/dashboard');
  const isList = pathname?.startsWith('/list');
  const isCalendar = !isDashboard && !isList;

  return (
    <nav className="sidebar-nav">
      <Link href="/dashboard" className={`nav-link${isDashboard ? ' active' : ''}`}>
        <LayoutDashboard size={20} />
        <span>Дашборд</span>
      </Link>
      <Link href="/" className={`nav-link${isCalendar ? ' active' : ''}`}>
        <CalendarIcon size={20} />
        <span>Календарь</span>
      </Link>
      <Link href="/list" className={`nav-link${isList ? ' active' : ''}`}>
        <List size={20} />
        <span>Список броней</span>
      </Link>
    </nav>
  );
}
