declare global {
  interface Window {
    AndroidTTS?: {
      speak: (text: string) => void;
    };
  }
}

export function speakText(line: string, muted: boolean): void {
  if (window.AndroidTTS) {
    window.AndroidTTS.speak(muted ? '' : line);
    return;
  }
  try {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    if (!muted && line) {
      const utterance = new SpeechSynthesisUtterance(line);
      utterance.pitch = 1.4;
      utterance.rate = 0.98;
      const preferred = window.speechSynthesis
        .getVoices()
        .find((v) => /female|samantha|zira|victoria|karen|aria/i.test(v.name));
      if (preferred) utterance.voice = preferred;
      window.speechSynthesis.speak(utterance);
    }
  } catch {
    // Speech synthesis may be unavailable in headless or restricted iframes
  }
}

export function pauseSpeech(): void {
  if (window.AndroidTTS) {
    window.AndroidTTS.speak('');
    return;
  }
  try {
    window.speechSynthesis?.pause();
  } catch {
    // Ignore
  }
}

export function resumeSpeech(): void {
  try {
    window.speechSynthesis?.resume();
  } catch {
    // Ignore
  }
}

export function cancelSpeech(): void {
  if (window.AndroidTTS) {
    window.AndroidTTS.speak('');
    return;
  }
  try {
    window.speechSynthesis?.cancel();
  } catch {
    // Ignore
  }
}
