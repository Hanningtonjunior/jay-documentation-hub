import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

function argument(name) {
  const prefix = `--${name}=`;
  return process.argv.find((value) => value.startsWith(prefix))?.slice(prefix.length);
}

function parseEnvironmentFile(filename) {
  const environment = {};
  if (!filename) return environment;
  for (const line of fs.readFileSync(path.resolve(filename), "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    environment[match[1]] = value;
  }
  return environment;
}

const filename = path.resolve(import.meta.dirname, "../lib/hub-staging-environment.ts");
const output = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  fileName: filename,
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const moduleRecord = { exports: {} };
new Function("module", "exports", output)(moduleRecord, moduleRecord.exports);

const environment = { ...process.env, ...parseEnvironmentFile(argument("env")) };
const result = moduleRecord.exports.validateHubStagingEnvironment(environment);
console.log(JSON.stringify(result, null, 2));
if (!result.ready) process.exitCode = 1;
