import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import type { NameEntry } from "@/lib/types";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  const { surname, picks }: { surname: string; picks: NameEntry[] } = await req.json();

  // Cache meanings from picks — no need to regenerate for names already seen
  const meaningCache = new Map(picks.map((p) => [p.characters, p]));

  const picksDesc = picks
    .map((p) => `- ${p.characters} (${p.pinyin})`)
    .join("\n");

  const prompt = `You are an expert in Chinese names, culture, and naming philosophy.

The user has the surname "${surname}". Through three rounds of selections, they chose these names:
${picksDesc}

Pick the best 3 names to recommend (from their picks or a new name if it fits their taste perfectly).
For each, write a warm personal "reason" (2 sentences) explaining why it suits them.
If recommending a new name not in the list above, also provide its "meaning". Otherwise omit "meaning".

Also include a "source" field ONLY if the name has a genuinely notable origin — e.g. a specific ancient text (诗经, 楚辞, 论语), a classical poem with its title, a famous historical figure who bore this name, or a fengshui/五行 principle. Be specific and cite it precisely. Omit "source" entirely for modern or generic names with no notable origin.

Return ONLY valid JSON:
{
  "results": [
    {
      "characters": "明远",
      "pinyin": "Míng Yuǎn",
      "reason": "Your choices share a love for names that feel expansive. 明远 carries that same spirit — clear-minded and far-reaching.",
      "meaning": "only include for NEW names not in the picks list",
      "source": "《诗经·小雅》— '明明在下，赫赫在上'"
    }
  ]
}`;

  try {
    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 800,
      messages: [{ role: "user", content: prompt }],
    });

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "No response" }, { status: 500 });
    }

    const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({ error: "Invalid format" }, { status: 500 });
    }

    const { results } = JSON.parse(jsonMatch[0]) as {
      results: { characters: string; pinyin: string; reason: string; meaning?: string; source?: string }[];
    };

    // Merge cached meanings — LLM only fills meaning for truly new names
    const merged = results.map((r) => {
      const cached = meaningCache.get(r.characters);
      return {
        characters: r.characters,
        pinyin: cached?.pinyin ?? r.pinyin,
        meaning: cached?.meaning ?? r.meaning ?? "",
        reason: r.reason,
        ...(r.source ? { source: r.source } : {}),
      };
    });

    return NextResponse.json({ results: merged });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Generation failed" }, { status: 500 });
  }
}
