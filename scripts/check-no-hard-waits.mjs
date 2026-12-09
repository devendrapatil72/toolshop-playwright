#!/usr/bin/env node
/**
 * Fails (exit 1) if test or framework code contains hard waits or forced actions.
 * Complements the ESLint rules so the check also works without a lint run.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const roots = ['tests', 'src'];
const rules = [
  { name: 'page.waitForTimeout()', pattern: /\.waitForTimeout\s*\(/ },
  { name: 'setTimeout() sleep', pattern: /\bsetTimeout\s*\(/ },
  { name: 'force: true', pattern: /\bforce\s*:\s*true\b/ },
  { name: 'waitForLoadState("networkidle")', pattern: /networkidle/ },
  { name: 'page.pause()', pattern: /\.pause\s*\(/ },
];

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (full.endsWith('.ts')) yield full;
  }
}

const violations = [];
for (const root of roots) {
  for (const file of walk(root)) {
    readFileSync(file, 'utf8')
      .split('\n')
      .forEach((line, index) => {
        if (line.trim().startsWith('//') || line.trim().startsWith('*')) return;
        for (const rule of rules) {
          if (rule.pattern.test(line)) {
            violations.push(
              `${relative('.', file)}:${index + 1}  ${rule.name}  ->  ${line.trim()}`,
            );
          }
        }
      });
  }
}

if (violations.length > 0) {
  console.error(`Found ${violations.length} prohibited construct(s):\n${violations.join('\n')}`);
  process.exit(1);
}
console.log('check:waits OK - no hard waits, sleeps, forced actions or networkidle found.');
