import { RequestRefusedError, TooManyRequestsError, createChannel } from 'datocms-listen';
import { datocmsRequestOptions, readGraphqlRequest } from '~/lib/api/graphqlRequest';
import { handleUnexpectedError } from '~/lib/api/utils';

/**
 * This API route creates a channel of the DatoCMS Real-time Updates API. The
 * API token stays on the server: the browser receives only the URL of the
 * channel, and opens it with no token.
 *
 * https://www.datocms.com/docs/real-time-updates-api/api-reference
 *
 * The route is public and accepts any query. The channel sends drafts if the
 * request has a valid Draft Mode cookie, and published content if not.
 *
 * A channel URL expires after some seconds, and the browser asks for a new one
 * each time it connects. Do not cache the response.
 */
export default eventHandler(async (event) => {
  const { query, variables } = await readGraphqlRequest(event);

  try {
    const { url } = await createChannel(query, { variables, ...datocmsRequestOptions(event) });

    return { url };
  } catch (error) {
    // The browser tries again after a 429, and stops after any other 4xx status
    if (error instanceof TooManyRequestsError || error instanceof RequestRefusedError) {
      const retryAfter = error.response.headers.get('Retry-After');

      if (retryAfter) {
        event.node.res.setHeader('Retry-After', retryAfter);
      }

      throw createError({ statusCode: error.response.status, message: error.message });
    }

    handleUnexpectedError(error);
  }
});
