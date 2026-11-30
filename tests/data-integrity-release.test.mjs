import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
const directory = '.github/workflows';
const files = readdirSync(directory).filter(name => /\.ya?ml$/.test(name));
assert.ok(files.length >= 13);
for (const name of files) {
  const text = readFileSync(directory + '/' + name, 'utf8');
  assert.doesNotMatch(text, /git\s+push|contents:\s*write|pages:\s*write|deploy-pages|pull_request_target/, name);
  assert.match(text, /permissions:\s*\n\s+contents: read/, name);
}
console.log('PASS all ' + files.length + ' repository workflows are read-only and have no direct publisher');
