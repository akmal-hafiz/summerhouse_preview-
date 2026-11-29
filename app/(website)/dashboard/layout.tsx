import "@/components/dashboard/dashboard.css";
import type { ReactNode } from "react";
import DashboardSidebar from "@/components/dashboard/DashboardSidebar";
import DashboardRightRail from "@/components/dashboard/DashboardRightRail";
import DashboardGuard from "@/components/dashboard/DashboardGuard";
import Navbar from "@/components/common/Navbar";

export const metadata = {
  title: "My account",
  description: "Member area for saved villas, verified direct stays, and account settings.",
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* Phones use the site's own top navbar, as every public page does; desktop keeps the sidebar. It sits outside
          .dash-shell so the dashboard's own link and colour rules never reach it. */}
      <div className="dash-phone-only">
        <Navbar alwaysSolid />
      </div>
      <div className="dash-shell">
        <DashboardGuard>
          <div className="dash-layout">
            <DashboardSidebar />
            <main className="dash-main">{children}</main>
            <DashboardRightRail />
          </div>
        </DashboardGuard>
      </div>
    </>
  );
}
