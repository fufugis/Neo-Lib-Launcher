// The dock is right:18, bottom:116. Reserve the title bar and enough
// space above the scaled actor, even when restoring a larger window's dock.
export function fitCompanionDock(position, viewport, scale, recap = false) {
  const width = Math.max(160 * scale, recap ? 312 : 0);
  const maxLeft = Math.min(360, Math.max(0, viewport.width - width - 34));
  const maxUp = Math.min(360, Math.max(0, viewport.height - 116 - Math.ceil(172 * scale) - (recap ? 238 : 92)));
  return {
    x: Math.max(-maxLeft, Math.min(0, Math.round(Number(position?.x) || 0))),
    y: Math.max(-maxUp, Math.min(0, Math.round(Number(position?.y) || 0))),
  };
}

// One-off gestures piggyback on the existing reaction. They never start a
// new timer, interrupt a voice cue or override an alert.
const fifiCues = {
  favourite: { gesture: 'double-nod', particles: 'glint' },
  search: { particles: 'scan' },
  launch: { gesture: 'present', particles: 'beacon' },
  greeting: { gesture: 'nod', particles: 'hello' },
  answered: { gesture: 'present', particles: 'glint' },
  celebrate: { gesture: 'double-nod', particles: 'burst' },
};

export function companionStyle(character, reaction, enabled) {
  if (!enabled) return {};
  if (character === 'fifi') return { personality: 'fifi', ...fifiCues[reaction] };
  return { personality: 'fungist' };
}

export function chatGreeting(personality, connected) {
  if (personality === 'fifi') return connected ? 'What world are we exploring today?' : 'Ready to roll the dice on a game?';
  if (personality === 'fungist') return connected ? 'Old favourite or something new today?' : 'Settle in. I’ll find us a game.';
  return connected ? 'What are you in the mood to play?' : 'I can find a game for you.';
}

// A glance only needs a direction and a cue. No titles, search text or
// browsing history leave the target element.
export function glanceAt(kind, target, body) {
  const axis = (delta, span) => Math.max(-1, Math.min(1, delta / span));
  return {
    kind,
    x: axis(target.left + target.width / 2 - body.left - body.width / 2, 220),
    y: axis(target.top + target.height / 2 - body.top - body.height * 0.46, 180),
  };
}

// Choose a single performance. A quiet glance must never override a real
// warning, a launch or the answer to a question.
export function mascotReaction({
  major, arrived, launching, checking, asking, reply, chatOpen, drafting,
  notice, teamNewsReaction, completing, spokenLine, hovering, contextOpen,
  smiling, sleeping, glance,
}) {
  if (major) return arrived ? 'alert' : 'fly';
  if (launching) return 'celebrate';
  if (checking || (chatOpen && asking)) return 'thinking';
  if (chatOpen && reply) return reply;
  if (!chatOpen && notice?.kind === 'health') return 'concern';
  if (teamNewsReaction || completing) return 'celebrate';
  // The short "thinking" recording can outlast the actual request.
  if (spokenLine && !(chatOpen && spokenLine.mood === 'thinking')) {
    switch (spokenLine.mood) {
      case 'urgent': return 'alert';
      case 'concerned': case 'concern': return 'concern';
      case 'celebrate': return 'celebrate';
      case 'thinking': return 'thinking';
      case 'happy': case 'greeting': return 'greeting';
      default: return 'talking';
    }
  }
  if (chatOpen) return drafting ? 'reading' : 'listening';
  if (notice) return notice.kind === 'welcome' ? 'greeting' : 'notice';
  if (contextOpen) return 'listening';
  if (hovering) return 'greeting';
  if (smiling) return 'answered';
  if (glance) return glance.kind;
  return sleeping ? 'sleep' : 'idle';
}

const moods = {
  game: 'curious', favourite: 'happy', search: 'curious', launch: 'listening',
  notice: 'alert', reading: 'listening', answered: 'happy', failed: 'concern',
};
export function companionLook(reaction, glance, blinking) {
  const mood = moods[reaction] || reaction;
  const pose = mood === 'sleep' ? 'sleep'
    : mood === 'celebrate' ? 'complete'
    : mood === 'fly' || mood === 'alert' || mood === 'concern' ? 'fly'
    : blinking ? 'blink' : 'stand';
  const following = glance?.kind === reaction;
  const x = following ? glance.x : mood === 'thinking' ? -0.7 : 0;
  const y = following ? glance.y : mood === 'thinking' || reaction === 'notice' ? -1
    : reaction === 'reading' ? 1 : mood === 'listening' ? 0.55 : 0;
  return { mood, pose, x, y };
}
