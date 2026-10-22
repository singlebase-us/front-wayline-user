interface GoogleCredentialResponse {
  credential?: string;
}

interface GooglePromptNotification {
  isNotDisplayed: () => boolean;
  isSkippedMoment: () => boolean;
  isDismissedMoment: () => boolean;
  getNotDisplayedReason?: () => string;
  getSkippedReason?: () => string;
  getDismissedReason?: () => string;
}

interface GoogleIdentityApi {
  initialize: (options: { client_id: string; callback: (response: GoogleCredentialResponse) => void }) => void;
  prompt: (callback: (notification: GooglePromptNotification) => void) => void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentityApi } };
  }
}

let scriptPromise: Promise<void> | null = null;

function loadGoogleIdentityServices(): Promise<void> {
  if (window.google?.accounts.id) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Unable to load Google Identity Services'));
    document.head.append(script);
  });
  return scriptPromise;
}

export async function requestGoogleCredential(): Promise<string> {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
  if (!clientId) throw new Error('Google OAuth client is not configured');
  await loadGoogleIdentityServices();

  const identity = window.google?.accounts.id;
  if (!identity) throw new Error('Google Identity Services is unavailable');

  return await new Promise<string>((resolve, reject) => {
    identity.initialize({
      client_id: clientId,
      callback: ({ credential }) => credential
        ? resolve(credential)
        : reject(new Error('Google did not return an identity credential')),
    });
    identity.prompt((notification) => {
      if (notification.isNotDisplayed()) {
        reject(new Error(notification.getNotDisplayedReason?.() ?? 'Google sign-in could not be displayed'));
      } else if (notification.isSkippedMoment()) {
        reject(new Error(notification.getSkippedReason?.() ?? 'Google sign-in was skipped'));
      } else if (notification.isDismissedMoment()) {
        reject(new Error(notification.getDismissedReason?.() ?? 'Google sign-in was dismissed'));
      }
    });
  });
}
