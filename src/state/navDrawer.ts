import { atom, useAtom } from "jotai";

const navDrawerCollapsed = atom(false);

export const useNavDrawerCollapsed = () => useAtom(navDrawerCollapsed);
