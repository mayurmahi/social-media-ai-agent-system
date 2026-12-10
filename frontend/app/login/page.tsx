"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AUTH_STORAGE_KEY } from "@/components/orbitData";

export default function AdminLoginPage() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [username, setUsername] = useState("admin@amaize.in");
  const [password, setPassword] = useState("amaize@123");
  const [company, setCompany] = useState("amAIze Workspace");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const cc = cv.getContext("2d");
    if (!cc) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const COLS = ["#ffd7c4", "#ffc2df", "#d8c4ff"];
    let W = 0;
    let H = 0;
    let stars: {
      x: number;
      y: number;
      r: number;
      p: number;
      s: number;
      c: string;
    }[] = [];

    const resize = () => {
      W = cv.width = window.innerWidth;
      H = cv.height = window.innerHeight;
      const count = Math.min(140, (W * H) / 8500);
      stars = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.2 + 0.3,
        p: Math.random() * 6.28,
        s: Math.random() * 1.2 + 0.4,
        c: COLS[i % 3],
      }));
    };

    const draw = (t: number) => {
      cc.clearRect(0, 0, W, H);
      for (const s of stars) {
        cc.globalAlpha = 0.22 + 0.5 * (0.5 + 0.5 * Math.sin((t / 1000) * s.s + s.p));
        cc.fillStyle = s.c;
        cc.beginPath();
        cc.arc(s.x, s.y, s.r, 0, 6.283);
        cc.fill();
      }
    };

    resize();
    let rafId = 0;
    let lastDraw = 0;
    const onResize = () => {
      resize();
      draw(0);
    };
    window.addEventListener("resize", onResize);

    if (reduced) {
      draw(0);
    } else {
      const frame = (t: number) => {
        if (!document.hidden && t - lastDraw > 40) {
          lastDraw = t;
          draw(t);
        }
        rafId = requestAnimationFrame(frame);
      };
      rafId = requestAnimationFrame(frame);
    }

    return () => {
      window.removeEventListener("resize", onResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const u = username.trim();
    const p = password.trim();
    if (!u || !p) {
      setError("Please enter both username and password.");
      return;
    }

    setLoading(true);
    // Preview default auth check; accepts default demo login or any non-empty credentials in preview mode
    if (u === "admin@amaize.in" && p !== "amaize@123") {
      setLoading(false);
      setError("Default password for admin@amaize.in is amaize@123");
      return;
    }

    try {
      sessionStorage.removeItem("amaize_auth_bypass");
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({
          username: u,
          company: company.trim() || "Company Workspace",
          loggedInAt: new Date().toISOString(),
        })
      );
    } catch {
      // ignore storage errors
    }

    const ws = company.trim();
    const setupTarget =
      ws && ws !== "amAIze Workspace"
        ? `/setup?workspace=${encodeURIComponent(ws)}`
        : "/setup";

    setTimeout(() => {
      router.push(setupTarget);
    }, 280);
  };

  return (
    <div className="login-wrap">
      <canvas ref={canvasRef} id="st" aria-hidden="true" />

      <div className="login-card">
        <div className="login-top">
          <div>
            <h1>amAIze Orbit</h1>
            <p className="tag">AI-native social media agent team</p>
          </div>
          <span className="pill demo">Demo</span>
        </div>

        <div className="demo-creds">
          <div>
            <b>Default Admin Login (Optional Preview)</b>
            <small>
              Username: <code>admin@amaize.in</code> · Password:{" "}
              <code>amaize@123</code>
            </small>
          </div>
          <button
            type="button"
            className="chip"
            onClick={() => {
              setUsername("admin@amaize.in");
              setPassword("amaize@123");
              setError("");
            }}
          >
            Fill default
          </button>
        </div>

        <form onSubmit={handleSubmit} className="pf">
          <div>
            <label className="flab">Company workspace name</label>
            <input
              className="fin"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g. BDS Robotics or amAIze"
            />
          </div>

          <div>
            <label className="flab">Admin username / email</label>
            <input
              className="fin"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin@amaize.in"
              autoComplete="username"
              required
            />
          </div>

          <div>
            <label className="flab">Password</label>
            <input
              className="fin"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete="current-password"
              required
            />
          </div>

          {error && <p className="login-err">{error}</p>}

          <button type="submit" className="go" disabled={loading}>
            {loading ? "Opening setup..." : "Sign in & Continue to Setup →"}
          </button>
        </form>

        <div className="login-foot">
          <span>Step 1 · Login → 2 · Setup → 3 · Orbit</span>
          <Link
            href="/setup"
            className="skip-link"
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
      </div>
    </div>
  );
}
