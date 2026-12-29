import { jwtDecode } from 'jwt-decode';

/*
 * A composable that tells if Draft Mode is on, from the Draft Mode cookie. It
 * also runs in the browser, which does not have the secret, so it does not
 * verify the signature of the cookie.
 *
 * It's not a security issue: this result only selects what the interface shows.
 * The API routes verify the cookie before they return drafts, so a forged
 * cookie gives published content.
 */
export function useDraftMode() {
  const config = useRuntimeConfig();
  const cookie = useCookie(config.public.draftModeCookieName);

  if (!cookie.value) {
    return false;
  }

  try {
    return jwtDecode<{ enabled?: boolean }>(cookie.value).enabled === true;
  } catch (e) {
    return false;
  }
}
