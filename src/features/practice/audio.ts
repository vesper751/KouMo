export function createKeys() {
  let context: AudioContext | undefined
  let lastEnd = 0
  return {
    play(kind: 'key' | 'error' | 'complete', enabled: boolean) {
      if (!enabled) return
      try {
        const Audio =
          window.AudioContext ??
          (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!Audio) return
        context ??= new Audio()
        if (context.state === 'suspended') void context.resume().catch(() => {})
        const oscillator = context.createOscillator()
        const gain = context.createGain()
        const start = context.currentTime
        const duration = kind === 'complete' ? 0.16 : 0.065
        const frequency = { key: 730, error: 192, complete: 494 }[kind]
        oscillator.type = 'sine'
        oscillator.frequency.setValueAtTime(frequency, start)
        oscillator.frequency.exponentialRampToValueAtTime(
          kind === 'complete' ? 660 : frequency * 0.55,
          start + duration,
        )
        gain.gain.setValueAtTime(0.0001, start)
        gain.gain.exponentialRampToValueAtTime(0.055, start + 0.006)
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
        oscillator.connect(gain).connect(context.destination)
        oscillator.onended = () => {
          oscillator.disconnect()
          gain.disconnect()
        }
        oscillator.start(start)
        oscillator.stop(start + duration)
        lastEnd = start + duration
      } catch {
        /* Audio is optional in a WebView. */
      }
    },
    close() {
      const active = context
      context = undefined
      if (active)
        window.setTimeout(
          () => {
            void active.close().catch(() => {})
          },
          Math.max(0, lastEnd - active.currentTime) * 1000,
        )
    },
  }
}
