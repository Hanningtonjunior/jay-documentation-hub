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
  const absolute = path.resolve(filename);
  for (const line of fs.readFileSync(absolute, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    let value = match[2];
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    environment[match[1]] = value;
  }
  return environment;
}

const filename = path.resolve(import.meta.dirname, "../lib/jay-mail-environment.ts");
const output = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
  fileName: filename,
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const moduleRecord = { exports: {} };
new Function("module", "exports", output)(moduleRecord, moduleRecord.exports);
const validation = moduleRecord.exports;

const hubEnvironment = { ...process.env, ...parseEnvironmentFile(argument("hub-env")) };
const serviceEnvironment = { ...process.env, ...parseEnvironmentFile(argument("jay-mail-env")) };
const hub = validation.validateHubJayMailStagingEnvironment(hubEnvironment);
const service = validation.validateJayMailStagingServiceEnvironment(serviceEnvironment);

console.log(JSON.stringify({
  hub: { ready: hub.ready, missing: hub.missing, errors: hub.errors },
  jayMailService: {
    ready: service.ready,
    missing: service.missing,
    errors: service.errors,
    expectedProjectRef: validation.JAY_MAIL_STAGING_PROJECT_REF,
    projectMatches: service.projectRef === validation.JAY_MAIL_STAGING_PROJECT_REF,
  },
}, null, 2));

if (!hub.ready || !service.ready) process.exitCode = 1;
