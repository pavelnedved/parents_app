"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { NameCategory } from "@/lib/types";

export default function CategoriesPage() {
  const [surname, setSurname] = useState("");
  const [categories, setCategories] = useState<NameCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const s = sessionStorage.getItem("surname");
    const c = sessionStorage.getItem("categories");
    if (!s || !c) {
      router.replace("/");
      return;
    }
    setSurname(s);
    setCategories(JSON.parse(c));
  }, [router]);

  async function startElicitation() {
    setLoading(true);
    const surname = sessionStorage.getItem("surname")!;
    const picks = JSON.parse(sessionStorage.getItem("picks") || "[]");

    const res = await fetch("/api/elicit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ surname, round: 1, picks }),
    });
    const data = await res.json();
    sessionStorage.setItem("round1", JSON.stringify(data.candidates));
    router.push("/elicit?round=1");
  }

  if (!categories.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p style={{ color: "var(--muted)" }}>Loading…</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div className="text-center">
        <h1 className="text-3xl mb-2" style={{ color: "var(--red)" }}>
          Names for <span className="font-bold">{surname}</span>
        </h1>
        <p style={{ color: "var(--muted)" }}>
          Explore names by category, then we&apos;ll help you narrow down your favorites
        </p>
      </div>

      <div className="space-y-8">
        {categories.map((cat) => (
          <section key={cat.id}>
            <div className="mb-3">
              <h2 className="text-xl font-semibold">{cat.label}</h2>
              <p className="text-sm" style={{ color: "var(--muted)" }}>{cat.description}</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {cat.names.map((name, i) => (
                <div
                  key={i}
                  className="rounded-xl p-4 border"
                  style={{ background: "var(--card)", borderColor: "var(--border)" }}
                >
                  <div className="text-2xl mb-1">{surname}{name.characters}</div>
                  <div className="text-sm" style={{ color: "var(--gold)" }}>{name.pinyin}</div>
                  <div className="text-xs mt-2 leading-relaxed" style={{ color: "var(--muted)" }}>
                    {name.meaning}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="sticky bottom-6 flex justify-center pt-4">
        <button
          onClick={startElicitation}
          disabled={loading}
          className="px-8 py-4 rounded-full text-white text-lg font-medium shadow-lg transition-opacity disabled:opacity-60"
          style={{ background: "var(--red)" }}
        >
          {loading ? "Preparing round 1…" : "Start Picking Favorites →"}
        </button>
      </div>
    </div>
  );
}
