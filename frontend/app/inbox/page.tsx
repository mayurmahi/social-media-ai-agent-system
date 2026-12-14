"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { API_BASE_URL } from "@/lib/api";

type Post = { id: string; status: string; topic: string | null; scheduledFor: string | null };
type Comment = { id: string; status: string; authorName: string; commentText: string; draftReply: string };

async function call<T>(path: string, body?: object): Promise<T> {
  const res = await fetch(`${API_BASE_URL}/api${path}`, {
    credentials: "include",
    ...(body && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  if (res.status === 401) window.location.assign("/login");
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);
  return data as T;
}

const isFuture = (iso: string) => new Date(iso).getTime() > Date.now() + 120_000;

export default function InboxPage() {
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [msg, setMsg] = useState("");

  const load = useCallback(async (id: string) => {
    const [p, c] = await Promise.all([
      call<Post[]>(`/posts?companyId=${id}`),
      call<Comment[]>(`/engage/comments?companyId=${id}`),
    ]);
    setPosts(p.filter((x) => x.status === "pending_approval"));
    setComments(c.filter((x) => x.status === "pending_approval"));
  }, []);

  useEffect(() => {
    call<{ id: string; name: string }[]>("/companies")
      .then((list) => {
        setCompanies(list);
        const wanted = new URLSearchParams(window.location.search).get("companyId");
        setCompanyId(wanted || list[0]?.id || "");
      })
      .catch((e) => setMsg(e.message));
  }, []);

  useEffect(() => {
    if (!companyId) return;
    const timer = setTimeout(() => void load(companyId).catch((e) => setMsg(e.message)), 0);
    return () => clearTimeout(timer);
  }, [companyId, load]);

  const act = (path: string, body: object) => {
    setMsg("");
    call(path, body)
      .then(() => load(companyId))
      .catch((e) => setMsg(e.message));
  };

  const approve = (p: Post) => {
    const future = p.scheduledFor && isFuture(p.scheduledFor);
    act(`/posts/${p.id}/approve`, future
      ? { publishMode: "schedule", scheduledFor: p.scheduledFor }
      : { publishMode: "now" });
  };

  return (
    <main style={{ maxWidth: 640, margin: "0 auto", padding: 20 }}>
      <Link href="/">← Dashboard</Link>
      <h1>Approvals Inbox</h1>
      <select className="fin" value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
        {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      {msg && <p className="login-err">{msg}</p>}
      {!posts.length && !comments.length && <p>Nothing waiting for you.</p>}

      {posts.map((p) => (
        <div key={p.id} className="qa-warn" style={{ marginTop: 12 }}>
          <b>Video: {p.topic || "Untitled"}</b>
          <p>{p.scheduledFor ? `Planned: ${new Date(p.scheduledFor).toLocaleString()}` : "Publishes on approval"}</p>
          <Link href={`/posts/${p.id}`} className="chip">Preview / edit / reject</Link>{" "}
          <button type="button" className="chip on" onClick={() => approve(p)}>Approve</button>
        </div>
      ))}

      {comments.map((c) => (
        <div key={c.id} className="qa-warn" style={{ marginTop: 12 }}>
          <b>{c.authorName}:</b> {c.commentText}
          <p>Reply: {c.draftReply}</p>
          <button type="button" className="chip on" onClick={() => act(`/engage/comments/${c.id}/approve`, {})}>Send</button>{" "}
          <button type="button" className="chip" onClick={() => act(`/engage/comments/${c.id}/ignore`, {})}>Ignore</button>
        </div>
      ))}
    </main>
  );
}
