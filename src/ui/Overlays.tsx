import { actions } from '../state/actions';
import { useApp } from '../state/store';

export function Intro() {
  const started = useApp((s) => s.started);
  if (started) return null;
  return (
    <div className="intro">
      <div className="intro-inner">
        <div className="intro-mark">
          <span />
        </div>
        <h1 className="intro-title">STORY RECORDS</h1>
        <p className="intro-lede">重ねたときだけ、出会う。</p>
        <button className="btn primary intro-go" onClick={() => actions.start()}>
          はじめる
        </button>
      </div>
    </div>
  );
}

export function Help() {
  const open = useApp((s) => s.help);
  if (!open) return null;
  return (
    <div className="help" onClick={() => actions.toggleHelp(false)}>
      <div className="help-card" onClick={(e) => e.stopPropagation()}>
        <p>どの板にも同じ門がある。赤い毬は、どのレコードにも半周しかいない。</p>
        <p>下に1枚、上に1枚。PHASE でずらし、毬が門を抜けて途切れない位置を探す。逆に回しても、物語は成り立つ。</p>
        <p>載っているレコードに触れると、台座へ戻る。</p>
        <p className="help-legend"><i className="d a" />下が持つ <i className="d b" />上が持つ <i className="d ab" />二つある <i className="d" />どこにもない</p>
        <dl>
          <dt>1–6</dt><dd>載せる / 戻す</dd>
          <dt>L</dt><dd>載せる（入れ替え） / 上を外す</dd>
          <dt>[ ]</dt><dd>ずらす</dd>
          <dt>Space</dt><dd>再生 / 停止</dd>
          <dt>← →</dt><dd>1コマ</dd>
          <dt>D · S</dt><dd>向き · ストロボ</dd>
        </dl>
      </div>
    </div>
  );
}
