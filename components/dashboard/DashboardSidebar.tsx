"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiArrowLeft, FiHeart, FiHome, FiLogOut, FiUser, FiCalendar, FiTag } from "react-icons/fi";
import { useSignOut } from "./useSignOut";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: FiHome },
  { href: "/dashboard/saved", label: "Saved villas", icon: FiHeart },
  ...(process.env.NEXT_PUBLIC_BOOKING_HISTORY_ENABLED === "true" ? [{ href: "/dashboard/stays", label: "My stays", icon: FiCalendar }] : []),
  { href: "/dashboard/coupons", label: "Coupons", icon: FiTag },
  { href: "/dashboard/settings", label: "Account settings", icon: FiUser },
];

export default function DashboardSidebar() {
  const pathname = usePathname();
  const handleLogout = useSignOut();

  return (
    <aside className="dash-sidebar" aria-label="Account navigation">
      <Link href="/" className="dash-brand" aria-label="Summerhouses Bali home">
        <span>SUMMERHOUSES</span>
        <small>BALI</small>
      </Link>
      <nav className="dash-nav" aria-label="Dashboard pages">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link href={href} key={href} className={`dash-nav-item${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined}>
              <Icon aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="dash-sidebar-footer">
        <Link href="/"><FiArrowLeft aria-hidden="true" /><span>Back to site</span></Link>
        <button type="button" onClick={handleLogout}><FiLogOut aria-hidden="true" /><span>Sign out</span></button>
      </div>
    </aside>
  );
}
