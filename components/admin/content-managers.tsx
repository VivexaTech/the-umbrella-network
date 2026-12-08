'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { LinkedInPost, Testimonial } from '@/lib/types';

async function readImage(file: File) {
  if (file.size > 350_000) throw new Error('Use an image under 350 KB, or paste an image URL.');
  const data = await file.arrayBuffer();
  const bytes = new Uint8Array(data);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return `data:${file.type};base64,${btoa(binary)}`;
}

const emptyLinkedInForm = {
  author_name: '',
  avatar_url: '',
  content: '',
  media_url: '',
  profile_url: '',
  post_url: '',
  posted_at: '',
  status: 'published' as LinkedInPost['status'],
};

export function LinkedInManager({ posts }: { posts: LinkedInPost[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(emptyLinkedInForm);
  const [message, setMessage] = useState<string | null>(null);

  function load(post?: LinkedInPost) {
    if (!post) {
      setEditing(null);
      setForm(emptyLinkedInForm);
      return;
    }
    setEditing(post.id);
    setForm({
      author_name: post.author_name,
      avatar_url: post.avatar_url || '',
      content: post.content,
      media_url: post.media_url || '',
      profile_url: post.profile_url || '',
      post_url: post.post_url,
      posted_at: post.posted_at ? post.posted_at.slice(0, 10) : '',
      status: post.status,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">LinkedIn posts</h1>
        {editing && (
          <button
            type="button"
            onClick={() => load()}
            className="bg-slate-200 text-slate-800 text-sm font-bold px-4 py-2 rounded-xl"
          >
            Cancel edit
          </button>
        )}
      </div>
      {message && <p className="text-sm bg-slate-900 text-white rounded-xl px-3 py-2">{message}</p>}
      <form
        className="bg-white border border-slate-200 rounded-2xl p-4 grid gap-3"
        onSubmit={async (event) => {
          event.preventDefault();
          const formEl = event.currentTarget;
          const formData = new FormData(formEl);
          try {
            const avatarFile = formData.get('avatar_file');
            const mediaFile = formData.get('media_file');
            let avatar = form.avatar_url;
            let media = form.media_url;
            if (avatarFile instanceof File && avatarFile.size > 0) avatar = await readImage(avatarFile);
            if (mediaFile instanceof File && mediaFile.size > 0) media = await readImage(mediaFile);
            const response = await fetch(editing ? `/api/admin/linkedin/${editing}` : '/api/admin/linkedin', {
              method: editing ? 'PUT' : 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ...form,
                avatar_url: avatar,
                media_url: media,
              }),
            });
            const data = (await response.json()) as { error?: string };
            setMessage(data.error || (editing ? 'Post updated.' : 'Post saved.'));
            if (response.ok) {
              formEl.reset();
              load();
              router.refresh();
            }
          } catch (error) {
            setMessage(error instanceof Error ? error.message : 'Could not save the post.');
          }
        }}
      >
        <input
          name="author_name"
          required
          placeholder="Student name"
          value={form.author_name}
          onChange={(e) => setForm({ ...form, author_name: e.target.value })}
          className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
        />
        <textarea
          name="content"
          required
          placeholder="Post content"
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          className="border border-slate-300 rounded-xl px-3 py-2 text-sm min-h-24"
        />
        <input
          name="post_url"
          required
          type="url"
          placeholder="Direct LinkedIn post URL"
          value={form.post_url}
          onChange={(e) => setForm({ ...form, post_url: e.target.value })}
          className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
        />
        <input
          name="profile_url"
          type="url"
          placeholder="LinkedIn profile URL (optional)"
          value={form.profile_url}
          onChange={(e) => setForm({ ...form, profile_url: e.target.value })}
          className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
        />
        <input
          name="avatar_url"
          placeholder="Profile picture URL"
          value={form.avatar_url}
          onChange={(e) => setForm({ ...form, avatar_url: e.target.value })}
          className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
        />
        <input name="avatar_file" type="file" accept="image/*" className="text-sm" />
        <input
          name="media_url"
          placeholder="Post image URL"
          value={form.media_url}
          onChange={(e) => setForm({ ...form, media_url: e.target.value })}
          className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
        />
        <input name="media_file" type="file" accept="image/*" className="text-sm" />
        <input
          name="posted_at"
          type="date"
          value={form.posted_at}
          onChange={(e) => setForm({ ...form, posted_at: e.target.value })}
          className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
        />
        <select
          name="status"
          value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value as LinkedInPost['status'] })}
          className="border border-slate-300 rounded-xl px-3 py-2 text-sm"
        >
          <option value="published">Published</option>
          <option value="hidden">Hidden</option>
        </select>
        <button className="bg-blue-600 text-white font-bold rounded-xl py-3">
          {editing ? 'Update post' : 'Add post'}
        </button>
      </form>
      <div className="space-y-3">
        {posts.map((post) => (
          <article key={post.id} className="bg-white border border-slate-200 rounded-2xl p-4">
            <div className="flex justify-between gap-3">
              <div>
                <div className="font-bold">
                  {post.author_name}{' '}
                  <span className="text-xs font-semibold text-slate-400">({post.status})</span>
                </div>
                <p className="text-sm text-slate-600 mt-1 line-clamp-3">{post.content}</p>
                <a href={post.post_url} className="text-xs font-semibold text-blue-700" target="_blank" rel="noreferrer">Open post</a>
              </div>
              <div className="flex items-start gap-3 shrink-0">
                <button
                  type="button"
                  className="text-xs font-bold text-blue-700"
                  onClick={() => load(post)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="text-xs font-bold text-red-700"
                  onClick={async () => {
                    await fetch(`/api/admin/linkedin/${post.id}`, { method: 'DELETE' });
                    if (editing === post.id) load();
                    router.refresh();
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

export function TestimonialManager({ testimonials }: { testimonials: Testimonial[] }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Testimonials</h1>
      {message && <p className="text-sm bg-slate-900 text-white rounded-xl px-3 py-2">{message}</p>}
      <form
        className="bg-white border border-slate-200 rounded-2xl p-4 grid gap-3"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const response = await fetch('/api/admin/testimonials', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              student_name: form.get('student_name'),
              firm: form.get('firm'),
              domain: form.get('domain'),
              testimonial: form.get('testimonial'),
              status: form.get('status'),
            }),
          });
          const data = (await response.json()) as { error?: string };
          setMessage(data.error || 'Testimonial saved.');
          if (response.ok) {
            event.currentTarget.reset();
            router.refresh();
          }
        }}
      >
        <input name="student_name" required placeholder="Student name" className="border border-slate-300 rounded-xl px-3 py-2 text-sm" />
        <div className="grid sm:grid-cols-2 gap-3">
          <input name="firm" placeholder="Firm" className="border border-slate-300 rounded-xl px-3 py-2 text-sm" />
          <input name="domain" placeholder="Domain" className="border border-slate-300 rounded-xl px-3 py-2 text-sm" />
        </div>
        <textarea name="testimonial" required placeholder="Testimonial" className="border border-slate-300 rounded-xl px-3 py-2 text-sm min-h-24" />
        <select name="status" className="border border-slate-300 rounded-xl px-3 py-2 text-sm">
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <button className="bg-blue-600 text-white font-bold rounded-xl py-3">Add testimonial</button>
      </form>
      <div className="space-y-3">
        {testimonials.map((item) => (
          <article key={item.id} className="bg-white border border-slate-200 rounded-2xl p-4">
            <div className="flex justify-between gap-3">
              <div>
                <div className="font-bold">{item.student_name} · {item.firm}</div>
                <p className="text-sm text-slate-600 mt-1">{item.testimonial}</p>
                <p className="text-xs text-slate-400 mt-1">{item.status}</p>
              </div>
              <button
                type="button"
                className="text-xs font-bold text-red-700"
                onClick={async () => {
                  await fetch(`/api/admin/testimonials/${item.id}`, { method: 'DELETE' });
                  router.refresh();
                }}
              >
                Remove
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
