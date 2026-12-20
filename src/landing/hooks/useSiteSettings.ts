import { useEffect, useState } from 'react';
import { getSiteSettings, type SiteSettings } from '../../services/siteSettings';

/*
  What the admin has switched on or off for the public website (Admin, Website).
  The last answer is kept in the browser, so a returning visitor never sees Finances
  flash in the menu after it was turned off. A first visit shows everything until the
  answer arrives (one small request).
*/
const KEY = 'at.site.settings';
const DEFAULTS: SiteSettings = { financesEnabled: true };

const readStored = (): SiteSettings => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    /* storage may be blocked */
  }
  return DEFAULTS;
};

let current: SiteSettings | null = null;
let request: Promise<SiteSettings> | null = null;
const listeners = new Set<(s: SiteSettings) => void>();

const load = () => {
  if (!request) {
    request = getSiteSettings()
      .then((s) => {
        const next = { ...DEFAULTS, ...s };
        current = next;
        try {
          localStorage.setItem(KEY, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        listeners.forEach((fn) => fn(next));
        return next;
      })
      .catch(() => {
        request = null;
        return current ?? readStored();
      });
  }
  return request;
};

/** Website switches, plus whether the server has answered yet. */
export function useSiteSettings(): SiteSettings & { known: boolean } {
  const [state, setState] = useState<SiteSettings>(() => current ?? readStored());
  const [known, setKnown] = useState(current !== null);
  useEffect(() => {
    const fn = (s: SiteSettings) => {
      setState(s);
      setKnown(true);
    };
    listeners.add(fn);
    load().then(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return { ...state, known };
}

/** Links under /finances belong to the Finances section. */
export const isFinanceHref = (href: string) => href.startsWith('/finances');
