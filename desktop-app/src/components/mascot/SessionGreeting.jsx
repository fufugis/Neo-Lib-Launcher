import React from 'react';
import { Clock3, Trophy, X } from 'lucide-react';
import { formatPlaytime } from '../../lib/utils.js';

export default function SessionGreeting({ recap, personality }) {
  const { name, milestone, away, minutes, showTime, dismiss, markSeen } = recap;
  const [shown, setShown] = React.useState(false);
  const latest = React.useRef(markSeen);
  React.useLayoutEffect(() => { latest.current = markSeen; }, [markSeen]);
  React.useEffect(() => {
    // Give the rating prompt and automatic Rest transition first refusal.
    const arrive = window.setTimeout(() => { latest.current(); setShown(true); }, 1050);
    const leave = window.setTimeout(dismiss, 9550);
    return () => { window.clearTimeout(arrive); window.clearTimeout(leave); };
  }, [recap.key, dismiss]);
  if (!shown) return null;
  const Icon = milestone ? Trophy : Clock3;
  const hello = personality === 'fifi' ? (milestone ? 'Milestone unlocked!' : away ? 'Signal reacquired!' : 'Back at base!')
    : personality === 'fungist' ? (milestone ? 'That one’s a keeper.' : away ? 'An old friend returns.' : 'Good to see you back.') : null;
  return <section className="mascot-recap" data-personality={personality} data-testid="mascot-recap">
    <Icon size={20} aria-hidden="true" />
    <div role="status">
      {hello && (milestone || away) ? <small className="mascot-welcome">{hello}</small> : null}
      <strong>{milestone ? `${milestone} hours played!` : away ? `Back after ${away} days!` : hello || 'Welcome back'}</strong>
      <span>{name}</span>
      {showTime && <small>{formatPlaytime(minutes)} this session</small>}
      {away > 0 && milestone > 0 && <small>First session in {away} days</small>}
    </div>
    <button type="button" aria-label="Dismiss session recap" onClick={dismiss}><X size={15} /></button>
  </section>;
}
