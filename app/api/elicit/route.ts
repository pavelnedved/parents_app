import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import type { NameEntry } from "@/lib/types";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  const { surname, round, picks }: { surname: string; round: number; picks: NameEntry[] } =
    await req.json();

  const picksDesc =
    picks.length === 0
      ? "No preferences established yet — this is the first round."
      : `The user has liked these names so far:\n${picks
          .map((p) => `- ${p.characters} (${p.pinyin}): ${p.meaning}`)
          .join("\n")}`;

  const roundDesc =
    round === 1
      ? "This is Round 1. Show a broad, diverse mix across different styles."
      : round === 2
      ? "This is Round 2. Lean toward names similar to what the user liked, but also explore adjacent styles."
      : "This is Round 3. Narrow in closely on the user's taste — these should feel like refined, near-final candidates.";

  const prompt = `You are an expert in Chinese names and culture.

Surname: "${surname}"
${picksDesc}
${roundDesc}

Generate exactly 9 Chinese given names as candidates for this elicitation round.
Each name should be 1-2 characters. Make them distinct from each other — varied in feel, meaning, and character choice.

Return ONLY valid JSON:
{
  "candidates": [
    {
      "characters": "晨曦",
      "pinyin": "Chén Xī",
      "meaning": "The glow of dawn — symbolizing a bright, hopeful beginning",
      "category": "nature"
    }
  ]
}

Pinyin must use tone marks. Meanings should be evocative and concise.`;

  try {
    const response = await client.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 1500,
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

    return NextResponse.json(JSON.parse(jsonMatch[0]));
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Generation failed" }, { status: 500 });
  }
}
