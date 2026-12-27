"use client";

import { useSyncExternalStore } from "react";

/** 12-hour or 24-hour, from the signed-in person's settings. Pages that are not signed in stay on 24 hours. */
let hour12 = false;
const listeners = new Set<() => void>();

export const setClock = (clock?: string) => {
  const next = clock === "12";
  if (next === hour12) return;
  hour12 = next;
  listeners.forEach((tell) => tell());
};
export const usesHour12 = () => hour12;
export const useClock = () => useSyncExternalStore(
  (tell) => (listeners.add(tell), () => void listeners.delete(tell)),
  usesHour12,
  () => false,
);
