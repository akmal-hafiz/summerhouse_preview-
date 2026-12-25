/** Puts one filter in the address without a navigation, so the view survives a refresh and can be shared. */
export function setUrlParam(name: string, value: string | null) {
  const url = new URL(window.location.href);
  if (value === null) url.searchParams.delete(name);
  else url.searchParams.set(name, value);
  // `null` state is what lets Next.js sync useSearchParams with this native replaceState.
  window.history.replaceState(null, "", url);
}
