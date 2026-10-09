import type { Metadata } from "next";

import type { PublicPartnersState } from "./partners-data";

const title = "Partneři | SPARTA Sosnová";
const description = "Partneři fotbalového klubu SPARTA Sosnová.";

export function createPartnersMetadata(state: PublicPartnersState, siteUrl: URL): Metadata {
  const canonical = new URL("/partneri", siteUrl).toString();
  return {
    alternates: { canonical },
    description,
    openGraph: {
      description,
      locale: "cs_CZ",
      siteName: "SPARTA Sosnová",
      title,
      type: "website",
      url: canonical,
    },
    robots: { follow: true, index: state.status === "ready" },
    title: { absolute: title },
  };
}
