import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const source=readFileSync(new URL("../src/voiceGreeting.ts",import.meta.url),"utf8");
const compiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022},reportDiagnostics:true});
assert.equal(compiled.diagnostics?.length || 0,0,"Greeting helper compiles");
const {localVoiceGreeting}=await import("data:text/javascript;base64,"+Buffer.from(compiled.outputText).toString("base64"));
for (const [input,language,expected] of [
 ["Hello","English","Hello! I'm Vynix. How can I help you?"],
 ["hi!","English","Hello! I'm Vynix. How can I help you?"],
 ["नमस्ते","Hindi","Hello! Main Vynix hoon. Batao, main tumhari kya help kar sakta hoon?"],
 ["hello","Hinglish","Hello! Main Vynix hoon. Batao, main tumhari kya help kar sakta hoon?"],
 ["Tell me a joke","English",null],
 ["hello explain machine learning","English",null],
 ["","Hindi",null]
]) assert.equal(localVoiceGreeting(input,language),expected,"Input: "+input);
console.log("Greeting local fallback: 7 tests passed");
