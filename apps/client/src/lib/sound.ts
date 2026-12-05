/**
 * A short "it's your turn" chime, synthesised with WebAudio rather than an audio asset - nothing
 * to source, license, or bundle. One `AudioContext`, created lazily and reused (browsers cap how
 * many can exist, and some start a fresh one suspended until a user gesture resumes it - by the
 * time a turn actually hands to a player they have almost always clicked something already, so
 * `resume()` here is just a defensive no-op in the common case).
 */
let ctx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined" || window.AudioContext === undefined) return null;
  ctx ??= new window.AudioContext();
  return ctx;
}

function tone(context: AudioContext, freq: number, startOffset: number, duration: number, peakGain: number): void {
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  const start = context.currentTime + startOffset;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(context.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

/** Two quick ascending notes - bright enough to notice, short enough not to annoy on every turn. */
export function playTurnChime(): void {
  const context = getContext();
  if (context === null) return;
  if (context.state === "suspended") void context.resume();
  tone(context, 660, 0, 0.16, 0.18);
  tone(context, 880, 0.12, 0.22, 0.16);
}
