/** Local spoken greeting that never contacts a paid model or network provider. */
export function localVoiceGreeting(message: string, language: string): string | null {
  const normalized = message.trim();
  if (!/^(?:hello|hi|hey|namaste|नमस्ते|हैलो|हेलो)[!.?।\s]*$/iu.test(normalized)) return null;
  return language === "English"
    ? "Hello! I'm Vynix. How can I help you?"
    : "Hello! Main Vynix hoon. Batao, main tumhari kya help kar sakta hoon?";
}
