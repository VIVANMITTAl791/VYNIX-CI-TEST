/** Local, zero-token response for a greeting or wake-only command. */
export function localVoiceGreeting(message: string, language: string): string | null {
  if (!/^(?:hello|hi|hey|namaste|नमस्ते|हैलो|हेलो)[!.?।\s]*$/iu.test(message.trim()))
    return null;
  return language === "English"
    ? "Hello! I'm Vynix. How can I help you?"
    : "Hello! Main Vynix hoon. Batao, main tumhari kya help kar sakta hoon?";
}
