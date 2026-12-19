// PWA runtime: service worker registration, update detection, and the
// Android/desktop-Chrome install prompt. UI lives in components/PwaPrompts.
//
// Call initPwa() once, before the React tree renders, so early browser events
// (beforeinstallprompt, an already-waiting worker) are not missed.

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface PwaState {
  updateReady: boolean;
  installEvent: BeforeInstallPromptEvent | null;
}

let state: PwaState = { updateReady: false, installEvent: null };
let waitingWorker: ServiceWorker | null = null;
let reloadOnControllerChange = false;
const listeners = new Set<() => void>();

const setState = (patch: Partial<PwaState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export const getPwaState = () => state;

export const subscribePwa = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** True when running as an installed app (home-screen icon), not in a browser tab. */
export const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

export const isIos = () =>
  /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
  // iPadOS 13+ reports itself as a Mac
  (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);

/** Activate the new version: the page reloads once the new worker takes control. */
export const applyUpdate = () => {
  if (!waitingWorker) return;
  reloadOnControllerChange = true;
  waitingWorker.postMessage({ type: "SKIP_WAITING" });
};

/** Show the native install dialog (Android / Chromium). Returns true if installed. */
export const promptInstall = async () => {
  const evt = state.installEvent;
  if (!evt) return false;
  await evt.prompt();
  const { outcome } = await evt.userChoice;
  setState({ installEvent: null });
  return outcome === "accepted";
};

const onUpdateFound = (worker: ServiceWorker) => {
  waitingWorker = worker;
  setState({ updateReady: true });
};

const registerServiceWorker = () => {
  if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!reloadOnControllerChange) return;
    reloadOnControllerChange = false;
    window.location.reload();
  });

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${process.env.PUBLIC_URL}/service-worker.js`)
      .then((registration) => {
        // A new version finished installing during a previous visit.
        if (registration.waiting && navigator.serviceWorker.controller) {
          onUpdateFound(registration.waiting);
        }

        registration.addEventListener("updatefound", () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener("statechange", () => {
            // With no controller this is the first install, not an update.
            if (installing.state === "installed" && navigator.serviceWorker.controller) {
              onUpdateFound(installing);
            }
          });
        });

        // Installed apps can stay open for days: check for a new deploy hourly
        // and whenever the app comes back to the foreground.
        const checkForUpdate = () => registration.update().catch(() => undefined);
        window.setInterval(checkForUpdate, 60 * 60 * 1000);
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") checkForUpdate();
        });
      })
      .catch((error) => {
        // eslint-disable-next-line no-console
        console.error("Service worker registration failed:", error);
      });
  });
};

export const initPwa = () => {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault(); // keep it for our own "Install" button
    setState({ installEvent: event as BeforeInstallPromptEvent });
  });
  window.addEventListener("appinstalled", () => setState({ installEvent: null }));

  registerServiceWorker();
};
