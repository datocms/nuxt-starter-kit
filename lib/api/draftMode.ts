import type { EventHandlerRequest, H3Event } from 'h3';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import type { CookieSerializeOptions } from 'cookie-es';

/**
 * Generates a JSON Web Token (JWT) that is used as a signed cookie for entering
 * Draft Mode. The browser can read the cookie, so do not put secrets in it.
 */
function jwtToken() {
  const config = useRuntimeConfig();
  return jwt.sign({ enabled: true }, config.signedCookieJwtSecret);
}

const DRAFT_MODE_SERIALIZE_OPTIONS: CookieSerializeOptions = {
  partitioned: true,
  secure: true,
  sameSite: 'none',
};

/**
 * To be used on API routes: sets the signed cookie required to enter Draft
 * Mode.
 */
export function enableDraftMode(event: H3Event<EventHandlerRequest>) {
  const config = useRuntimeConfig();

  setCookie(event, config.public.draftModeCookieName, jwtToken(), DRAFT_MODE_SERIALIZE_OPTIONS);
}

/**
 * To be used on API routes: disables Draft Mode by deleting the cookie.
 */
export function disableDraftMode(event: H3Event<EventHandlerRequest>) {
  const config = useRuntimeConfig();

  deleteCookie(event, config.public.draftModeCookieName, DRAFT_MODE_SERIALIZE_OPTIONS);
}

/**
 * To be used on API routes: checks if Draft Mode is enabled for a given
 * request. It retrieves the cookie and verifies its JWT token.
 */
export function isDraftModeEnabled(event: H3Event<EventHandlerRequest>) {
  const config = useRuntimeConfig();
  const cookie = getCookie(event, config.public.draftModeCookieName);

  if (!cookie) {
    return false;
  }

  try {
    const payload = jwt.verify(cookie, config.signedCookieJwtSecret) as JwtPayload;

    return payload.enabled === true;
  } catch (e) {
    return false;
  }
}

/**
 * To be used on API routes: returns the HTTP headers needed to enable Draft Mode.
 */
export function draftModeHeaders(): HeadersInit {
  const config = useRuntimeConfig();

  return {
    Cookie: `${config.public.draftModeCookieName}=${jwtToken()};`,
  };
}
