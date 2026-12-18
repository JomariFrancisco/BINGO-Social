// A short original party-popper effect: a sharp crack, low thump and paper tail.
// Generated once in memory, so bursts never wait for a download or audio decode.
export function createPopBuffer(context) {
  const duration = 0.32;
  const buffer = context.createBuffer(2, Math.ceil(context.sampleRate * duration), context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const samples = buffer.getChannelData(channel);
    let softenedNoise = 0;
    for (let index = 0; index < samples.length; index += 1) {
      const time = index / context.sampleRate;
      const noise = Math.random() * 2 - 1;
      softenedNoise = softenedNoise * 0.7 + noise * 0.3;
      const attack = Math.min(1, time / 0.001);
      const crack = noise * Math.exp(-time * 100) * 0.55;
      const thump = Math.sin(2 * Math.PI * (160 * time - 150 * time * time))
        * Math.exp(-time * 45) * 0.3;
      const paper = softenedNoise * Math.exp(-time * 20) * 0.28;
      const fade = Math.min(1, (duration - time) / 0.03);
      samples[index] = (crack + thump + paper) * attack * fade;
    }
  }
  return buffer;
}

export function createConfettiSound(onStatus) {
  let context;
  let buffer;
  let disposed = false;
  let automaticResumeAttempted = false;
  const sources = new Set();

  const getContext = () => {
    if (disposed) return null;
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) {
        onStatus("unavailable");
        return null;
      }
      context = new AudioContext({ latencyHint: "interactive" });
      buffer = createPopBuffer(context);
      context.onstatechange = () => {
        if (!disposed) onStatus(context.state === "running" ? "ready" : "blocked");
      };
    }
    return context;
  };

  const unlock = () => {
    try {
      const audio = getContext();
      if (!audio) return;
      onStatus(audio.state === "running" ? "ready" : "blocked");
      // This only unlocks audio. Never replay a past burst when resume resolves.
      void audio.resume().then(() => {
        if (!disposed) onStatus(audio.state === "running" ? "ready" : "blocked");
      }).catch(() => {
        if (!disposed) onStatus("blocked");
      });
    } catch {
      if (!disposed) onStatus("unavailable");
    }
  };

  const stop = () => {
    for (const source of sources) {
      source.onended = null;
      source.stop();
      source.disconnect();
    }
    sources.clear();
  };

  const playPop = (audio) => {
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    sources.add(source);
    source.onended = () => {
      source.disconnect();
      sources.delete(source);
    };
    source.start(audio.currentTime);
  };

  return {
    unlock,
    stop,
    pop() {
      try {
        const audio = getContext();
        if (!audio) return;
        if (audio.state !== "running") {
          onStatus("blocked");
          if (!automaticResumeAttempted) {
            automaticResumeAttempted = true;
            void audio.resume().then(() => {
              if (disposed) return;
              onStatus(audio.state === "running" ? "ready" : "blocked");
              if (audio.state === "running") playPop(audio);
            }).catch(() => {
              if (!disposed) onStatus("blocked");
            });
          }
          return;
        }
        playPop(audio);
      } catch {
        if (!disposed) onStatus("unavailable");
      }
    },
    dispose() {
      disposed = true;
      stop();
      if (context) {
        context.onstatechange = null;
        void context.close().catch(() => {});
      }
    },
  };
}
