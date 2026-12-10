import { FRAMES, HOLD, hasBalloon, ringDelta, wrapDelta, wrapFrame } from './player';
import { RECORD_MAP } from './records';
import { bottomOf, topOf } from './stack';
import type { CombinationRule, RecordId, TimingCase } from './types';

/**
 * Pair rules: one bottom record (I–III) × one top record (IV–VI).
 *
 * Each record holds the red temari for half its loop. The offset
 * delta = offset[top] − offset[bottom] decides how the two halves meet:
 *   ring   — the halves are complementary: the temari is always in exactly
 *            one of the two, passed back and forth forever.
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
    text: 'PHASE を回し、毬が門を抜けて手から手へ渡る位置を探す。',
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
    reveal: '子どもが投げ入れた毬は、門の向こうで膝をつく人の胸に落ちる。',
    ring: { title: 'ゆりかご', reveal: '子が投げた毬を、向こうの人が抱いて揺らし、また子へ返す。二人は一度も顔を合わせない。', text: '' },
    mirror: { title: '同じ重さ', reveal: '子が毬をついているとき、向こうの人も同じ毬を抱いている。どちらも、相手が手を合わせているのを見ない。', text: '' },
  }),
  pair('I', 'V', {
    title: '背に乗る毬',
    titleEn: 'ON ITS BACK',
    reveal: '子どもの毬は、門を抜けると鶴の背に乗る。',
    ring: { title: '渡り', reveal: '子が掲げた毬を鶴が背に受けて舞い、鶴が眠りにつく前に子の手へ返す。', text: '' },
    mirror: { title: '眠る鶴', reveal: '子が門をのぞき込むとき、鶴も首を背にうずめて眠っている。毬はどちらにもない。', text: '' },
  }),
  pair('I', 'VI', {
    title: '五十年の毬つき',
    titleEn: 'FIFTY YEARS OF PLAY',
    reveal: '門の向こうの若い女は、五十年前に同じ毬で遊んでいた。',
    ring: { title: '受け継ぐ', reveal: '彼女が真上へ放った毬は、門を抜けて子の手に落ちる。子が返すと、五十年前の彼女の手へ。', text: '' },
    mirror: { title: '同じ高さ', reveal: '五十年を隔てて、二人が同時に毬を空へ掲げる。', text: '' },
  }),
  pair('II', 'IV', {
    title: '巻いた毬',
    titleEn: 'A WOUND BALL',
    reveal: '老いた女が巻いた毬を、門の向こうの人が胸に抱く。',
    ring: { title: '手から胸へ', reveal: '巻き終えた毬を門へ返すと、向こうの人が抱いて揺らし、また彼女の手へ戻す。そのたびに一巻き増える。', text: '' },
    mirror: { title: '二つの祈り', reveal: '彼女が糸を手繰るとき、向こうの人は手を合わせている。', text: '' },
  }),
  pair('II', 'V', {
    title: '糸を運ぶ鳥',
    titleEn: 'THE THREAD-BEARER',
    reveal: '門から出ている赤い糸は、鶴の背の毬まで続いている。',
    ring: { title: '渡り糸', reveal: '彼女が巻いた毬を鶴が背に乗せて舞い、また彼女の手へ戻す。糸はそのあいだも、ずっと門を通っている。', text: '' },
    mirror: { title: '眠りと手繰り', reveal: '鶴が眠るとき、彼女も糸を手繰っている。毬はどこにもない。', text: '' },
  }),
  pair('II', 'VI', {
    title: '一本の糸',
    titleEn: 'ONE THREAD',
    reveal: '門の両側から出ている赤い糸は、同じ一本だった。',
    ring: { title: '自分に巻く', reveal: '若い彼女が放り上げた毬を、老いた彼女が巻き、また五十年前へ返す。糸は一本のまま、門の中で五十年を通っている。', text: '' },
    mirror: { title: '同じ指', reveal: '老いた彼女が糸を手繰るとき、若い彼女も同じ糸を指に巻いている。', text: '' },
  }),
  pair('III', 'IV', {
    title: '一礼の先',
    titleEn: 'TO WHOM HE BOWS',
    reveal: '男が頭を下げている門の向こうに、ひざまずく人がいる。',
    ring: { title: '頭を上げると', reveal: '男が頭を下げているあいだ、向こうの人は毬を抱いている。男が顔を上げると、毬は男の手に戻っている。', text: '' },
    mirror: { title: '合掌', reveal: '男が毬を捧げるとき、向こうの人も毬を抱いている。二人が同時に手を下ろし、同時に祈る。', text: '' },
  }),
  pair('III', 'V', {
    title: '捧げもの',
    titleEn: 'THE OFFERING',
    reveal: '男が門へ捧げた毬を、鶴が受け取る。',
    ring: { title: '奉納', reveal: '男が頭上に捧げた毬を鶴が背に受けて空へ鳴き、鶴が眠るあいだに男へ返す。男はそのあいだ、頭を下げている。', text: '' },
    mirror: { title: '同時に眠る', reveal: '男が深く頭を下げているとき、鶴も首を背にうずめて眠っている。', text: '' },
  }),
  pair('III', 'VI', {
    title: '見送り',
    titleEn: 'SEEING OFF',
    reveal: '男が頭を下げる門の向こうには、若い日の誰かが立っている。',
    ring: { title: '五十年の礼', reveal: '若い女が放り上げた毬は男の手に落ち、男が捧げて返すと、また彼女へ。男の一礼は、五十年前の彼女に向いていた。', text: '' },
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
