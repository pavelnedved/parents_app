"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { NameEntry } from "@/lib/types";

function ElicitContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const round = parseInt(searchParams.get("round") || "1");

  const [surname, setSurname] = useState("");
  const [gender, setGender] = useState("boy");
  const [nameLength, setNameLength] = useState("2");
  const [candidates, setCandidates] = useState<NameEntry[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const s = sessionStorage.getItem("surname");
    if (!s) { router.replace("/"); return; }
    setSurname(s);
    setGender(sessionStorage.getItem("gender") || "boy");
    setNameLength(sessionStorage.getItem("nameLength") || "2");

    const roundData = sessionStorage.getItem(`round${round}`);
    if (!roundData) { router.replace("/"); return; }

    const all: NameEntry[] = JSON.parse(roundData);
    const targetLength = parseInt(sessionStorage.getItem("nameLength") || "2");
    // Filter client-side as a safety net in case LLM slips
    const filtered = all.filter((n) => n.characters.length === targetLength);
    setCandidates(filtered.length >= 3 ? filtered : all);
    setSelected(new Set());
    setLoading(false);
  }, [round, router]);

  function toggleSelect(i: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(i)) {
        next.delete(i);
      } else if (next.size < 3) {
        next.add(i);
      }
      return next;
    });
  }

  async function handleNext() {
    if (selected.size === 0) return;
    setLoading(true);

    const newPicks = [...selected].map((i) => candidates[i]);
    const existingPicks: NameEntry[] = JSON.parse(sessionStorage.getItem("picks") || "[]");
    const allPicks = [...existingPicks, ...newPicks];
    sessionStorage.setItem("picks", JSON.stringify(allPicks));

    try {
      if (round < 3) {
        const res = await fetch("/api/elicit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ surname, round: round + 1, picks: allPicks, gender, nameLength }),
        });
        if (!res.ok) throw new Error("elicit failed");
        const data = await res.json();
        sessionStorage.setItem(`round${round + 1}`, JSON.stringify(data.candidates));
        router.push(`/elicit?round=${round + 1}`);
      } else {
        const res = await fetch("/api/results", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ surname, picks: allPicks }),
        });
        if (!res.ok) throw new Error("results failed");
        const data = await res.json();
        sessionStorage.setItem("results", JSON.stringify(data.results));
        router.push("/results");
      }
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  }

  const roundLabels = ["", "First impressions", "Narrowing down", "Final refinement"];
  const roundColors = ["", "#c0392b", "#8b6914", "#1a5c3a"];

  return (
    <div className="space-y-8">
      <div className="text-center">
        <div className="flex justify-center gap-2 mb-4">
          {[1, 2, 3].map((r) => (
            <div
              key={r}
              className="h-2 rounded-full transition-all"
              style={{
                width: r <= round ? "3rem" : "1rem",
                background: r <= round ? "var(--red)" : "var(--border)",
              }}
            />
          ))}
        </div>
        <p className="text-sm mb-1" style={{ color: "var(--muted)" }}>Round {round} of 3</p>
        <h1 className="text-2xl" style={{ color: roundColors[round] }}>
          {roundLabels[round]}
        </h1>
        <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>
          Pick up to 3 names you like — or as few as 1
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {candidates.map((name, i) => {
          const isSelected = selected.has(i);
          const isDisabled = !isSelected && selected.size >= 3;
          return (
            <button
              key={i}
              onClick={() => toggleSelect(i)}
              disabled={isDisabled}
              className="rounded-2xl p-5 text-left border-2 transition-all duration-150"
              style={{
                background: isSelected ? "var(--red)" : "var(--card)",
                borderColor: isSelected ? "var(--red)" : "var(--border)",
                color: isSelected ? "white" : "var(--ink)",
                opacity: isDisabled ? 0.4 : 1,
                transform: isSelected ? "scale(1.02)" : "scale(1)",
              }}
            >
              <div className="text-3xl mb-2">{surname}{name.characters}</div>
              <div
                className="text-sm font-medium"
                style={{ color: isSelected ? "rgba(255,255,255,0.85)" : "var(--gold)" }}
              >
                {name.pinyin}
              </div>
              {isSelected && <div className="mt-3 text-xs font-bold opacity-80">✓</div>}
            </button>
          );
        })}
      </div>

      <div className="flex justify-center">
        <button
          onClick={handleNext}
          disabled={selected.size === 0 || loading}
          className="px-8 py-4 rounded-full text-white text-lg font-medium shadow-md transition-opacity disabled:opacity-40"
          style={{ background: "var(--red)" }}
        >
          {loading
            ? round < 3 ? "Preparing next round…" : "Generating recommendations…"
            : round < 3
            ? `Next Round (${selected.size} selected) →`
            : `Get My Recommendations (${selected.size} selected) →`}
        </button>
      </div>
    </div>
  );
}

export default function ElicitPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-[60vh]"><p style={{ color: "var(--muted)" }}>Loading…</p></div>}>
      <ElicitContent />
    </Suspense>
  );
}
