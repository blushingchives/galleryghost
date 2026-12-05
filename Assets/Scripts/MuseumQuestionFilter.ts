import type {Exhibit} from "./MuseumExhibits";

export function normalizeQuestion(text: string): string {
  return text.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}

export function isLikelyQuestion(text: string, exhibit: Exhibit, hasFollowUp: boolean): boolean {
  if (text.length > 500) return false;
  const question = normalizeQuestion(text).replace(/^(?:(?:um|uh|hey|please|okay) )+/, "");
  if (!question || /\b(?:should we eat|restaurant|where to eat|what time is it|go next|go to the next room|are you ready|where is the bathroom)\b/.test(question)) return false;
  if (/^(?:why|how|what about that|and why)$/.test(question)) return hasFollowUp;
  if (/^(?:what|where|when|why|how|who|which|whose|did|does|is|are|was|were) .+/.test(question)) return true;
  if (/^(?:(?:can|could|would) you )?(?:tell me|explain|describe|show me) .+/.test(question)) return true;
  const aliases = [exhibit.title, exhibit.artist.split("·")[0], ...Object.values(exhibit.details).map(detail => detail.label)];
  const mentionsExhibit = aliases.some(alias => (" " + question + " ").includes(" " + normalizeQuestion(alias) + " "));
  const contextualRequest = /^(?:i wonder|im curious|i want to know) (?:how|why|what|where|when|who)\b/.test(question);
  return contextualRequest || mentionsExhibit && /\b(?:wonder|curious|want to know|what|where|how|why)\b/.test(question);
}
