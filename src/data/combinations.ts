import { FRAMES, HOLD, hasBalloon, ringDelta, wrapDelta, wrapFrame } from './player';
import { RECORD_MAP } from './records';
import { bottomOf, topOf } from './stack';
import type { CombinationRule, RecordId, TimingCase } from './types';

/**
 * Pair rules: one bottom record (I–III) × one top record (IV–VI).
 *
 * Each record holds the red temari for half its loop. The offset
 * delta = offset[top] − offset[bottom] decides how the two halves meet:
 *   ring   — the halves are complementary: the moment one leaves the temari
 *            on the stone, the other finds it. The two never share a frame.
 *   mirror — the halves coincide: both hold it at once, and both lose it at once.
 *   between — some frames it is in both, some frames it is nowhere.
 */
type Beat = { title: string; reveal: string; text: string };
interface PairText {
  title: string;
  titleEn: string;
  reveal: string;
  ring: Beat;
  mirror: Beat;
}

function pair(a: RecordId, b: RecordId, t: PairText): CombinationRule {
  const ring = ringDelta(RECORD_MAP[a].balloon, RECORD_MAP[b].balloon);
  return {
    id: `${a}+${b}`,
    records: [a, b],
    title: t.title,
    titleEn: t.titleEn,
    reveal: t.reveal,
    text: '片方が石に置いた毬を、もう片方が別の時間に見つける。',
    timing: {
      a,
      b,
      cases: [
        { delta: [ring], key: 'ring', ...t.ring },
        { delta: [wrapDelta(ring + HOLD)], key: 'mirror', ...t.mirror },
      ],
    },
  };
}

export const RULES: CombinationRule[] = [
  pair('I', 'IV', {
    title: '門の向こうの膝',
    titleEn: 'THE OTHER KNEE',
    reveal: '子がついた毬には、誰かの胸の温もりが残っている。',
    ring: { title: 'ゆりかご', reveal: '子が石に置いた毬を、別の時の誰かが見つけて抱く。二人は一度も同じ時にいない。', text: '' },
    mirror: { title: '同じ重さ', reveal: '二つの時間で、二人が同時に同じ毬を持っている。', text: '' },
  }),
  pair('I', 'V', {
    title: '背に乗る毬',
    titleEn: 'ON ITS BACK',
    reveal: '子が置いた毬を、鶴が背に乗せて空へ運ぶ。',
    ring: { title: '渡り', reveal: '子が石に置いて去ったあと、鶴が来て毬を背に乗せ、また石に戻して眠る。', text: '' },
    mirror: { title: '眠る鶴', reveal: '子が門をのぞき込むとき、鶴も眠っている。石はどちらの時も空。', text: '' },
  }),
  pair('I', 'VI', {
    title: '五十年の毬つき',
    titleEn: 'FIFTY YEARS OF PLAY',
    reveal: '子が遊ぶ毬は、五十年前に若い女が置いていったもの。',
    ring: { title: '受け継ぐ', reveal: '若い女が石に置いていった毬を、五十年後の子が見つける。', text: '' },
    mirror: { title: '同じ高さ', reveal: '五十年を隔てて、二人が同時に毬を空へ掲げる。', text: '' },
  }),
  pair('II', 'IV', {
    title: '巻いた毬',
    titleEn: 'A WOUND BALL',
    reveal: '老いた女が巻き足した毬を、向こうの人が抱いて祈る。',
    ring: { title: '手から胸へ', reveal: '老いた女が置いた毬を、向こうの人が抱いてまた置く。戻るたびに一巻き増えている。', text: '' },
    mirror: { title: '二つの祈り', reveal: '老いた女が空の石へ手を伸ばすとき、向こうの人は手を合わせている。', text: '' },
  }),
  pair('II', 'V', {
    title: '渡り',
    titleEn: 'THE CROSSING',
    reveal: '鶴が置いていった毬を、老いた女が手に取り、また巻く。',
    ring: { title: '渡り', reveal: '鶴が石に置いた毬を老いた女が巻き、また石へ。鶴と彼女は同じ石を分け合う。', text: '' },
    mirror: { title: '空の石', reveal: '鶴が眠るとき、彼女も空の石へ手を伸ばしている。毬はどこにもない。', text: '' },
  }),
  pair('II', 'VI', {
    title: '五十年',
    titleEn: 'FIFTY YEARS',
    reveal: '若い自分が置いた毬を、老いた自分が見つける。',
    ring: { title: '自分に会う', reveal: '若い彼女が石に置いて去ると、老いた彼女がそれを見つける。同じ人で、決して会えない。', text: '' },
    mirror: { title: '同じ指', reveal: '老いた彼女と若い彼女が、同じ空の石へ同時に手を伸ばす。', text: '' },
  }),
  pair('III', 'IV', {
    title: '一礼の先',
    titleEn: 'TO WHOM HE BOWS',
    reveal: '男が捧げて置いた毬を、向こうの人が抱く。男の礼の相手は見えない。',
    ring: { title: '頭を上げると', reveal: '男が頭を下げているあいだ、向こうの人が毬を抱く。男が顔を上げると、毬は石に戻っている。', text: '' },
    mirror: { title: '合掌', reveal: '男が毬を捧げるとき、向こうの人も毬を抱いている。', text: '' },
  }),
  pair('III', 'V', {
    title: '捧げもの',
    titleEn: 'THE OFFERING',
    reveal: '男が置いた毬を鶴が受け、鶴が眠るあいだに男へ戻る。',
    ring: { title: '奉納', reveal: '男が石に置いた毬を、鶴が背に乗せて空へ鳴く。男はそのあいだ、頭を下げている。', text: '' },
    mirror: { title: '同時に眠る', reveal: '男が深く頭を下げているとき、鶴も首を背にうずめて眠っている。', text: '' },
  }),
  pair('III', 'VI', {
    title: '見送り',
    titleEn: 'SEEING OFF',
    reveal: '男の一礼は、五十年前に毬を置いていった若い女へ向いていた。',
    ring: { title: '五十年の礼', reveal: '若い女が置いていった毬を男が拾って捧げ、また石に置く。', text: '' },
    mirror: { title: '同じ空へ', reveal: '男が毬を捧げるとき、若い女も毬を空へ放っている。', text: '' },
  }),
];

