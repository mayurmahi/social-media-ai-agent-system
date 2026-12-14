"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AUTH_STORAGE_KEY } from "@/components/orbitData";
import { listCompanies, loginAdmin } from "@/lib/api";

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const u = username.trim();
    const p = password.trim();
    if (!u || !p) {
      setError("Please enter both username/email and password.");
      return;
    }

    setLoading(true);
    try {
      await loginAdmin(u, p);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setLoading(false);
      return;
    }

    try {
      sessionStorage.removeItem("amaize_auth_bypass");
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({
          username: u,
          company: "Company Workspace",
          loggedInAt: new Date().toISOString(),
        })
      );
    } catch {
      // ignore storage errors
    }

    try {
      const companies = await listCompanies();
      if (companies.length > 0) {
        router.push("/");
      } else {
        router.push("/setup?mode=first");
      }
    } catch {
      router.push("/setup?mode=first");
    }
  };

  return (
    <div className="wrap login">
      <form className="login-card" onSubmit={(e) => void handleSubmit(e)}>
        <div className="brand">
          <span className="mark">a</span>
          <div>
            <strong>amAIze Orbit</strong>
            <small>AI-native social media agent team</small>
          </div>
        </div>

        <div>
          <h2>Sign in</h2>
        </div>
        <p className="sub">Use the account created for your company.</p>

        <div className="field">
          <label htmlFor="l-em">Username or email</label>
          <input
            className="input"
            id="l-em"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="admin or you@company.com"
            autoComplete="username"
            required
          />
        </div>

        <div className="field">
          <label htmlFor="l-pw">Password</label>
          <input
            className="input"
            id="l-pw"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </div>

        {error && <p className="msg-err">{error}</p>}

        <button className="btn primary lg" type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign in →"}
        </button>

        <div className="foot">
          <span>First sign in? You will set up your company once, right after this.</span>
          <Link
            href="/setup?mode=first"
            style={{ color: "var(--accent-ink)", fontWeight: 600, textDecoration: "none" }}
            onClick={() => {
              try {
                sessionStorage.setItem("amaize_auth_bypass", "1");
              } catch {
                // ignore
              }
            }}
          >
            Skip to Setup →
          </Link>
        </div>
      </form>
    </div>
  );
}
