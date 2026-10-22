import { safeReturnTo } from './auth-return';

const githubStateKey = 'wayline-user-github-oauth-state';
const githubVerifierKey = 'wayline-user-github-oauth-verifier';
const githubReturnToKey = 'wayline-user-github-oauth-return-to';

function randomBase64Url(byteLength: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLength));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/gu, '-')
    .replace(/\//gu, '_')
    .replace(/=+$/gu, '');
}

async function sha256Base64Url(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/gu, '-')
    .replace(/\//gu, '_')
    .replace(/=+$/gu, '');
}

export async function startGitHubOAuth(returnTo = '/'): Promise<void> {
  const clientId = import.meta.env.VITE_GITHUB_CLIENT_ID?.trim();
  if (!clientId) throw new Error('GitHub OAuth client is not configured');

  const state = randomBase64Url(32);
  const verifier = randomBase64Url(64);
  const challenge = await sha256Base64Url(verifier);
  const redirectUri = `${window.location.origin}/oauth/github/callback`;

  sessionStorage.setItem(githubStateKey, state);
  sessionStorage.setItem(githubVerifierKey, verifier);
  sessionStorage.setItem(githubReturnToKey, safeReturnTo(returnTo));

  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('scope', 'user:email');
  url.searchParams.set('state', state);
  url.searchParams.set('code_challenge', challenge);
  url.searchParams.set('code_challenge_method', 'S256');
  window.location.assign(url);
}

export function consumeGitHubOAuthCallback(search: string): { code: string; verifier: string; returnTo: string } {
  const query = new URLSearchParams(search);
  const providerError = query.get('error_description') ?? query.get('error');
  if (providerError) throw new Error(providerError);

  const code = query.get('code');
  const state = query.get('state');
  const expectedState = sessionStorage.getItem(githubStateKey);
  const verifier = sessionStorage.getItem(githubVerifierKey);
  const returnTo = safeReturnTo(sessionStorage.getItem(githubReturnToKey));

  sessionStorage.removeItem(githubStateKey);
  sessionStorage.removeItem(githubVerifierKey);
  sessionStorage.removeItem(githubReturnToKey);

  if (!code || !state || !expectedState || state !== expectedState || !verifier) {
    throw new Error('Invalid GitHub OAuth callback');
  }
  return { code, verifier, returnTo };
}
