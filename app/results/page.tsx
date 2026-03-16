"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { NameEntry } from "@/lib/types";

interface ResultName extends NameEntry {
  reason: string;
  source?: string;
}

export default function ResultsPage() {
  const [surname, setSurname] = useState("");
  const [results, setResults] = useState<ResultName[]>([]);
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const s = sessionStorage.getItem("surname");
    const r = sessionStorage.getItem("results");
    if (!s || !r) { router.replace("/"); return; }
    setSurname(s);
    setResults(JSON.parse(r));
  }, [router]);

  function copyAll() {
    const text = results
      .map((r, i) => `${i + 1}. ${surname}${r.characters} (${r.pinyin})\n   ${r.meaning}\n   ${r.reason}`)
      .join("\n\n");
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (!results.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p style={{ color: "var(--muted)" }}>Loading…</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="text-center">
        <p className="text-sm mb-2" style={{ color: "var(--muted)" }}>Your personalized recommendations</p>
        <h1 className="text-3xl" style={{ color: "var(--red)" }}>
          Perfect names for <span className="font-bold">{surname}</span>
        </h1>
      </div>

      <div className="space-y-5">
        {results.map((result, i) => (
          <div
            key={i}
            className="rounded-2xl p-6 border"
            style={{ background: "var(--card)", borderColor: "var(--border)" }}
          >
            <div className="flex items-start gap-4">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 mt-1"
                style={{ background: "var(--red)", color: "white" }}
              >
                {i + 1}
              </div>
              <div className="flex-1">
                <div className="flex items-baseline gap-3 mb-1">
                  <span className="text-3xl">{surname}{result.characters}</span>
                  <span className="text-base" style={{ color: "var(--gold)" }}>{result.pinyin}</span>
                </div>
                <p className="text-sm mb-3" style={{ color: "var(--muted)" }}>{result.meaning}</p>
                {result.source && (
                  <p className="inline-block text-xs px-2 py-1 rounded-full mb-3 font-medium"
                    style={{ background: "var(--border)", color: "var(--gold)" }}>
                    📖 {result.source}
                  </p>
                )}
                <p className="text-sm leading-relaxed" style={{ color: "var(--ink)", opacity: 0.8 }}>
                  {result.reason}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
        <button
          onClick={copyAll}
          className="px-6 py-3 rounded-full border-2 font-medium transition-all"
          style={{ borderColor: "var(--red)", color: "var(--red)" }}
        >
          {copied ? "✓ Copied!" : "Copy All Names"}
        </button>
        <button
          onClick={() => router.push("/")}
          className="px-6 py-3 rounded-full text-white font-medium"
          style={{ background: "var(--red)" }}
        >
          Start Over
        </button>
      </div>
    </div>
  );
}
