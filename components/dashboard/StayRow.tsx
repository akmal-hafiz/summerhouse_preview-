import Link from "next/link";
import DashboardVillaThumb from "./DashboardVillaThumb";
import type { MemberStay } from "./dashboardFormat";

function dateLabel(value: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

export default function StayRow({ stay }: { stay: MemberStay }) {
  const name = stay.villaName || "Villa no longer in the current collection";
  return (
    <article className="dash-stay-row">
      <div className="dash-stay-image">
        <DashboardVillaThumb src={stay.villaImage} alt={stay.villaName || ""} />
      </div>
      <div className="dash-stay-details">
        <div className="dash-stay-heading">
          <h3>{name}</h3>
          <span className={stay.status === "Canceled" ? "dash-stay-status is-canceled" : "dash-stay-status"}>{stay.status}</span>
        </div>
        <p>{dateLabel(stay.arrival)} to {dateLabel(stay.departure)}</p>
        <small>Lodgify booking #{stay.bookingId}</small>
      </div>
      {stay.villaName && (
        <Link href={`/villas/${stay.propertyId}`} className="dash-stay-link">View villa</Link>
      )}
    </article>
  );
}
