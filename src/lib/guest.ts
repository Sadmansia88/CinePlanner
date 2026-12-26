import { createContext, useContext } from 'react';

/** Set while someone is trying the app without an account; calling it opens sign-up. */
export const GuestContext = createContext<(() => void) | null>(null);
export const useGuest = () => useContext(GuestContext);
