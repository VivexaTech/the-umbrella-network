import { requireAdmin } from "@/lib/auth/guard";
import { getStore } from "@/lib/db";
import { jsonError, jsonOk } from "@/lib/http";
import { z } from "zod";

const updateSchema = z.object({
  author_name: z.string().trim().min(2).max(80).optional(),
  avatar_url: z.string().trim().max(500000).optional(),
  content: z.string().trim().min(2).max(3000).optional(),
  media_url: z.string().trim().max(500000).optional(),
  profile_url: z.string().trim().optional(),
  post_url: z.string().trim().url("Enter the direct LinkedIn post URL.").optional(),
  posted_at: z.string().trim().optional(),
  status: z.enum(["published", "hidden"]).optional(),
});

export const dynamic = "force-dynamic";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const { id } = await params;
  const store = await getStore();
  await store.deleteLinkedInPost(id);
  return jsonOk({ deleted: true });
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const { id } = await params;
  const store = await getStore();
  const posts = await store.listLinkedInPosts(false);
  const existing = posts.find((post) => post.id === id);
  if (!existing) return jsonError("Post not found.", 404);
  const parsed = updateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message || "Check the LinkedIn post details.");
  const post = await store.saveLinkedInPost({
    ...existing,
    ...parsed.data,
    posted_at: parsed.data.posted_at || existing.posted_at,
    id: existing.id,
    created_at: existing.created_at,
    updated_at: new Date().toISOString(),
  });
  return jsonOk({ post });
}
