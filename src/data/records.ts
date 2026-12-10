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
 * 「門」
 * Every plate of every record shows the same gate. Its opening is dark.
 * One red temari passes through it: each record holds it for half its loop
 * and is without it for the other half. Alone, the temari comes out of the
 * dark and goes back into it. Stacked, the two sides of the gate face each
 * other — the bottom record on the left, the top record mirrored on the right —
 * and at the right offset whatever one throws in, the other catches.
 *
 * Every gesture is a palindrome: run the platter backwards and a throw is a
 * catch, a bow is a bow. No frame is the first one.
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
      logline: '門から出てきた毬を受け、一度ついて、高く掲げ、また門へ投げ入れる。',
      withBall: '受ける — 石の上で一度つく — 頭の上に掲げて見上げる — 門へ返す',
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
      title: '糸の端',
      logline: '門の暗がりから赤い糸が一本出ている。彼女はそれを毬に巻き、毬がないあいだは糸を手繰る。',
      withBall: '受ける — 門から来る糸を毬に巻く — 顔を寄せて巻き目を見る — 門へ返す',
      withoutBall: '糸の端を持ち、両手で交互に手繰る — 門を見上げる',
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
      logline: '毬を両手で受け、頭の上へ捧げ、門へ返す。毬のないあいだは、門に向かって深く頭を下げている。',
      withBall: '両手で受ける — 胸に抱く — 頭上へ捧げる — 門へ返す',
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
      logline: '門の向こうで膝をつき、出てきた毬を胸に抱いて揺らす。毬がないときは、手を合わせて待っている。',
      withBall: '伸び上がって受ける — 胸に抱いて揺らす — 額を寄せる — 門へ返す',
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
      logline: '毬を背に受けて翼を広げ、首を空へ伸ばして舞う。毬がないときは片脚で立ち、首を背にうずめて眠る。',
      withBall: '翼を上げて背に受ける — 舞う — 空へ鳴く — 門へ返す',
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
      title: '糸のもう一方の端',
      logline: '五十年前の、同じ門の前。彼女からも赤い糸が門の中へ伸びている。毬を受けると、まっすぐ空へ放り上げる。',
      withBall: '受ける — 真上へ放る — 毬が宙に止まる — 門へ返す',
      withoutBall: '糸を指に巻く — 糸の端を門へ差し出す',
    },
  },
];

export const RECORD_MAP: Record<RecordId, RecordConfig> = Object.fromEntries(RECORDS.map((r) => [r.id, r])) as Record<
  RecordId,
  RecordConfig
>;

export const RECORD_IDS = RECORDS.map((r) => r.id);
