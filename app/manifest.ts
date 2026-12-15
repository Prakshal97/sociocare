import type { MetadataRoute } from "next";

// Makes the admin app installable (Chrome's "Install app" / Android "Add to
// Home screen") as a standalone app, opening straight to the staff queue
// dashboard. Patients still use the plain web /join/[date]/[token] pages —
// this manifest targets the staff-facing app only.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SocioCare",
    short_name: "SocioCare",
    description: "Digital clinic queue, patients, and reports — by SocioKraft",
    start_url: "/admin",
    scope: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#0d9488",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
