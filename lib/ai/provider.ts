// Picks the change detector from AI_PROVIDER: "openai" (default) or "mock".
import { createOpenAiDetector } from "@/lib/ai/openai-detector";
import { ruleBasedDetector } from "@/lib/ai/rule-parser";
import type { ChangeDetector } from "@/lib/ai/schema";

export function getDetector(): ChangeDetector {
  return process.env.AI_PROVIDER === "mock" ? ruleBasedDetector : createOpenAiDetector();
}
