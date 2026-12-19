/**
 * Spoken-only representation of model responses.
 * Never alter the visible reply, persisted messages, code or copy/export text.
 * Keep arithmetic and useful punctuation understandable without reading
 * Markdown formatting marks as "star", "underscore", "hash" etc.
 */
export function prepareVoiceText(input: string): string {
  if (!input.trim()) return "";

  let text = input.replace(/\r\n?/g, "\n");

  // Code fences and inline code contain technical symbols that TTS reads
  // letter-by-letter. Summarize fenced code, but retain inline code words.
  text = text.replace(/^[ \t]*```[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$/gm, " Code example omitted. ");
  text = text.replace(/`([^`\n]+)`/g, "$1");

  text = text.replace(/!\[([^\]]*)\]\([^)]+\)/g, (_, label: string) =>
    label.trim() || "image");
  text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
  text = text.replace(/https?:\/\/[^\s<>]+/gi, " link ");
  text = text.replace(/<[^>\n]+>/g, " ");

  // Formatting and list markers should not become spoken content.
  text = text.replace(/^[ \t]*#{1,6}[ \t]+/gm, "");
  text = text.replace(/^[ \t]*>[ \t]?/gm, "");
  text = text.replace(/^[ \t]*(?:[-*_][ \t]*){3,}$/gm, " ");
  text = text.replace(/^[ \t]*(?:[-+*•]|\d+[.)])[ \t]+(?:\[[ xX]\][ \t]+)?/gm, "");
  text = text.replace(/~~([^~\n]+)~~/g, "$1");

  // Remove Markdown emphasis without erasing its content.
  text = text.replace(/(\*\*|__)([^\n]*?)\1/g, "$2");
  text = text.replace(/(^|[\s(])([*_])([^*_\n]+?)\2(?=[\s),.!?:;]|$)/gm, "$1$3");

  // Keep numbers understandable: 2 * 3 -> 2 times 3; 10 / 2 -> 10 divided by 2.
  text = text.replace(/(\d)\s*\*\s*(\d)/g, "$1 times $2");
  text = text.replace(/(\d)\s*\/\s*(\d)/g, "$1 divided by $2");

  // Even technical identifiers should be spoken naturally: user_name -> user name.
  // Spoken text only, never modify the actual code/identifier the user sees.
  text = text.replace(/([\p{L}\p{N}])_([\p{L}\p{N}])/gu, "$1 $2");
  text = text.replace(/(^|\s)[*_~#]+(?=\s|$)/gm, "$1");
  text = text.replace(/[\*_#~|^]+/g, " ");
  text = text.replace(/(?<!\d)\/(?!\d)/g, " or ");
  text = text.replace(/[\u200B-\u200D\uFEFF]/g, "");

  // Lines become short spoken pauses instead of "star", "dash" or "bullet".
  text = text.replace(/[ \t]+/g, " ").replace(/[ \t]*\n[ \t]*/g, ". ");
  text = text.replace(/([.!?:;])\s*\.(?=\s|$)/g, "$1");
  text = text.replace(/(?:\.\s*){2,}/g, ". ").replace(/\s{2,}/g, " ").trim();
  return text.slice(0, 7000);
}
