import { createContext, useContext } from "react";
import type { UniMe } from "../../services/university";

/* The signed-in university staff member and their university, for every portal page. */
export const UniContext = createContext<{ me: UniMe | null; refresh: () => void }>({ me: null, refresh: () => undefined });
export const useUni = () => useContext(UniContext);