/**
 * Balloon presence over one loop of the bottom record, given the offsets.
 * 1 = bottom holds it, 2 = top holds it, 3 = both, 0 = nowhere.
 */
export function balloonRing(stack: RecordId[], offsets: Record<RecordId, number>): number[] {
  const a = bottomOf(stack);
  const b = topOf(stack);
  return Array.from({ length: FRAMES }, (_, f) => {
    let v = 0;
    if (a && hasBalloon(RECORD_MAP[a].balloon, wrapFrame(f + offsets[a]))) v |= 1;
    if (b && hasBalloon(RECORD_MAP[b].balloon, wrapFrame(f + offsets[b]))) v |= 2;
    return v;
  });
}

export interface Resolution {
  synthesis: CombinationRule | null;
  variant: TimingCase | null;
}

export function variantOf(rule: CombinationRule, offsets: Record<RecordId, number>): TimingCase | null {
  if (!rule.timing) return null;
  const d = wrapDelta(offsets[rule.timing.b] - offsets[rule.timing.a]);
  return rule.timing.cases.find((c) => c.delta.includes(d)) ?? null;
}

export function resolve(stack: RecordId[], offsets: Record<RecordId, number>): Resolution {
  if (stack.length < 2) return { synthesis: null, variant: null };
  const set = new Set(stack);
  const synthesis = RULES.find((r) => r.records.every((id) => set.has(id))) ?? null;
  return { synthesis, variant: synthesis ? variantOf(synthesis, offsets) : null };
}

export function allDiscoveryKeys(): string[] {
  const keys: string[] = [];
  for (const r of RULES) {
    keys.push(r.id);
    r.timing?.cases.forEach((c) => keys.push(`${r.id}#${c.key}`));
  }
  return keys;
}

export function relationsOf(id: RecordId): CombinationRule[] {
  return RULES.filter((r) => r.records.includes(id));
}
