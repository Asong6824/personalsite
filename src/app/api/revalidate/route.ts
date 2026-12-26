import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * On-demand ISR revalidation endpoint triggered by Umeda Creation Studio right after
 * publishing or rolling back an atomic blog snapshot in Cloudflare R2.
 */
export async function POST(request: NextRequest) {
  const expectedSecret = process.env.BLOG_REVALIDATE_SECRET?.trim();
  if (!expectedSecret) {
    return NextResponse.json(
      { error: "BLOG_REVALIDATE_SECRET is not configured on the server." },
      { status: 503 },
    );
  }

  const provided =
    request.headers.get("x-revalidate-secret")?.trim() ??
    request.nextUrl.searchParams.get("secret")?.trim() ??
    "";

  if (!provided || !safeEqual(provided, expectedSecret)) {
    return NextResponse.json({ error: "Invalid revalidate secret." }, { status: 401 });
  }

  let slugs: string[] = [];
  try {
    const body = (await request.json()) as { slugs?: unknown };
    if (Array.isArray(body?.slugs)) {
      slugs = body.slugs.filter((s): s is string => typeof s === "string" && s.trim().length > 0);
    }
  } catch {
    // Empty body is valid — still revalidates global blog index and layout
  }

  revalidateTag("blog-index");
  revalidateTag("blog-graph");
  for (const slug of slugs.slice(0, 200)) {
    revalidateTag(`blog-post:${slug}`);
  }

  revalidatePath("/", "page");
  revalidatePath("/blog", "layout");

  return NextResponse.json({
    revalidated: true,
    tags: ["blog-index", "blog-graph", ...slugs.slice(0, 200).map((s) => `blog-post:${s}`)],
    timestamp: Date.now(),
  });
}
