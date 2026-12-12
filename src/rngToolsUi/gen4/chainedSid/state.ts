import { atom } from "jotai";

/** The player's TID, entered once before catching any Red Gyarados. */
export const chainedSidTidAtom = atom<number | null>(null);

/** The SID once the search narrows it down to one result, otherwise null. */
export const chainedSidFoundAtom = atom<number | null>(null);
