import assert from "node:assert/strict";
import { test } from "node:test";
import { createConfettiSound, createPopBuffer } from "../src/utils/confettiSound.js";

function fakeAudio(initialState = "running") {
  const instances = [];
  class AudioContext {
    state = initialState;
    sampleRate = 48000;
    currentTime = 5;
    destination = {};
    sources = [];
    constructor() { instances.push(this); }
    createBuffer(channels, length, sampleRate) {
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return { length, sampleRate, getChannelData: (channel) => data[channel] };
    }
    createBufferSource() {
      const source = {
        starts: [], stops: 0, disconnected: false,
        connect() {},
        disconnect() { this.disconnected = true; },
        start(time) { this.starts.push(time); },
        stop() { this.stops += 1; },
      };
      this.sources.push(source);
      return source;
    }
    resume() {
      return new Promise((resolve) => {
        this.finishResume = () => { this.state = "running"; resolve(); };
      });
    }
    async close() { this.state = "closed"; }
  }
  globalThis.window = { AudioContext };
  return { instances, AudioContext };
}

test("pop buffer has a short, bounded stereo transient with a fading tail", () => {
  const { AudioContext } = fakeAudio();
  const buffer = createPopBuffer(new AudioContext());
  assert.equal(buffer.length, 15360);
  for (let channel = 0; channel < 2; channel += 1) {
    const samples = buffer.getChannelData(channel);
    assert.ok(samples.every((sample) => Number.isFinite(sample) && Math.abs(sample) <= 1));
    const energy = (values) => values.reduce((sum, sample) => sum + sample * sample, 0);
    assert.ok(energy(samples.slice(0, 2400)) > energy(samples.slice(-2400)) * 100);
    assert.ok(Math.abs(samples.at(-1)) < 0.001);
  }
});

test("each burst starts one pop immediately using the current audio time", () => {
  const { instances } = fakeAudio();
  const sound = createConfettiSound(() => {});
  sound.pop();
  const audio = instances[0];
  assert.deepEqual(audio.sources[0].starts, [5]);
  audio.currentTime = 7.8;
  sound.pop();
  assert.equal(audio.sources.length, 2);
  assert.deepEqual(audio.sources[1].starts, [7.8]);
  assert.equal(audio.sources[0].buffer, audio.sources[1].buffer);
  sound.dispose();
});

test("unlocking blocked audio never replays an old burst out of sync", async () => {
  const { instances } = fakeAudio("suspended");
  const statuses = [];
  const sound = createConfettiSound((status) => statuses.push(status));
  sound.pop();
  const audio = instances[0];
  assert.equal(audio.sources.length, 0);
  assert.ok(statuses.includes("blocked"));
  audio.finishResume();
  await Promise.resolve();
  assert.equal(audio.sources.length, 0);
  sound.pop();
  assert.equal(audio.sources.length, 1);
  sound.dispose();
});

test("stopping and disposing release sounds without future playback", () => {
  const { instances } = fakeAudio();
  const sound = createConfettiSound(() => {});
  sound.pop();
  const audio = instances[0];
  sound.stop();
  assert.equal(audio.sources[0].stops, 1);
  assert.ok(audio.sources[0].disconnected);
  sound.stop();
  assert.equal(audio.sources[0].stops, 1);
  sound.pop();
  sound.dispose();
  assert.equal(audio.sources[1].stops, 1);
  assert.equal(audio.state, "closed");
  sound.pop();
  assert.equal(audio.sources.length, 2);
  assert.equal(instances.length, 1);
});
