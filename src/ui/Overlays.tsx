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
        <h1 className="intro-title">STIPS</h1>
        <p className="intro-line">会えない二人が、光の中でだけ会う</p>
        <button className="btn primary intro-go" onClick={() => actions.start()}>
          見る
        </button>
      </div>
    </div>
  );
}
