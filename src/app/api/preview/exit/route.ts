import { cookies, draftMode } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import {
  BLOG_PREVIEW_ID_COOKIE,
  BLOG_PREVIEW_TOKEN_COOKIE,
} from "@/lib/blog-source";

export async function GET(request: NextRequest) {
  const dm = await draftMode();
  dm.disable();

  const cookieStore = await cookies();
  cookieStore.delete(BLOG_PREVIEW_ID_COOKIE);
  cookieStore.delete(BLOG_PREVIEW_TOKEN_COOKIE);

  const redirectTo = request.nextUrl.searchParams.get("redirect")?.trim();
  const safePath = redirectTo && redirectTo.startsWith("/") && !redirectTo.startsWith("//")
    ? redirectTo
    : "/blog";
  return NextResponse.redirect(new URL(safePath, request.url));
}
