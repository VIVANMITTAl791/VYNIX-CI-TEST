/** Safe local voice controls. Never executes arbitrary browser actions. */
export type LocalVoiceCommand = "stop" | "clear" | "settings" | "chat" | "connect" | "automations";
export type VoiceIntent =
  | { kind: "command"; command: LocalVoiceCommand }
  | { kind: "text"; text: string }
  | { kind: "wake-missing" };

/** Wake-only utterance. Use only inside an explicitly started voice session. */
export function isWakeOnly(text: string): boolean {
  return /^(?:hey|hi|hello|हे|हाय|हैलो|हेलो)\s+(?:vynix|विनिक्स|वाइनिक्स|वायनिक्स)[\s,.:!।-]*$/iu.test(text.trim());
}

export function interpretVoice(text: string, requireWake: boolean): VoiceIntent {
  let phrase = text.trim().replace(/[.!?।]+$/g, "").trim();
  const wake = /^(?:hey|hi|hello|हे|हाय|हैलो|हेलो)\s+(?:vynix|विनिक्स|वाइनिक्स|वायनिक्स)(?=$|[\s,.:!।-])[\s,.:!।-]*/iu;
  if (requireWake && !wake.test(phrase)) {
    // A greeting is safe without wake word: the voice UI answers it locally
    // without contacting an AI provider or performing any device action.
    if (/^(?:hello|hi|hey|namaste|नमस्ते|हैलो|हेलो)$/iu.test(phrase))
      return { kind: "text", text: phrase };
    return { kind: "wake-missing" };
  }
  phrase = phrase.replace(wake, "").trim();
  if (!phrase) return { kind: "text", text: "hello" }; // Wake-only greeting needs no API.
  const normalized = phrase.toLowerCase().replace(/[.!?।]+$/g, "").trim();
  if (/^(?:stop|stop voice|stop speaking|chup|bas|ruk ja|रुको|बस)$/.test(normalized)) {
    return { kind: "command", command: "stop" };
  }
  if (/^(?:clear|clear message|clear text|मिटा दो)$/.test(normalized)) {
    return { kind: "command", command: "clear" };
  }
  if (/^(?:open settings|settings kholo|settings khol|सेटिंग्स खोलो)$/.test(normalized)) {
    return { kind: "command", command: "settings" };
  }
  if (/^(?:open chat|chat kholo|chat khol|चैट खोलो)$/.test(normalized)) {
    return { kind: "command", command: "chat" };
  }
  if (/^(?:open (?:connect hub|github)|(?:connect hub|github) kholo|(?:connect hub|github) khol|कनेक्ट हब खोलो|गिटहब खोलो)$/.test(normalized)) {
    return { kind: "command", command: "connect" };
  }
  if (/^(?:open automations|show automations|automations kholo|automation kholo|ऑटोमेशन खोलो)$/.test(normalized)) {
    return { kind: "command", command: "automations" };
  }
  return { kind: "text", text: phrase };
}
