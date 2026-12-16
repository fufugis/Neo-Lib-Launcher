import React from 'react';
import { Check, CircleAlert, MessageCircle, Moon, Play, Search, Sparkles, Star } from 'lucide-react';

const icons = {
  favourite: Star, search: Search, launch: Play, failed: CircleAlert,
  answered: Check, celebrate: Sparkles, reading: MessageCircle, sleep: Moon,
};

export default function MascotCue({ reaction }) {
  const Icon = icons[reaction];
  if (!Icon && reaction !== 'thinking') return null;
  return <span key={reaction} className="mascot-cue" aria-hidden="true">
    {Icon ? <Icon size={17} strokeWidth={2.3} fill={reaction === 'favourite' ? 'currentColor' : 'none'} />
      : <span className="mascot-dots"><i /><i /><i /></span>}
  </span>;
}
