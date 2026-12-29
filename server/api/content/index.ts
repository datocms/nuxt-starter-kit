import { buildRequestInit } from '@datocms/cda-client';
import { datocmsRequestOptions, readGraphqlRequest } from '~/lib/api/graphqlRequest';
import { ensureHttpMethods } from '~/lib/api/utils';

/**
 * This API route executes a GraphQL query on the DatoCMS Content Delivery API,
 * and returns the response. `composables/useQuery.ts` calls it, so that the API
 * token stays on the server.
 *
 * The route is public and accepts any query. It returns drafts if the request
 * has a valid Draft Mode cookie, and published content if not.
 */
export default eventHandler(async (event) => {
  ensureHttpMethods(event, 'POST');

  const { query, variables } = await readGraphqlRequest(event);

  const response = await fetch(
    'https://graphql.datocms.com/',
    buildRequestInit(query, { variables, ...datocmsRequestOptions(event) }),
  );

  setResponseStatus(event, response.status);

  return response.json();
});
