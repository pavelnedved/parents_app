import Anthropic from "@anthropic-ai/sdk";
import { NextRequest } from "next/server";
import type { NameCategory } from "@/lib/types";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const CATEGORIES = [
  { id: "historical", label: "历史经典", description: "Names from history's great figures", theme: "famous historical figures in Chinese history — scholars, poets, generals, emperors" },
  { id: "popular",    label: "当代流行", description: "Trending names in modern China",      theme: "names trending in China in the past 5-10 years, modern and fresh-sounding" },
  { id: "poetry",     label: "诗经楚辞", description: "Characters drawn from classical verse", theme: "characters from 诗经, 楚辞, Tang poetry (李白, 杜甫, etc.) or Song ci" },
  { id: "fengshui",   label: "风水命理", description: "Balanced for five elements & strokes", theme: "五行 (five elements) balance and auspicious stroke counts — names chosen for fortune and harmony" },
  { id: "meaning",    label: "寓意美好", description: "Exceptionally auspicious meanings",    theme: "characters with the most beautiful, positive, auspicious meanings — prosperity, wisdom, grace, virtue" },
  { id: "nature",     label: "自然意象", description: "Evoking mountains, rivers, and sky",   theme: "characters evoking natural imagery — mountains, rivers, seasons, stars, wind, moon" },
];

async function fetchCategory(surname: string, cat: typeof CATEGORIES[0], genderDesc: string, lengthDesc: string): Promise<NameCategory> {
  const prompt = `You are an expert in Chinese names, culture, and classical literature.

Generate exactly 5 Chinese given names for ${genderDesc} with the surname "${surname}". Each given name must be ${lengthDesc} long.
Category: ${cat.label} — focus on ${cat.theme}.

All names must pair well with "${surname}" and be genuine, culturally appropriate Chinese names.

Return ONLY valid JSON:
{
  "names": [
    {
      "characters": "子谦",
      "pinyin": "Zǐ Qiān",
      "meaning": "Virtuous and humble, echoing the Confucian ideal of moral refinement",
      "category": "${cat.id}"
    }
  ]
}

Pinyin must use proper tone marks. Meanings should be rich but concise (1-2 sentences).`;

  const response = await client.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 1200,
    messages: [{ role: "user", content: prompt }],
  });

  const textBlock = response.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") throw new Error("No text response");

  const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("No JSON in response");

  const { names } = JSON.parse(jsonMatch[0]);
  return { id: cat.id, label: cat.label, description: cat.description, names };
}

export async function POST(req: NextRequest) {
  const { surname, gender, nameLength } = await req.json();
  if (!surname) {
    return new Response(JSON.stringify({ error: "surname required" }), { status: 400 });
  }
  const genderDesc = gender === "girl" ? "a girl" : "a boy";
  const lengthDesc = nameLength === "1" ? "exactly 1 character" : "exactly 2 characters";

  // Stream results back as each category completes
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const promises = CATEGORIES.map((cat) =>
        fetchCategory(surname, cat, genderDesc, lengthDesc).then((category) => {
          // Send each category as it arrives
          controller.enqueue(encoder.encode(JSON.stringify({ category }) + "\n"));
        }).catch((err) => {
          console.error(`Failed category ${cat.id}:`, err);
        })
      );
      await Promise.all(promises);
      controller.close();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
