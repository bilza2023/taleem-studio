import { createRecorder } from "$lib/timings/recorder.js";
import { createAudioClock } from "$lib/timings/audioClock.js";
import { buildTapList } from "$lib/timings/buildTapList.js";
import { mergeTimings } from "$lib/timings/mergeTimings.js";
import { downloadFile } from "$lib/timings/downloadFile.js";

import {
  toTimelineDeck,
  applyShellToTimeline
} from "./timingShell.js";

export function createStudioSession() {

  let source = $state.raw(null);
  let displayDeck = $state.raw(null);
  let merged = $state.raw(null);

  const state = $state({
    mode: "idle",           // idle | record | retime
    status: "idle",         // idle | starting | recording | paused | stopping | stopped

    activeVersion: null,
    blob: null,
    cursor: 0,
    marks: [],
    elapsed: 0,
    duration: 0,
    note: "",
    error: "",
    checking: false
  });

  let list = $derived(displayDeck ? buildTapList(displayDeck) : []);
  let last = $derived(list.length - 1);

  let complete = $derived(Boolean(
    merged && list.length && state.marks.length === list.length
  ));

  let hasUnsavedWork = $derived(
    ["starting", "recording", "paused", "stopping"].includes(state.status) ||
    Boolean(state.blob) ||
    (state.mode === "retime" && state.marks.length > 0)
  );

  let clock = null;
  let checkClock = null;
  let raf = 0;
  let checkRaf = 0;
  let generation = 0;

  // CLOCK MANAGEMENT

  function dropClock() {
    cancelAnimationFrame(raf);
    clock?.reset();
    clock?.destroy?.();
    clock = null;
  }

  function stopCheck() {
    cancelAnimationFrame(checkRaf);
    checkClock?.destroy();
    checkClock = null;
    state.checking = false;
  }

  function tick() {
    if (!clock || state.status !== "recording") return;

    state.elapsed = clock.now();
    raf = requestAnimationFrame(tick);
  }

  function clearSession() {
    generation++;

    stopCheck();
    dropClock();

    Object.assign(state, {
      mode: "idle",
      status: "idle",
      activeVersion: null,
      blob: null,
      marks: [],
      cursor: 0,
      elapsed: 0,
      duration: 0,
      note: "",
      error: "",
      checking: false
    });

    displayDeck = source;
    merged = null;
  }

  // LOAD FROZEN DECK

  function loadDeck(body) {
    if (hasUnsavedWork)
      throw new Error("Finish the current session before loading another deck.");

    source = toTimelineDeck(body);
    clearSession();
  }

  // START SESSION

  async function start(mode, version = null) {
    if (!source || hasUnsavedWork) return;

    clearSession();

    state.mode = mode;
    state.activeVersion = version;
    state.status = "starting";

    const id = ++generation;
    let nextClock;

    try {
      if (mode === "record") {
        displayDeck = source;
        nextClock = createRecorder();

      } else {
        if (!version?.fileName)
          throw new Error("Audio recording unavailable.");

        displayDeck = applyShellToTimeline(source, version.timings);

        nextClock = createAudioClock(
          `/content/audio/${encodeURIComponent(version.fileName)}`
        );

        nextClock.onEnded(() => {
          if (state.status === "recording" || state.status === "paused")
            stop();
        });
      }

      if (!list.length) throw new Error("No timing targets available.");

      clock = nextClock;

      await nextClock.start();

      if (id !== generation) {
        nextClock.reset();
        nextClock.destroy?.();
        return;
      }

      state.marks = [0];
      state.cursor = 0;
      state.status = "recording";

      tick();

    } catch (err) {
      if (id !== generation) {
        nextClock?.reset();
        nextClock?.destroy?.();
        return;
      }

      clearSession();
      state.error = err.message || "Unable to start session.";
    }
  }

  function startRecording() {
    return start("record");
  }

  function startRetiming(version) {
    return start("retime", version);
  }

  // PAUSE / RESUME

  function pause() {
    if (!clock || state.status !== "recording") return;

    clock.pause();
    cancelAnimationFrame(raf);

    state.elapsed = clock.now();
    state.status = "paused";
  }

  function resume() {
    if (!clock || state.status !== "paused") return;

    clock.resume();
    state.status = "recording";

    tick();
  }

  // STOP AND PREPARE TIMINGS

  async function stop() {
    if (!clock || !["recording", "paused"].includes(state.status)) return;

    cancelAnimationFrame(raf);

    state.status = "stopping";
    const id = generation;

    try {
      const result = await clock.stop();

      if (id !== generation) return;

      if (!result)
        throw new Error("Unable to capture recording.");

      state.duration = result.duration;
      state.elapsed = result.duration;
      state.status = "stopped";

      if (state.mode === "record")
        state.blob = result.blob;

      merged = null;

      // Incomplete marking must never prevent audio from being saved.

      if (state.marks.length !== list.length) {
        state.note = state.mode === "record"
          ? "Recording ready. Timings incomplete."
          : "Timings incomplete. Repeat the retiming session.";

        return;
      }

      const output = mergeTimings(
        displayDeck,
        $state.snapshot(state.marks).slice(1),
        result.duration
      );

      if (!output.ok) {
        state.note = output.error;
        return;
      }

      merged = output.deck;
      displayDeck = output.deck;

      state.note = state.mode === "record"
        ? "Recording and timings ready to save."
        : "Corrected timings ready to save.";

    } catch (err) {
      state.status = "stopped";
      state.error = err.message || "Unable to stop session.";
    }
  }

  // TIMING MARKS

  function mark() {
    if (!clock || state.status !== "recording") return;

    if (state.cursor >= last) {
      stop();
      return;
    }

    const time = Math.round(clock.now() * 1000) / 1000;

    state.marks = [...state.marks, time];
    state.cursor++;
  }

  function rewind() {
    if (state.mode !== "retime") return;

    clock?.seek(state.marks[state.cursor] ?? 0);
    state.elapsed = clock?.now() ?? state.elapsed;
  }

  function undo() {
    if (state.status !== "recording" || state.cursor <= 0) return;

    state.marks = state.marks.slice(0, -1);
    state.cursor--;

    rewind();
  }

  function goBack(index) {
    if (index < 0 || index > state.cursor) return;

    state.marks = state.marks.slice(0, index + 1);
    state.cursor = index;

    rewind();
  }

  // AUDIO CHECK PLAYBACK

  function timeAt(index) {
    if (state.marks[index] !== undefined)
      return state.marks[index];

    const target = list[index];

    if (!target) return 0;

    const slide = displayDeck.slides[target.slide];

    return target.item === null
      ? slide.start ?? 0
      : slide.data[target.item]?.showAt ?? 0;
  }

  function checkTick() {
    if (!state.checking || !checkClock) return;

    const time = checkClock.now();
    state.elapsed = time;

    const count = complete ? list.length : state.marks.length;

    let index = 0;

    for (let i = 0; i < count; i++) {
      if (timeAt(i) <= time) index = i;
    }

    state.cursor = index;

    checkRaf = requestAnimationFrame(checkTick);
  }

  async function startCheck() {
    if (state.status !== "stopped" || state.checking) return;

    const audio = state.blob ??
      (state.activeVersion?.fileName
        ? `/content/audio/${encodeURIComponent(state.activeVersion.fileName)}`
        : null);

    if (!audio) return;

    const id = generation;
    const nextClock = createAudioClock(audio);

    checkClock = nextClock;
    nextClock.onEnded(stopCheck);

    state.checking = true;

    try {
      await nextClock.start();

      if (id !== generation || !state.checking || checkClock !== nextClock) {
        nextClock.destroy();
        return;
      }

      nextClock.seek(timeAt(state.cursor));
      checkTick();

    } catch (err) {
      if (checkClock === nextClock) stopCheck();
      state.error = err.message;
    }
  }

  // SELECT CONTENT ROW

  function pick(index) {
    if (index < 0 || index >= list.length) return;

    if (state.checking) {
      state.cursor = index;
      checkClock?.seek(timeAt(index));
      return;
    }

    if (state.status === "recording") {
      if (index === state.cursor + 1) mark();
      else if (index <= state.cursor) goBack(index);
      return;
    }

    if (["idle", "stopped"].includes(state.status))
      state.cursor = index;
  }

  // KEYBOARD CONTROLS

  function onKey(event) {
    if (["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(event.target?.tagName))
      return;

    if (event.target?.isContentEditable || !list.length) return;

    const down = event.key === "ArrowDown";
    const up = event.key === "ArrowUp";
    const enter = event.key === "Enter";

    if (!down && !up && !enter) return;

    if (state.checking) {
      if (enter) return;

      event.preventDefault();
      if (event.repeat) return;

      pick(up
        ? Math.max(0, state.cursor - 1)
        : Math.min(last, state.cursor + 1));

      return;
    }

    if (state.status === "recording") {
      event.preventDefault();
      if (event.repeat) return;

      if (up) undo();
      else mark();

      return;
    }

    if (state.status === "paused" || state.status === "starting") return;

    if (!enter && ["idle", "stopped"].includes(state.status)) {
      event.preventDefault();

      state.cursor = up
        ? Math.max(0, state.cursor - 1)
        : Math.min(last, state.cursor + 1);
    }
  }

  // DOWNLOAD UNSAVED AUDIO

  function downloadRecording(deckSlug) {
    if (!state.blob) return;

    const type = state.blob.type;
    const extension = type.includes("ogg") ? "ogg"
      : type.includes("mp4") ? "m4a"
      : type.includes("wav") ? "wav"
      : "webm";

    downloadFile(state.blob, `${deckSlug}.${extension}`);
  }

  // RESET ONLY AFTER SAVING OR EXPLICIT DISCARD

  function finishSaved() {
    clearSession();
  }

  function discard() {
    if (state.status === "stopping") return;
    clearSession();
  }

  function destroy() {
    clearSession();
  }

  return {
    state,

    get deck() { return displayDeck; },
    get list() { return list; },
    get merged() { return merged; },
    get complete() { return complete; },
    get hasUnsavedWork() { return hasUnsavedWork; },

    loadDeck,
    startRecording,
    startRetiming,
    pause,
    resume,
    stop,
    mark,
    undo,
    pick,
    onKey,
    startCheck,
    stopCheck,
    downloadRecording,
    finishSaved,
    discard,
    destroy
  };
}