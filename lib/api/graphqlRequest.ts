import type { EventHandlerRequest, H3Event } from 'h3';
import { isDraftModeEnabled } from '~/lib/api/draftMode';

type GraphqlRequest = {
  query: string;
  variables?: Record<string, unknown>;
};

/**
 * To be used on API routes: reads the GraphQL query and its variables from the
 * request body. These are the only values that the browser can set.
 */
export async function readGraphqlRequest(
  event: H3Event<EventHandlerRequest>,
): Promise<GraphqlRequest> {
  const body = await readBody(event, { strict: true });
  const { query, variables } = body ?? {};

  if (typeof query !== 'string' || !query) {
    throw createError({ statusCode: 400, message: 'Missing GraphQL query' });
  }

  if (variables !== undefined && (typeof variables !== 'object' || Array.isArray(variables))) {
    throw createError({ statusCode: 400, message: 'Invalid GraphQL variables' });
  }

  return { query, variables: variables ?? undefined };
}

/**
 * To be used on API routes: returns the API token and the options for a request
 * to DatoCMS. The Draft Mode session of the incoming request selects drafts or
 * published content. Never read these options from the request body.
 */
export function datocmsRequestOptions(event: H3Event<EventHandlerRequest>) {
  const config = useRuntimeConfig();
  const includeDrafts = isDraftModeEnabled(event);

  if (!config.datocmsReadonlyApiToken) {
    throw new Error('Missing API token');
  }

  return {
    token: config.datocmsReadonlyApiToken,
    includeDrafts,
    excludeInvalid: true,
    /*
     * Enable content-link for draft content only. This embeds stega-encoded
     * metadata in text fields, which the @datocms/content-link package uses
     * to create click-to-edit overlays. When editors click on content, they're
     * taken directly to the corresponding field in the DatoCMS editor.
     *
     * This works both:
     * - On the standalone website (opens DatoCMS in a new tab)
     * - Inside the Web Previews plugin Visual mode (opens field in side panel)
     *
     * Only enabled for draft content to avoid the overhead in production.
     */
    contentLink: includeDrafts ? ('v1' as const) : undefined,
    baseEditingUrl: includeDrafts ? config.public.datocmsBaseEditingUrl : undefined,
  };
}
