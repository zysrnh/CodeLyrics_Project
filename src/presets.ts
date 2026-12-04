import { LyricLine, LyricWord } from './types';

export const THE_CURE_PRESET: LyricLine[] = [
  {
    t: 0.9,
    end: 5.8,
    text: "It's not enough",
    code: 'async function theCure(you) {',
    words: [
      { w: 'async ', t: 0.9, end: 1.4 },
      { w: 'function ', t: 1.4, end: 2.1 },
      { w: 'theCure(', t: 2.1, end: 3.4 },
      { w: 'you', t: 3.4, end: 4.4 },
      { w: ') {', t: 4.4, end: 5.8 },
    ],
  },
  {
    t: 6.7,
    end: 11.1,
    text: 'All because my head is full of poison',
    code: '  const head = fullOf("poison");',
    words: [
      { w: '  const ', t: 6.7, end: 7.4 },
      { w: 'head ', t: 7.4, end: 8.1 },
      { w: '= ', t: 8.1, end: 8.4 },
      { w: 'fullOf(', t: 8.4, end: 9.3 },
      { w: '"poison"', t: 9.3, end: 10.6 },
      { w: ');', t: 10.6, end: 11.1 },
    ],
  },
  {
    t: 11.2,
    end: 14.2,
    text: 'And my heart is full of doubt',
    code: '  let heart = fullOf("doubt");',
    words: [
      { w: '  let ', t: 11.2, end: 11.7 },
      { w: 'heart ', t: 11.7, end: 12.3 },
      { w: '= ', t: 12.3, end: 12.6 },
      { w: 'fullOf(', t: 12.6, end: 13.3 },
      { w: '"doubt"', t: 13.3, end: 13.9 },
      { w: ');', t: 13.9, end: 14.2 },
    ],
  },
  {
    t: 14.3,
    end: 17.4,
    text: 'I got toxins in my bloodstream',
    code: '  toxins.in(my.bloodstream);',
    words: [
      { w: '  toxins', t: 14.3, end: 15.1 },
      { w: '.in(', t: 15.1, end: 15.6 },
      { w: 'my.', t: 15.6, end: 16.2 },
      { w: 'bloodstream', t: 16.2, end: 17.1 },
      { w: ');', t: 17.1, end: 17.4 },
    ],
  },
  {
    t: 17.5,
    end: 20.6,
    text: 'You tried so hard to suck out',
    code: '  await you.tryHard("suckOut");',
    words: [
      { w: '  await ', t: 17.5, end: 18.1 },
      { w: 'you.', t: 18.1, end: 18.7 },
      { w: 'tryHard(', t: 18.7, end: 19.5 },
      { w: '"suckOut"', t: 19.5, end: 20.3 },
      { w: ');', t: 20.3, end: 20.6 },
    ],
  },
  {
    t: 20.7,
    end: 23.9,
    text: 'And it feels like medication',
    code: '  // feels like medication',
    words: [
      { w: '  // ', t: 20.7, end: 21.2 },
      { w: 'feels ', t: 21.2, end: 21.9 },
      { w: 'like ', t: 21.9, end: 22.5 },
      { w: 'medication', t: 22.5, end: 23.9 },
    ],
  },
  {
    t: 24.0,
    end: 27.1,
    text: "And it's good for me, I'm sure",
    code: '  if (goodFor("me")) sure = true;',
    words: [
      { w: '  if ', t: 24.0, end: 24.5 },
      { w: '(goodFor(', t: 24.5, end: 25.3 },
      { w: '"me"', t: 25.3, end: 25.9 },
      { w: ')) ', t: 25.9, end: 26.2 },
      { w: 'sure = true;', t: 26.2, end: 27.1 },
    ],
  },
  {
    t: 27.2,
    end: 31.8,
    text: "But it don't matter how your love feels anymore",
    code: '  throw new Error("love feels anymore");',
    words: [
      { w: '  throw ', t: 27.2, end: 27.8 },
      { w: 'new Error(', t: 27.8, end: 29.0 },
      { w: '"love feels anymore"', t: 29.0, end: 31.3 },
      { w: ');', t: 31.3, end: 31.8 },
    ],
  },
  {
    t: 32.0,
    end: 34.8,
    text: "It'll never be the cure",
    code: '  return never("the cure");',
    words: [
      { w: '  return ', t: 32.0, end: 32.7 },
      { w: 'never(', t: 32.7, end: 33.4 },
      { w: '"the cure"', t: 33.4, end: 34.4 },
      { w: ');', t: 34.4, end: 34.8 },
    ],
  },
  {
    t: 34.9,
    end: 36.2,
    text: '',
    code: '}',
    words: [{ w: '}', t: 34.9, end: 35.8 }],
  },
];

function stylizeLineToCode(raw: string, index: number, total: number, fnName: string): string {
  const clean = raw.trim();
  if (index === 0) return `async function ${fnName}(you) {`;
  if (index === total - 1) return `  return remember("${clean.replace(/"/g, "'")}");`;

  const lower = clean.toLowerCase();
  if (lower.startsWith('if ') || lower.includes('if ')) {
    return `  if (truth("${clean.replace(/"/g, "'")}")) stay();`;
  }
  if (lower.includes('never') || lower.includes("don't") || lower.includes('cant')) {
    return `  throw new Pain("${clean.replace(/"/g, "'")}");`;
  }
  if (lower.startsWith('and ') || lower.startsWith('but ') || lower.startsWith('oh') || lower.startsWith('whoa')) {
    return `  // ${clean}`;
  }
  if (index % 3 === 1) {
    return `  await feel("${clean.replace(/"/g, "'")}");`;
  }
  if (index % 3 === 2) {
    return `  const memory = "${clean.replace(/"/g, "'")}";`;
  }
  return `  heart.keep("${clean.replace(/"/g, "'")}");`;
}

export function buildLyricsFromText(
  rawText: string,
  totalDurationSec: number,
  fnName = 'feelings'
): LyricLine[] {
  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (rawLines.length === 0) return [];

  const usableDur = Math.max(8, totalDurationSec - 1.2);
  const perLine = usableDur / (rawLines.length + 0.5);
  const out: LyricLine[] = [];

  rawLines.forEach((text, idx) => {
    const start = Number((0.6 + idx * perLine).toFixed(2));
    const end = Number((start + perLine * 0.92).toFixed(2));
    const code = stylizeLineToCode(text, idx, rawLines.length, fnName);

    const tokens = code.match(/\s*\S+\s*/g) ?? [code];
    const perTok = (end - start) / Math.max(1, tokens.length);
    const words: LyricWord[] = tokens.map((w, wIdx) => ({
      w,
      t: Number((start + wIdx * perTok).toFixed(2)),
      end: Number((start + (wIdx + 1) * perTok).toFixed(2)),
    }));

    out.push({ t: start, end, text, code, words });
  });

  const lastEnd = out[out.length - 1]?.end ?? usableDur;
  out.push({
    t: Number((lastEnd + 0.1).toFixed(2)),
    end: Number((lastEnd + 1.0).toFixed(2)),
    text: '',
    code: '}',
    words: [{ w: '}', t: Number((lastEnd + 0.1).toFixed(2)), end: Number((lastEnd + 0.8).toFixed(2)) }],
  });

  return out;
}
