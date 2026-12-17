import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

// Latin1 keeps one character per byte, so the UTF-8 input round-trips
// byte for byte while every pattern character stays ASCII.
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
let s = readFileSync(inDir + '/' + name, 'latin1');

// Pass 1: API keys.
s = s.replace(/(?:mfk|sk|pk)_[A-Za-z0-9_-]{12,}/g, '[KEY]');

// Pass 2: emails. The full email pattern backtracks at almost every word,
// so anchor on the '@' instead: a regex finds each domain part (the greedy
// domain run backtracking to its last usable dot, exactly as the full
// pattern does), and the local part is the maximal run of local characters
// ending at that '@'. A domain with no local part is rejected and the
// search resumes just past its '@', because a real email can start inside
// the rejected domain ("@b.com@y.org" holds "b.com@y.org").
const dom = /@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
let out = '';
let last = 0;
let m;
while ((m = dom.exec(s)) !== null) {
  const at = m.index;
  let i = at - 1;
  while (i >= last) {
    const c = s.charCodeAt(i);
    if (
      (c >= 97 && c <= 122) ||
      (c >= 65 && c <= 90) ||
      (c >= 48 && c <= 57) ||
      c === 46 ||
      c === 95 ||
      c === 37 ||
      c === 43 ||
      c === 45
    )
      i--;
    else break;
  }
  const start = i + 1;
  if (start === at) {
    dom.lastIndex = at + 1;
    continue;
  }
  out += s.slice(last, start) + '[EMAIL]';
  last = at + m[0].length;
}
out += s.slice(last);

// Pass 3: card numbers, on the text with keys and emails already replaced
// so the brackets set the word boundaries.
out = out.replace(/\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g, '[CARD]');

writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out, 'latin1');
