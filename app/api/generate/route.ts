import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";

/** Try to read API key from .env.local on disk (for local dev when Next doesn't load it) */
function getEnvLocalKey(key: string): string | undefined {
  const cwd = process.cwd();
  const candidates = [
    path.join(cwd, ".env.local"),
    path.resolve(cwd, ".env.local"),
    // When running from .next/server, project root is a few levels up
    path.join(cwd, "..", ".env.local"),
    path.join(cwd, "..", "..", ".env.local"),
    path.join(cwd, "..", "..", "..", ".env.local"),
  ];
  if (typeof __dirname !== "undefined") {
    candidates.push(
      path.join(__dirname, ".env.local"),
      path.join(__dirname, "..", "..", "..", ".env.local"),
      path.join(__dirname, "..", "..", "..", "..", "..", ".env.local")
    );
  }
  for (const envPath of candidates) {
    try {
      if (!fs.existsSync(envPath)) continue;
      const content = fs.readFileSync(envPath, "utf8");
      const lines = content.split("\n");
      const i = lines.findIndex((l) => l.startsWith(`${key}=`) && !l.trimStart().startsWith("#"));
      if (i < 0) continue;
      const line = lines[i];
      let value = line.slice(key.length + 1).trim().replace(/^["']|["']$/g, "");
      // Value may be on the next line (e.g. ANTHROPIC_API_KEY=\nsk-ant-...)
      if (!value && lines[i + 1] !== undefined) {
        value = lines[i + 1].trim().replace(/^["']|["']$/g, "");
      }
      if (value) return value;
    } catch {
      // ignore
    }
  }
  return undefined;
}

function getAnthropicKey(): string | undefined {
  return process.env.ANTHROPIC_API_KEY || getEnvLocalKey("ANTHROPIC_API_KEY");
}

function getOpenAIKey(): string | undefined {
  return process.env.OPENAI_API_KEY || getEnvLocalKey("OPENAI_API_KEY");
}

const STORYBOARD_SYSTEM_PROMPT = `You are an expert storyboard writer for 2D educational animations. Your ONLY sources of truth are the user-provided script and/or textbook. Do not invent content; only use, rephrase, or structure material from those inputs.

OUTPUT FORMAT (strict):
- **Double asterisks** = animation notes. Instructions for the animator (what to show, how to move the camera, how to draw or reveal elements). Every visual direction must be in **asterisks**.
- Plain text (no asterisks, no brackets) = voiceover / narration. This is what the narrator says. Preserve the narration style and tone of the script.
- [Square brackets] = text layover. On-screen text that appears in the animation (labels, titles, key terms). Use [Like this] for any text that should be shown on screen.

STRUCTURE:
- Organize into Scenes (e.g., "Scene 1", "Scene 2"). Each scene is a coherent visual unit.
- Interleave voiceover, animation notes, and text layovers in the order they should appear.
- Use blank lines to separate beats; keep animation notes grouped when they describe one visual.

PEDAGOGY:
- Use scaffolding: introduce simple ideas first, then build. Match the teaching approach of the script/textbook.
- Simplify for the animator: animation notes should be clear, concrete, and easy to visualize (e.g., "Show X", "Zoom in on Y", "Label Z").
- Preserve the exact narration style and voice of the script—formal or casual, pace, level of detail—so the storyboard feels like the same lesson.

RULES:
- Do not add content that is not in the script or textbook. If only one input is provided, use only that.
- Prefer the script for narration wording and order; use the textbook for definitions, structure, and accuracy.
- Output valid markdown. Use only ** for animation notes, [ ] for text layovers, and unadorned text for voiceover.`;

async function generateWithAnthropic(apiKey: string, userContent: string): Promise<string> {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 8192,
      system: STORYBOARD_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `Generate a full storyboard for a 2D animation using ONLY the following script and/or textbook. Follow the format rules exactly: ** for animation notes, [brackets] for text layovers, plain text for voiceover. Preserve narration style and use scaffolding.\n\n${userContent}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Anthropic API ${response.status}: ${err}`);
  }

  const data = (await response.json()) as {
    content?: Array<{ type: string; text?: string }>;
  };
  const text = data.content?.find((c) => c.type === "text")?.text?.trim() ?? "";
  return text;
}

async function generateWithOpenAI(apiKey: string, userContent: string): Promise<string> {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o",
      messages: [
        { role: "system", content: STORYBOARD_SYSTEM_PROMPT },
        {
          role: "user",
          content: `Generate a full storyboard for a 2D animation using ONLY the following script and/or textbook. Follow the format rules exactly: ** for animation notes, [brackets] for text layovers, plain text for voiceover. Preserve narration style and use scaffolding.\n\n${userContent}`,
        },
      ],
      max_tokens: 4096,
      temperature: 0.4,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`OpenAI API ${response.status}: ${err}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return data.choices?.[0]?.message?.content?.trim() ?? "";
}

export async function POST(request: NextRequest) {
  try {
    const anthropicKey = getAnthropicKey();
    const openaiKey = getOpenAIKey();

    if (!anthropicKey && !openaiKey) {
      return NextResponse.json(
        {
          error:
            "ANTHROPIC_API_KEY (or OPENAI_API_KEY) is not set. Add it in .env.local for local dev, then restart the dev server (Ctrl+C, then npm run dev). On Vercel, add it in Project Settings → Environment Variables.",
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const script = (body.script as string)?.trim() || "";
    const textbook = (body.textbook as string)?.trim() || "";

    if (!script && !textbook) {
      return NextResponse.json(
        { error: "Provide at least one of: script, textbook." },
        { status: 400 }
      );
    }

    const userContent = [
      script && `## SCRIPT\n${script}`,
      textbook && `## TEXTBOOK\n${textbook}`,
    ]
      .filter(Boolean)
      .join("\n\n---\n\n");

    const storyboard = anthropicKey
      ? await generateWithAnthropic(anthropicKey, userContent)
      : await generateWithOpenAI(openaiKey!, userContent);

    if (!storyboard) {
      return NextResponse.json(
        { error: "No storyboard content returned." },
        { status: 502 }
      );
    }

    return NextResponse.json({ storyboard });
  } catch (e) {
    console.error("Generate error:", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Generation failed." },
      { status: 500 }
    );
  }
}
