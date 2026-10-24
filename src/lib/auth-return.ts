const defaultReturnTo = '/';
const validationOrigin = 'https://wayline.invalid';

export function safeReturnTo(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return defaultReturnTo;
  }
  try {
    const parsed = new URL(value, validationOrigin);
    if (parsed.origin !== validationOrigin) return defaultReturnTo;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return defaultReturnTo;
  }
}

export function returnToFromSearch(search: string): string {
  return safeReturnTo(new URLSearchParams(search).get('return_to'));
}

export function signInPath(returnTo: string): string {
  const safePath = safeReturnTo(returnTo);
  return safePath === defaultReturnTo
    ? '/sign-in'
    : `/sign-in?return_to=${encodeURIComponent(safePath)}`;
}

export function signUpPath(returnTo: string): string {
  const safePath = safeReturnTo(returnTo);
  return safePath === defaultReturnTo
    ? '/sign-up'
    : `/sign-up?return_to=${encodeURIComponent(safePath)}`;
}
