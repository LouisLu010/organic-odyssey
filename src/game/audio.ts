let context: AudioContext | undefined;

export function playSound(
  kind: 'select' | 'start' | 'success' | 'miss' | 'win',
  muted: boolean,
): void {
  if (muted) return;
  try {
    context ??= new AudioContext();
    void context.resume().catch(() => undefined);
    const notes = {
      select: [440],
      start: [220, 330],
      success: [523.25, 659.25, 783.99],
      miss: [220, 164.81],
      win: [392, 523.25, 659.25, 783.99, 1046.5],
    }[kind];
    const audio = context;
    notes.forEach((frequency, index) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + index * 0.12;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.7);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.75);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
    });
  } catch {
    /* 音频不可用时保留全部视觉反馈。 */
  }
}
