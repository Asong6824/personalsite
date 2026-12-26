import { timingSafeEqual } from "node:crypto";
import { cookies, draftMode } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import {
  BLOG_PREVIEW_ID_COOKIE,
  BLOG_PREVIEW_TOKEN_COOKIE,
  fetchRemoteDraftPreview,
} from "@/lib/blog-source";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Enables Next.js Draft Mode for an unpublished article stored in Umeda's ephemeral
 * preview slot, rendering real channel styles and MDX interactive components.
 */
export async function GET(request: NextRequest) {
  const previewId = request.nextUrl.searchParams.get("id")?.trim() ?? "";
  const previewToken = request.nextUrl.searchParams.get("token")?.trim() ?? "";
  const providedSecret = request.nextUrl.searchParams.get("secret")?.trim() ?? "";

  const expectedSecret = process.env.BLOG_PREVIEW_SECRET?.trim();
  if (expectedSecret && (!providedSecret || !safeEqual(providedSecret, expectedSecret))) {
    return NextResponse.json({ error: "Invalid preview secret." }, { status: 401 });
  }

  if (!previewId || !previewToken) {
    return NextResponse.json({ error: "Missing preview id or token." }, { status: 400 });
  }

  const preview = await fetchRemoteDraftPreview(previewId, previewToken);
  if (!preview?.post?.slug) {
    return NextResponse.json({ error: "Preview not found or expired." }, { status: 404 });
  }

  // Cookie-free embedded preview route for Umeda Creation Studio split-pane iframe
  if (request.nextUrl.searchParams.get("embed") === "1") {
    const embedUrl = new URL("/blog/preview", request.url);
    embedUrl.searchParams.set("id", previewId);
    embedUrl.searchParams.set("token", previewToken);
    if (providedSecret) embedUrl.searchParams.set("secret", providedSecret);
    embedUrl.searchParams.set("embed", "1");
    return NextResponse.redirect(embedUrl);
  }

  const dm = await draftMode();
  dm.enable();

  const cookieStore = await cookies();
  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 2 * 60 * 60,
  };
  cookieStore.set(BLOG_PREVIEW_ID_COOKIE, previewId, cookieOpts);
  cookieStore.set(BLOG_PREVIEW_TOKEN_COOKIE, previewToken, cookieOpts);

  const targetUrl = new URL(`/blog/${preview.post.slug}`, request.url);
  return NextResponse.redirect(targetUrl);
}
