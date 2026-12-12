import { plain } from './align'
import type { Settings } from '../../domain/types'

// Use an installed English voice. WebViews may omit either API or return an empty list.
export function speakSentence(text: string, settings: Settings) {
  try {
    const synth = window.speechSynthesis
    if (!synth || typeof SpeechSynthesisUtterance !== 'function') return
    const voices = synth.getVoices().filter((v) => v.localService && /^en([-_]|$)/i.test(v.lang))
    const voice =
      voices.find(
        (v) => v.lang.replace('_', '-').toLowerCase() === settings.speechAccent.toLowerCase(),
      ) ?? voices[0]
    if (!voice) return
    const utterance = new SpeechSynthesisUtterance(plain(text))
    utterance.voice = voice
    utterance.lang = voice.lang
    utterance.rate = settings.speechRate
    synth.cancel()
    synth.speak(utterance)
  } catch {
    /* Some desktop WebViews expose an unavailable speech service. */
  }
}
