import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
const source = readFileSync(new URL("../src/voiceCommands.ts", import.meta.url), "utf8");
const compiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022},reportDiagnostics:true});
assert.equal(compiled.diagnostics?.length||0,0);
const { interpretVoice, isWakeOnly }=await import("data:text/javascript;base64,"+Buffer.from(compiled.outputText).toString("base64"));
for (const [spoken,requireWake,expected] of [
 ["Hey Vynix open chat",true,{kind:"command",command:"chat"}],
 ["Hello Vynix settings kholo",true,{kind:"command",command:"settings"}],
 ["हे विनिक्स रुको",true,{kind:"command",command:"stop"}],
 ["Hey Vynix GitHub kholo",true,{kind:"command",command:"connect"}],
 ["Hey Vynix open automations",true,{kind:"command",command:"automations"}],
 ["Hey Vynix kya haal hai",true,{kind:"text",text:"kya haal hai"}],
 ["Hello",true,{kind:"text",text:"Hello"}],
 ["नमस्ते",true,{kind:"text",text:"नमस्ते"}],
 ["open chat",true,{kind:"wake-missing"}],
 ["open chat",false,{kind:"command",command:"chat"}],
 ["Hey Vynix",true,{kind:"text",text:"hello"}],
 ["नमस्ते",false,{kind:"text",text:"नमस्ते"}],
 ["हे विनिक्स",true,{kind:"text",text:"hello"}],
 ["Stop speaking",false,{kind:"command",command:"stop"}],
 ["Hello Vynix please help",false,{kind:"text",text:"please help"}]
]) assert.deepEqual(interpretVoice(spoken,requireWake),expected,spoken);
console.log("Vynix wake-word and voice intent parser: 15 cases passed");

for (const [speech,expected] of [
 ["Hey Vynix",true],
 ["hey vynix!",true],
 ["हे विनिक्स",true],
 ["Hey Vynix open chat",false],
 ["Hi",false],
 ["Hey Vynix settings kholo",false],
]) assert.equal(isWakeOnly(speech),expected,speech);
console.log("Wake-only activation: 6 cases passed");
