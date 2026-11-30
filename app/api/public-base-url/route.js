import { NextResponse } from "next/server";

function asOrigin(value) {
  if (!value) return null;
  const withProtocol = value.startsWith("http://") || value.startsWith("https://")
    ? value
    : `https://${value}`;

  try {
    return new URL(withProtocol).origin;
  } catch {
    return null;
  }
}

export async function GET(request) {
  // Vercel exposes the stable production hostname separately from its preview URL.
  const baseUrl = asOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL)
    || asOrigin(process.env.NEXT_PUBLIC_BASE_URL)
    || asOrigin(request.headers.get("origin"))
    || asOrigin(`${request.headers.get("x-forwarded-proto") || "http"}://${request.headers.get("host")}`);

  return NextResponse.json({ baseUrl }, {
    headers: { "Cache-Control": "no-store" },
  });
}
