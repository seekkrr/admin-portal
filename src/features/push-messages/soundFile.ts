/** Largest file to open; the upload itself is a short WAV made from it. */
export const MAX_SOURCE_MB = 20;
export const SOUND_ACCEPT = ".mp3,.wav,.m4a,.aac,audio/mpeg,audio/wav,audio/mp4,audio/aac";

/** 44.1 kHz mono: clear on a phone speaker, and small enough for every phone to download. */
const SAMPLE_RATE = 44_100;

/** Mono samples (-1 to 1) as a 16-bit PCM WAV, which iPhone and Android both play. */
export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
    const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
    const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
    text(0, "RIFF");
    view.setUint32(4, 36 + samples.length * 2, true);
    text(8, "WAVEfmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    text(36, "data");
    view.setUint32(40, samples.length * 2, true);
    samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, s)) * 32767), true));
    return new Blob([view], { type: "audio/wav" });
}

/** Why a sound of this length can't be used, or null. */
export function lengthProblem(seconds: number, maxSeconds: number): string | null {
    if (!(seconds > 0)) return "This file has no sound in it.";
    if (seconds > maxSeconds) return `This sound is ${seconds.toFixed(1)} seconds. The limit is ${maxSeconds}, so trim it first.`;
    return null;
}

/** "temple_bell-final.mp3" → "temple bell final" */
export function nameFromFile(fileName: string, max: number): string {
    return fileName
        .replace(/\.[^.]+$/, "")
        .replace(/[_\s-]+/g, " ")
        .trim()
        .slice(0, max)
        .trim();
}

/** Open an audio file in the browser and turn it into the WAV phones play. */
export async function prepareSound(file: File, maxSeconds: number): Promise<{ wav: Blob; seconds: number }> {
    if (file.size > MAX_SOURCE_MB * 1024 * 1024) throw new Error(`This file is over ${MAX_SOURCE_MB} MB.`);
    const bytes = await file.arrayBuffer();
    let audio: AudioBuffer;
    try {
        audio = await new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(bytes);
    } catch {
        throw new Error("This browser can't read that file. Use an MP3, WAV or M4A.");
    }
    const problem = lengthProblem(audio.duration, maxSeconds);
    if (problem) throw new Error(problem);
    // One channel in the render context mixes stereo down.
    const render = new OfflineAudioContext(1, Math.ceil(audio.duration * SAMPLE_RATE), SAMPLE_RATE);
    const source = render.createBufferSource();
    source.buffer = audio;
    source.connect(render.destination);
    source.start();
    const mono = (await render.startRendering()).getChannelData(0);
    return { wav: encodeWav(mono, SAMPLE_RATE), seconds: mono.length / SAMPLE_RATE };
}
