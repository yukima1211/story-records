// ───────────────────────────────────────────────────────────
//  STORY RECORDS — shared data types (v2: one turntable, stacked records)
// ───────────────────────────────────────────────────────────

/** Records are keyed by roman numeral. Add new ids here to extend the set. */
export type RecordId = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';

/** core = 1枚目として盤に載せる (plates stand) / overlay = 上から重ねる (plates hang) */
export type Tier = 'core' | 'overlay';

/** Parametric shape of one record. Units are scene units. */
export interface GeometryParams {
  /** 板の高さ */
  plateHeight: number;
  /** 板の幅 */
  plateWidth: number;
  /** 板の厚み */
  plateThickness: number;
  /** 円周の半径 */
  radius: number;
  /** レコード全体の高さ (vertical offset) */
  elevation: number;
}

export interface RecordStory {
  /** who stands at the gate */
  who: string;
  title: string;
  /** one line: what they do with the temari, and without it */
  logline: string;
  withBall: string;
  withoutBall: string;
}

export interface RecordConfig {
  id: RecordId;
  numeral: string;
  name: string;
  nameJa: string;
  tier: Tier;
  accent: string;
  tint: string;
  /** drone frequency (Hz) */
  tone: number;
  geometry: GeometryParams;
  story: RecordStory;
  /** key into the frame registry. `glb:/models/foo.glb` loads a Blender export. */
  frames: string;
  /** frame at which the red temari comes out of the gate in this record; it stays HOLD frames, then goes back in */
  balloon: number;
}

export interface TimingCase {
  /** relative frame offset (offset[b] - offset[a], wrapped) that triggers this case */
  delta: number[];
  key: string;
  title: string;
  reveal: string;
  text: string;
}

export interface CombinationRule {
  id: string;
  records: RecordId[];
  title: string;
  titleEn: string;
  reveal: string;
  text: string;
  /** optional: the meaning changes with how the two records are offset when stacked */
  timing?: { a: RecordId; b: RecordId; cases: TimingCase[] };
}
