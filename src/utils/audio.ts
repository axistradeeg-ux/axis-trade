let audioCtx: AudioContext | null = null;

function initAudio() {
  if (typeof window === "undefined") return;
  try {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  } catch (e) {
    console.warn("Web Audio API not supported", e);
  }
}

export function playSound(type: "success" | "click" | "error" | "notification") {
  if (typeof window === "undefined") return;
  if (!audioCtx) {
    initAudio();
  }
  if (!audioCtx) return;

  try {
    // Resume context if suspended
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.type = "sine";
    gain.gain.value = 0.05;

    if (type === "success") {
      osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.1); // E5
      osc.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.2); // G5
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    } else if (type === "click") {
      osc.frequency.setValueAtTime(800, audioCtx.currentTime);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.04);
    } else if (type === "error") {
      osc.frequency.setValueAtTime(220, audioCtx.currentTime); // A3
      osc.start();
      osc.stop(audioCtx.currentTime + 0.25);
    } else if (type === "notification") {
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.08); // A5
      osc.start();
      osc.stop(audioCtx.currentTime + 0.2);
    }
  } catch (e) {
    console.warn("Error playing audio", e);
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("click", initAudio, { once: true });
}
