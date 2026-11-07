import type { CSSProperties } from 'react';
import '@/css/auth-network-art.css';

/**
 * Sign-in illustration. Each lane is one request on the Wayline line, read left
 * to right: a problem (warning triangle) is clarified and planned (?), then
 * delivered (filled check). The three lanes show three requests at different
 * stages: just raised, being clarified, delivered. Stages not reached yet are
 * faint outlines. Plays once on entry; afterwards only the dashes on reached
 * segments keep moving. Decorative, so hidden from assistive tech.
 */

/** 0 = raised, 1 = clarified, 2 = delivered. */
const lanes = [
  { y: 60, stage: 0 },
  { y: 180, stage: 1 },
  { y: 300, stage: 2 },
] as const;

const columns = { problem: 50, question: 212, done: 370 };
const step = 320; // ms between beats within a lane
const laneOffset = 220; // ms between lanes starting

const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties;

function Lane({ y, stage, start }: { y: number; stage: 0 | 1 | 2; start: number }) {
  const at = (beat: number) => delay(start + beat * step);
  return (
    <g>
      <path className={stage >= 1 ? 'wl-network-art__flow' : 'wl-network-art__pending-line'} style={at(1)} d={`M88 ${y} H176`} />
      <path className={stage >= 2 ? 'wl-network-art__flow' : 'wl-network-art__pending-line'} style={at(3)} d={`M248 ${y} H336`} />

      <g className="wl-network-art__node" style={at(0)}>
        <path className="wl-network-art__line" d={`M${columns.problem} ${y - 30} L${columns.problem + 28} ${y + 20} H${columns.problem - 28} Z`} />
        <path className="wl-network-art__line" d={`M${columns.problem} ${y - 13} V${y + 3}`} />
        <circle className="wl-network-art__fill" cx={columns.problem} cy={y + 11} r={2.4} />
      </g>

      {stage >= 1 ? (
        <g className="wl-network-art__node" style={at(2)}>
          <circle className="wl-network-art__line" cx={columns.question} cy={y} r={27} />
          <path className="wl-network-art__line" d={`M${columns.question - 8} ${y - 8} a8 8 0 1 1 12 7 c-3 1.8 -4 3.6 -4 6.6`} />
          <circle className="wl-network-art__fill" cx={columns.question} cy={y + 13} r={2.4} />
        </g>
      ) : <circle className="wl-network-art__pending" style={at(0)} cx={columns.question} cy={y} r={27} />}

      {stage >= 2 ? (
        <g className="wl-network-art__node" style={at(4)}>
          <circle className="wl-network-art__fill" cx={columns.done} cy={y} r={28} />
          <path className="wl-network-art__check" pathLength={1} style={at(4.8)} d={`M${columns.done - 13} ${y + 1} l9 9 l17 -18`} />
        </g>
      ) : <circle className="wl-network-art__pending" style={at(0)} cx={columns.done} cy={y} r={28} />}
    </g>
  );
}

export function AuthNetworkArt() {
  return (
    <svg className="wl-network-art" viewBox="0 0 420 360" aria-hidden="true" focusable="false">
      {lanes.map((lane, index) => <Lane key={lane.y} y={lane.y} stage={lane.stage} start={index * laneOffset} />)}
    </svg>
  );
}
