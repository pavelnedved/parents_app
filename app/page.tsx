"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { NameCategory } from "@/lib/types";

export default function Home() {
  const [surname, setSurname] = useState("");
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0); // 0-100
  const [error, setError] = useState("");
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const s = surname.trim();
    if (!s) return;

    setLoading(true);
    setError("");
    setProgress(0);

    // Fake smooth animation: crawl to 80% while real work happens
    let fakeP = 0;
    const ticker = setInterval(() => {
      fakeP = Math.min(fakeP + Math.random() * 4, 80);
      setProgress(Math.round(fakeP));
    }, 300);

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ surname: s }),
      });

      if (!res.ok || !res.body) throw new Error("Failed");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      const categories: NameCategory[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const lines = decoder.decode(value).split("\n").filter(Boolean);
        for (const line of lines) {
          const { category } = JSON.parse(line);
          categories.push(category);
          // Each of 6 categories = real bump toward 90%
          setProgress(Math.round(80 + (categories.length / 6) * 10));
        }
      }

      clearInterval(ticker);
      setProgress(95);

      // Kick off round 1 elicitation while user sees "95%"
      const picks: never[] = [];
      const elicitRes = await fetch("/api/elicit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ surname: s, round: 1, picks }),
      });
      const elicitData = await elicitRes.json();

      setProgress(100);
      sessionStorage.setItem("surname", s);
      sessionStorage.setItem("categories", JSON.stringify(categories));
      sessionStorage.setItem("picks", JSON.stringify([]));
      sessionStorage.setItem("round1", JSON.stringify(elicitData.candidates));

      // Brief pause to show 100% then navigate
      await new Promise((r) => setTimeout(r, 400));
      router.push("/elicit?round=1");
    } catch {
      clearInterval(ticker);
      setError("Something went wrong. Please try again.");
      setLoading(false);
      setProgress(0);
    }
  }

  const loadingMessages = [
    "Consulting the classics…",
    "Searching ancient poetry…",
    "Balancing strokes and tones…",
    "Gathering auspicious characters…",
    "Almost ready…",
  ];
  const msgIndex = Math.min(Math.floor(progress / 20), loadingMessages.length - 1);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-10">
      <div className="text-center">
        <h1 className="text-5xl mb-3" style={{ color: "var(--red)" }}>为你的宝宝起名</h1>
        <p className="text-lg" style={{ color: "var(--muted)" }}>
          Find a meaningful Chinese name for your baby
        </p>
      </div>

      {!loading ? (
        <form onSubmit={handleSubmit} className="w-full max-w-sm flex flex-col gap-5">
          <div>
            <label className="block text-sm mb-2" style={{ color: "var(--muted)" }}>
              Family surname (姓)
            </label>
            <input
              type="text"
              value={surname}
              onChange={(e) => setSurname(e.target.value)}
              placeholder="e.g. 李 or 王"
              maxLength={3}
              className="w-full text-2xl text-center py-4 px-6 rounded-xl border-2 outline-none transition-all"
              style={{ background: "var(--card)", borderColor: "var(--border)", color: "var(--ink)" }}
              onFocus={(e) => (e.target.style.borderColor = "var(--red)")}
              onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
              required
            />
          </div>

          {error && <p className="text-sm text-center" style={{ color: "var(--red)" }}>{error}</p>}

          <button
            type="submit"
            disabled={!surname.trim()}
            className="py-4 rounded-xl text-white text-lg font-medium transition-opacity disabled:opacity-50"
            style={{ background: "var(--red)" }}
          >
            Find Names →
          </button>
        </form>
      ) : (
        <div className="w-full max-w-sm space-y-5 text-center">
          <p className="text-2xl" style={{ color: "var(--ink)" }}>
            Finding names for <strong>{surname}</strong>
          </p>

          {/* Progress bar */}
          <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${progress}%`, background: "var(--red)" }}
            />
          </div>

          <p className="text-sm" style={{ color: "var(--muted)" }}>
            {loadingMessages[msgIndex]}
          </p>
        </div>
      )}

      {!loading && (
        <p className="text-xs text-center max-w-xs leading-relaxed" style={{ color: "var(--muted)" }}>
          We&apos;ll curate a selection of names, then help narrow down your favorites through three quick rounds.
        </p>
      )}
    </div>
  );
}
