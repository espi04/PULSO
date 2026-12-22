/** All time derives from one audio-clock anchor, never accumulated UI intervals. */
export function positionAt(now, session) {
  const length = session.end - session.start;
  const elapsed = Math.max(0, now - session.anchor) * session.rate + session.offset;
  if (now < session.anchor) return { position: session.start + session.offset, cycle: 0, counting: true, ended: false };
  const cycle = Math.floor(elapsed / length);
  return { position: session.start + (session.loop ? elapsed % length : Math.min(elapsed, length)), cycle, counting: false, ended: !session.loop && elapsed >= length };
}
/** Window is half-open [from, to); shared by audio scheduling and visual lookahead. */
export function eventsInWindow(events, session, from, to) {
  const length = session.end - session.start;
  if (!(length > 0) || !(session.rate > 0) || to <= from) return [];
  const result = [];
  const cycleMin = session.loop ? Math.max(0, Math.floor(((from - session.anchor) * session.rate + session.offset) / length)) : 0;
  const cycleMax = session.loop ? Math.max(0, Math.floor(((to - session.anchor) * session.rate + session.offset) / length)) : 0;
  for (let cycle = cycleMin; cycle <= cycleMax; cycle++) {
    for (const event of events) {
      if (event.seconds < session.start || event.seconds >= session.end) continue;
      const at = session.anchor + (cycle * length + event.seconds - session.start - session.offset) / session.rate;
      if (at >= session.anchor && at >= from - 1e-9 && at < to - 1e-9) result.push({ ...event, at, cycle });
    }
  }
  return result.sort((a, b) => a.at - b.at || a.id - b.id);
}
