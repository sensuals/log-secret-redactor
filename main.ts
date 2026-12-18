const { readFileSync, writeFileSync, readdirSync } = require('node:fs');

// Latin1 keeps one character per byte, so the UTF-8 input round-trips
// byte for byte while every pattern character stays ASCII.
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir)[0];
let s = readFileSync(inDir + '/' + name, 'latin1');

// Pass 1: API keys.
s = s.replace(/(?:sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g, '[KEY]');

// Pass 2: emails, anchored on '@'. The full email pattern backtracks at
// almost every word, so jump from '@' to '@' instead: the local part is
// the maximal run of local characters ending at the '@', the domain is
// the maximal run of domain characters after it, and the match ends at
// the last dot in that run followed by at least two letters, taking the
// whole letter run after that dot. That is exactly where the greedy
// domain part of the pattern backtracks to. A '@' with no local part or
// no usable dot is skipped and the search resumes just past it, because
// a real email can start inside a rejected domain ("@b.com@y.org" holds
// "b.com@y.org").
const n = s.length;
let out = '';
let last = 0;
let pos = 0;
let at;
while ((at = s.indexOf('@', pos)) !== -1) {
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
    pos = at + 1;
    continue;
  }
  let j = at + 1;
  while (j < n) {
    const c = s.charCodeAt(j);
    if (
      (c >= 97 && c <= 122) ||
      (c >= 65 && c <= 90) ||
      (c >= 48 && c <= 57) ||
      c === 46 ||
      c === 45
    )
      j++;
    else break;
  }
  let end = -1;
  for (let d = j - 1; d > at + 1; d--) {
    if (s.charCodeAt(d) === 46) {
      let a = d + 1;
      while (a < j) {
        const c = s.charCodeAt(a);
        if ((c >= 97 && c <= 122) || (c >= 65 && c <= 90)) a++;
        else break;
      }
      if (a - d >= 3) {
        end = a;
        break;
      }
    }
  }
  if (end === -1) {
    pos = at + 1;
    continue;
  }
  out += s.slice(last, start) + '[EMAIL]';
  last = end;
  pos = end;
}
out += s.slice(last);

// Pass 3: card numbers, on the text with keys and emails already replaced
// so the brackets set the word boundaries.
out = out.replace(/\b(?:\d{4}[- ]?){3}\d{4}\b/g, '[CARD]');

writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out, 'latin1');
process.exit(0);
