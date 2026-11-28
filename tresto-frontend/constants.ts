export const BASE_API_URL= process.env.NEXT_PUBLIC_BASE_API_URL ; 

// Public URL of this site (restaurant links, table QR codes). Change the domain
// by setting NEXT_PUBLIC_SITE_URL — it is inlined at build time.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://eatro.org").replace(/\/+$/, "");

export const primaryColor = "#B42318";