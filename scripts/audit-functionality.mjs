import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const sourceRoots = ["app", "components"];

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

function routePattern(file, endpoint) {
  let route = path.relative(path.join(root, "app"), path.dirname(file)).replaceAll("\\", "/");
  route = route.split("/").filter((segment) => !/^\(.+\)$/.test(segment)).join("/");
  const escaped = route.split("/").filter(Boolean).map((segment) => {
    if (/^\[\.\.\..+\]$/.test(segment)) return ".+";
    if (/^\[\[\.\.\..+\]\]$/.test(segment)) return ".*";
    if (/^\[.+\]$/.test(segment)) return "[^/]+";
    return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }).join("/");
  return new RegExp(`^/${escaped}${endpoint ? "" : "/?"}$`);
}

const appFiles = walk(path.join(root, "app"));
const pagePatterns = appFiles.filter((file) => /[\\/]page\.(?:js|jsx|ts|tsx)$/.test(file)).map((file) => routePattern(file, false));
const apiPatterns = appFiles.filter((file) => /[\\/]route\.(?:js|jsx|ts|tsx)$/.test(file)).map((file) => routePattern(file, true));
const sourceFiles = sourceRoots.flatMap((directory) => walk(path.join(root, directory))).filter((file) => /\.(?:js|jsx|ts|tsx)$/.test(file));
const findings = [];

function exists(target, api) {
  const pathname = target.split(/[?#]/, 1)[0] || "/";
  return (api ? apiPatterns : pagePatterns).some((pattern) => pattern.test(pathname));
}

for (const file of sourceFiles) {
  const source = fs.readFileSync(file, "utf8");
  const relative = path.relative(root, file).replaceAll("\\", "/");
  const linkPattern = /\bhref\s*(?:=|:)\s*["'`]([^"'`]+)["'`]/g;
  const actionPattern = /(?:router\.(?:push|replace)|redirect)\(\s*["'`]([^"'`]+)["'`]/g;
  const fetchPattern = /fetch\(\s*["'`]([^"'`]+)["'`]/g;

  for (const pattern of [linkPattern, actionPattern]) {
    for (const match of source.matchAll(pattern)) {
      const target = match[1];
      if (!target.startsWith("/") || target.includes("${")) continue;
      if (!exists(target, false)) findings.push(`${relative}: missing page route ${target}`);
    }
  }
  for (const match of source.matchAll(fetchPattern)) {
    const target = match[1];
    if (!target.startsWith("/api/") || target.includes("${")) continue;
    if (!exists(target, true)) findings.push(`${relative}: missing API route ${target}`);
  }
  if (/href\s*=\s*["']#["']/.test(source)) findings.push(`${relative}: inert href="#"`);
  if (/action\s*=\s*["']#["']/.test(source)) findings.push(`${relative}: inert action="#"`);
  if (/onClick\s*=\s*\{\s*\(\s*\)\s*=>\s*\{\s*\}\s*\}/.test(source)) findings.push(`${relative}: empty click handler`);
}

if (findings.length) {
  console.error(findings.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Functionality audit passed: ${pagePatterns.length} pages, ${apiPatterns.length} API routes, ${sourceFiles.length} source files checked.`);
}
