let audio: AudioContext | null = null;

/** 소리는 버튼을 누른 순간에만 켤 수 있다. 걷기 시작 버튼에서 부른다 */
export function readyChime() {
  if (!("AudioContext" in window)) return;
  audio ??= new AudioContext();
  void audio.resume();
}

/** 화면을 보지 않아도 거점을 지난 걸 알 수 있게 소리와 진동을 낸다(진동은 안드로이드만) */
export function chime(notes: number[] = [784, 1047]) {
  navigator.vibrate?.([120, 60, 120]);
  if (!audio) return;
  notes.forEach((hz, i) => {
    const start = audio!.currentTime + i * 0.16;
    const tone = audio!.createOscillator();
    const volume = audio!.createGain();
    tone.frequency.value = hz;
    volume.gain.setValueAtTime(0.25, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.5);
    tone.connect(volume).connect(audio!.destination);
    tone.start(start);
    tone.stop(start + 0.5);
  });
}
