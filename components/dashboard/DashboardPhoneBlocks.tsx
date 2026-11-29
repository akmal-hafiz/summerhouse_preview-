"use client";

import Link from "next/link";
import { useState } from "react";
import { FiChevronRight } from "react-icons/fi";
import DashboardAvatar from "./DashboardAvatar";
import DashboardSearchSetting from "./DashboardSearchSetting";
import { PhoneBottomSheet } from "./PhoneDashboardUI";
import { useSignOut } from "./useSignOut";

/** Centered Airbnb-style member profile card on phones (<= 760px). */
export function PhoneAccountHeader({
  name,
  email,
  avatarUrl,
}: {
  name: string;
  email: string;
  avatarUrl?: string | null;
}) {
  return (
    <Link href="/dashboard/settings" className="dash-phone-only dash-phone-profile-card">
      <DashboardAvatar name={name} src={avatarUrl} />
      <h1 className="dash-phone-profile-name">{name}</h1>
      <p className="dash-phone-profile-email">{email}</p>
      <span className="dash-phone-profile-edit">
        Edit profile <FiChevronRight aria-hidden="true" />
      </span>
    </Link>
  );
}

/** Clean Airbnb-style hairline Settings list at the bottom of the phone Overview, including a Privacy sheet. */
export function PhoneAccountRows() {
  const signOut = useSignOut();
  const [privacyOpen, setPrivacyOpen] = useState(false);

  return (
    <>
      <ul className="dash-phone-only dash-phone-rows" aria-label="Account">
        <li>
          <button
            type="button"
            className="dash-phone-row-action"
            onClick={() => setPrivacyOpen(true)}
          >
            <span>Privacy</span>
            <span className="dash-phone-row-trail">
              <span className="dash-phone-row-detail">Search history</span>
              <FiChevronRight aria-hidden="true" />
            </span>
          </button>
        </li>
        <li>
          <Link href="/">
            <span>Back to site</span>
            <FiChevronRight aria-hidden="true" />
          </Link>
        </li>
        <li>
          <button
            type="button"
            className="dash-phone-row-signout"
            onClick={() => { void signOut(); }}
          >
            Sign out
          </button>
        </li>
      </ul>

      <PhoneBottomSheet
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        title="Privacy"
        titleId="dash-privacy-sheet-title"
      >
        <div className="dash-sheet-search-setting">
          <DashboardSearchSetting />
        </div>
      </PhoneBottomSheet>
    </>
  );
}
