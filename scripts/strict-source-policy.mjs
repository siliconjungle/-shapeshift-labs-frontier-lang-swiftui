#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const policy = JSON.parse(fs.readFileSync(path.join(root, 'frontier.source-policy.json'), 'utf8')).sourcePolicy;
const sourceExtensions = new Set(policy.sourceExtensions ?? ['.js', '.mjs', '.cjs', '.ts']);
const excludedSegments = new Set(policy.excludedSegments ?? ['node_modules', 'dist', 'agent-runs', 'agent-worktrees']);
const allowedLocalImportExtensions = new Set(policy.allowedLocalImportExtensions ?? ['.js', '.mjs', '.json']);
const violations = [];
const files = gitFiles().filter((file) => !file.split(/[\/]+/).some((segment) => excludedSegments.has(segment)));
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

for (const name of ['build', 'test', 'typecheck', 'lint', 'prepack']) {
  if (!pkg.scripts?.[name]) violations.push(`package.json missing scripts.${name}`);
}
if (pkg.scripts?.prepack && !pkg.scripts.prepack.includes('lint')) violations.push('package.json scripts.prepack must run lint');
for (const file of files) inspectFile(file);

if (violations.length) {
  console.error('frontier strict source policy failed');
  for (const violation of violations) console.error('- ' + violation);
  process.exit(1);
}
console.log(`frontier strict source policy ok: ${files.length} tracked/non-ignored files checked`);

function gitFiles() {
  return execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' })
    .split('\n')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .sort();
}

function inspectFile(file) {
  const ext = path.extname(file);
  if (!sourceExtensions.has(ext)) return;
  const text = fs.readFileSync(path.join(root, file), 'utf8');
  const lines = text ? text.split('\n').length : 0;
  if (lines > policy.maxLinesPerFile) violations.push(`${file} has ${lines} lines; max is ${policy.maxLinesPerFile}`);
  if (text.length > policy.maxCharsPerFile) violations.push(`${file} has ${text.length} chars; max is ${policy.maxCharsPerFile}`);
  const importPattern = /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (const match of text.matchAll(importPattern)) {
    const specifier = match[1] ?? match[2];
    if (!specifier?.startsWith('.')) continue;
    const extname = path.extname(specifier.split(/[?#]/)[0]);
    if (!extname || !allowedLocalImportExtensions.has(extname)) violations.push(`${file} imports ${specifier} without an explicit source extension`);
  }
}
