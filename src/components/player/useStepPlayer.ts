"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export interface StepPlayer {
  index: number;
  total: number;
  playing: boolean;
  speed: number; // steps per second
  atEnd: boolean;
  setIndex: (i: number) => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  stepForward: () => void;
  stepBack: () => void;
  reset: () => void;
  setSpeed: (s: number) => void;
}

interface Options {
  initialSpeed?: number;
  autoplay?: boolean;
  loop?: boolean;
  /** Called when the end is reached while looping, before restarting. */
  onLoop?: () => void;
}

/**
 * One reusable player for every visualization. It only knows how many steps
 * there are; each visualizer renders `steps[index]` however it likes.
 */
export function useStepPlayer(total: number, opts: Options = {}): StepPlayer {
  const [index, setIndexState] = useState(0);
  const [playing, setPlaying] = useState(!!opts.autoplay);
  const [speed, setSpeed] = useState(opts.initialSpeed ?? 8);

  const indexRef = useRef(0);
  const totalRef = useRef(total);
  const optsRef = useRef(opts);
  optsRef.current = opts;
  totalRef.current = total;

  const setIndex = useCallback((i: number) => {
    const max = Math.max(0, totalRef.current - 1);
    const clamped = Math.min(Math.max(0, Math.round(i)), max);
    indexRef.current = clamped;
    setIndexState(clamped);
  }, []);

  // Keep the index valid when the step list changes size.
  useEffect(() => {
    if (indexRef.current > Math.max(0, total - 1)) setIndex(Math.max(0, total - 1));
  }, [total, setIndex]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const tick = (now: number) => {
      acc += ((now - last) / 1000) * speed;
      last = now;
      if (acc >= 1) {
        const n = Math.floor(acc);
        acc -= n;
        const max = totalRef.current - 1;
        let next = indexRef.current + n;
        if (next >= max) {
          if (optsRef.current.loop) {
            if (indexRef.current >= max) {
              optsRef.current.onLoop?.();
              next = 0;
            } else next = max;
          } else {
            setIndex(max);
            setPlaying(false);
            return;
          }
        }
        setIndex(next);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, setIndex]);

  const play = useCallback(() => {
    if (indexRef.current >= totalRef.current - 1) setIndex(0);
    setPlaying(true);
  }, [setIndex]);
  const pause = useCallback(() => setPlaying(false), []);
  const toggle = useCallback(() => {
    setPlaying((p) => {
      if (!p && indexRef.current >= totalRef.current - 1) setIndex(0);
      return !p;
    });
  }, [setIndex]);
  const stepForward = useCallback(() => {
    setPlaying(false);
    setIndex(indexRef.current + 1);
  }, [setIndex]);
  const stepBack = useCallback(() => {
    setPlaying(false);
    setIndex(indexRef.current - 1);
  }, [setIndex]);
  const reset = useCallback(() => {
    setPlaying(false);
    setIndex(0);
  }, [setIndex]);

  return {
    index,
    total,
    playing,
    speed,
    atEnd: index >= total - 1,
    setIndex,
    play,
    pause,
    toggle,
    stepForward,
    stepBack,
    reset,
    setSpeed,
  };
}
