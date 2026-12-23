import React from "react";
import Navbar from "@/components/common/Navbar";
import Footer from "@/components/common/Footer";
import SavedVillasClient from "@/components/villas/SavedVillasClient";
import { searchAvailableVillas } from "@/lib/lodgify";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Saved Villas",
  description: "Review your saved Summerhouses Bali villa selections before booking.",
  robots: { index: false, follow: false },
};

export default async function SavedVillasPage() {
  const villas = await searchAvailableVillas();

  return (
    <div className="villa-collection-page villa-saved-page">
      <Navbar alwaysSolid />

      <main>
        {/* The editorial opener shared with Gallery, About and Contact; the client adds its actions. */}
        <SavedVillasClient villas={villas} />
      </main>

      <Footer />
    </div>
  );
}
