import type { GeometryParams, RecordConfig, RecordId } from './types';

/** small plates, many of them: 36 to a record, 72 in the full ring */
const geo = (over: Partial<GeometryParams> = {}): GeometryParams => ({
  plateHeight: 0.37,
  plateWidth: 0.21,
  plateThickness: 0.02,
  radius: 2.85,
  elevation: 0,
  ...over,
});

/**
 * 「門」 — a causality that never meets.
 * Every plate shows the same gate and the slim stone in front of it. The two
 * people on either side live in different times and never touch. The only
 * thing that crosses is one red temari: one sets it down on the stone and
 * leaves it; the other, in another time, finds it there. Under the strobe the
 * two appear together at the same gate; shift the strobe by one plate and each
 * is alone — they were never there at once.
 *
 * Every gesture is a palindrome: run the platter backwards and setting down is
 * picking up. No frame is the first one.
 */
export const RECORDS: RecordConfig[] = [
  {
    id: 'I',
    numeral: 'I',
    name: 'PALM',
    nameJa: 'てのひら',
    tier: 'core',
    accent: '#c9924a',
    tint: '#dcd6cb',
    tone: 146.83, // D3
    geometry: geo(),
    frames: 'child',
    balloon: 18,
    story: {
      who: '子ども',
      title: '毬つき',
      logline: '石の上に毬を見つけ、一度ついて、高く掲げ、また石に置いていく。',
      withBall: '拾う — 一度つく — 頭の上に掲げて見上げる — 石に置く',
      withoutBall: '空っぽのてのひらを見る — しゃがんで、門の暗がりをのぞき込む',
    },
  },
  {
    id: 'II',
    numeral: 'II',
    name: 'WINDING',
    nameJa: '巻きかけ',
    tier: 'core',
    accent: '#a8754a',
    tint: '#d6cfc2',
    tone: 110.0, // A2
    geometry: geo(),
    frames: 'grandmother',
    balloon: 9,
    story: {
      who: '老いた女',
      title: '巻き足す',
      logline: '石の上の毬を見つけると、両手で包んで巻き足す。毬がないあいだは、空の石へ手を伸ばしては止める。',
      withBall: '拾う — 両手で巻くように回す — 顔を寄せて巻き目を見る — 石に置く',
      withoutBall: '手を膝に — 空の石へ手を伸ばす — 届かずに止まる',
    },
  },
  {
    id: 'III',
    numeral: 'III',
    name: 'BOW',
    nameJa: '一礼',
    tier: 'core',
    accent: '#d6c29a',
    tint: '#cfc9bd',
    tone: 185.0, // F#3
    geometry: geo(),
    frames: 'father',
    balloon: 0,
    story: {
      who: '男',
      title: '捧げる',
      logline: '石の上の毬を両手で拾い、頭の上へ捧げ、また石に置く。毬のないあいだは、門に向かって深く頭を下げている。',
      withBall: '両手で拾う — 胸に抱く — 頭上へ捧げる — 石に置く',
      withoutBall: '手を下ろす — ゆっくりと、深く一礼する',
    },
  },
  {
    id: 'IV',
    numeral: 'IV',
    name: 'CRADLE',
    nameJa: 'ゆりかご',
    tier: 'overlay',
    accent: '#8c9aa6',
    tint: '#b9c0c6',
    tone: 164.81, // E3
    geometry: geo(),
    frames: 'mother',
    balloon: 9,
    story: {
      who: 'ひざまずく女',
      title: '抱く',
      logline: '門の向こうで膝をつき、石の上に見つけた毬を胸に抱いて揺らす。毬がないときは、手を合わせて待っている。',
      withBall: '伸び上がって拾う — 胸に抱いて揺らす — 額を寄せる — 石に置く',
      withoutBall: '手を膝に — 片手を門へ上げる — 手を合わせ、頭を垂れる',
    },
  },
  {
    id: 'V',
    numeral: 'V',
    name: 'MIGRATION',
    nameJa: '渡り',
    tier: 'overlay',
    accent: '#cfc8ba',
    tint: '#cdc7bb',
    tone: 246.94, // B3
    geometry: geo(),
    frames: 'crane',
    balloon: 18,
    story: {
      who: '鶴',
      title: '背に乗せる',
      logline: '石の上の毬を背に乗せて翼を広げ、首を空へ伸ばして舞う。毬がないときは片脚で立ち、首を背にうずめて眠る。',
      withBall: '翼を上げて背に乗せる — 舞う — 空へ鳴く — 石に置く',
      withoutBall: '翼をたたむ — 片脚を上げる — 首を背にうずめて眠る',
    },
  },
  {
    id: 'VI',
    numeral: 'VI',
    name: 'AFTERGLOW',
    nameJa: '残照',
    tier: 'overlay',
    accent: '#b9774a',
    tint: '#c9b597',
    tone: 220.0, // A3
    geometry: geo(),
    frames: 'maiden',
    balloon: 27,
    story: {
      who: '若い女',
      title: '置いていく',
      logline: '五十年前の、同じ門の前。石の上の毬を見つけると、まっすぐ空へ放り上げ、また石に置いて去る。',
      withBall: '拾う — 真上へ放る — 毬が宙に止まる — 石に置く',
      withoutBall: '空の石へ手を伸ばす — 届く前に手を引く',
    },
  },
];

export const RECORD_MAP: Record<RecordId, RecordConfig> = Object.fromEntries(RECORDS.map((r) => [r.id, r])) as Record<
  RecordId,
  RecordConfig
>;

export const RECORD_IDS = RECORDS.map((r) => r.id);
