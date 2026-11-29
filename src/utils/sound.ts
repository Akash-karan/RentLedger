// Zero-latency sound utility with pre-decoded Web Audio API AudioBuffer and preloaded fallback

let audioCtx: AudioContext | null = null;
let cashAudioBuffer: AudioBuffer | null = null;
let fallbackAudio: HTMLAudioElement | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  return audioCtx;
}

/**
 * Preload and decode Cash Sound.mp3 into memory buffer, trimming any leading silence.
 */
export async function preloadCashSound(): Promise<void> {
  if (typeof window === 'undefined') return;

  if (!fallbackAudio) {
    fallbackAudio = new Audio('/Cash Sound.mp3');
    fallbackAudio.preload = 'auto';
    fallbackAudio.load();
  }

  try {
    const response = await fetch('/Cash Sound.mp3');
    if (!response.ok) return;
    const arrayBuffer = await response.arrayBuffer();

    const ctx = getAudioContext();
    if (!ctx) return;

    const decodedBuffer = await ctx.decodeAudioData(arrayBuffer);

    // Scan for leading silence in channel 0
    const pcm = decodedBuffer.getChannelData(0);
    const threshold = 0.01; // Cut off silence below amplitude 0.01
    let startSample = 0;
    while (startSample < pcm.length && Math.abs(pcm[startSample]) < threshold) {
      startSample++;
    }

    if (startSample > 50 && startSample < pcm.length - 1000) {
      const trimmedLength = decodedBuffer.length - startSample;
      const trimmedBuffer = ctx.createBuffer(
        decodedBuffer.numberOfChannels,
        trimmedLength,
        decodedBuffer.sampleRate
      );

      for (let channel = 0; channel < decodedBuffer.numberOfChannels; channel++) {
        const channelData = decodedBuffer.getChannelData(channel);
        const trimmedData = trimmedBuffer.getChannelData(channel);
        trimmedData.set(channelData.subarray(startSample));
      }
      cashAudioBuffer = trimmedBuffer;
    } else {
      cashAudioBuffer = decodedBuffer;
    }
  } catch (err) {
    console.warn('Preloading Cash Sound failed, using HTML Audio fallback:', err);
  }
}

// Start preloading immediately on import
preloadCashSound();

/**
 * Play cash sound with 0ms latency in direct response to user click action.
 */
export function playCashSound(): void {
  try {
    const ctx = getAudioContext();

    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      if (cashAudioBuffer) {
        const source = ctx.createBufferSource();
        source.buffer = cashAudioBuffer;
        source.connect(ctx.destination);
        source.start(0);
        return;
      }
    }

    // Fallback: Preloaded HTMLAudioElement
    if (fallbackAudio) {
      fallbackAudio.currentTime = 0;
      fallbackAudio.play().catch(() => {});
    } else {
      const audio = new Audio('/Cash Sound.mp3');
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
  } catch (err) {
    console.warn('Could not play Cash Sound:', err);
  }
}
