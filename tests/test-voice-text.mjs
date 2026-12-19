import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const source = readFileSync(new URL("../src/voiceText.ts", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 }, reportDiagnostics: true });
assert.equal(compiled.diagnostics?.length || 0, 0, "Voice sanitizer must compile");
const { prepareVoiceText: clean } = await import("data:text/javascript;base64," + Buffer.from(compiled.outputText).toString("base64"));
for (const [input, expected] of [
  ["**Hello** _dost_ *welcome*!", "Hello dost welcome!"],
  ["# Namaste\n- **AI** *awesome* hai", "Namaste. AI awesome hai"],
  ["[Read more](https://example.com/path?q=1)", "Read more"],
  ["Open https://example.com/a_b", "Open link"],
  ["2 * 3 = 6", "2 times 3 = 6"],
  ["user_name aur hello_world", "user name aur hello world"],
  ["Hello * World _", "Hello World"],
  ["नमस्ते **दोस्त**", "नमस्ते दोस्त"],
]) { assert.equal(clean(input), expected, "Input: " + input); }
const codeBlock = ["Answer:", "```python", "print('* _ #')", "```", "Done."].join("\n");
assert.equal(clean(codeBlock), "Answer: Code example omitted. Done.");
console.log("Voice text tests passed");
