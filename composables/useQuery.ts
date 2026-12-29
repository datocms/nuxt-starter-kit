import type { AsyncData } from '#app';
import { print } from '@0no-co/graphql.web';
import type { TadaDocumentNode } from 'gql.tada';
import { hash } from 'ohash';
import { useQuerySubscription } from 'vue-datocms';

const isServer = typeof window === 'undefined';

type Options<Variables> = {
  variables?: Variables;
};

/**
 * `useQuery` is a composable for fetching content from DatoCMS using its
 * Content Delivery API.
 *
 * The query goes to `/api/content`, a route of this website. The route adds the
 * API token on the server, and returns drafts if Draft Mode is ON, or published
 * content if it is OFF.
 *
 * During server-side rendering, `useFetch` calls the route directly, with no
 * HTTP request and with the cookies of the visitor, and forwards the data to
 * the client in the payload. On client-side navigation, the browser calls the
 * route.
 *
 * When Draft Mode is ON, we also use the result of the query to initialize the
 * `useQuerySubscription` composable provided by vue-datocms. It keeps the
 * content up-to-date in real-time.
 */
export async function useQuery<Result, Variables>(
  query: TadaDocumentNode<Result, Variables>,
  options?: Options<Variables>,
) {
  const isDraftModeEnabled = useDraftMode();

  const initialData = await useFetch('/api/content', {
    method: 'POST',
    body: { query: print(query), variables: options?.variables },
    key: hash([query, options]),
    transform: (response: { data: Result; errors?: any[] }) => {
      if (response.errors)
        throw new Error(
          `Something went wrong while executing the query: ${JSON.stringify(response.errors)}`,
        );

      return response.data;
    },
  });

  // If the Draft Mode is off, or if it is active but the composable is run
  // server-side, we simply return the result of the query.
  if (!isDraftModeEnabled || isServer) {
    return initialData.data;
  }

  // If we are in Draft Mode instead, and the composable is run client-side,
  // then we initiate the connection with the DatoCMS Real-time Updates API. The
  // route creates the channel, so the browser needs no API token.
  return useQuerySubscription<Result, Variables>({
    query,
    variables: options?.variables,
    channelCreationUrl: '/api/realtime-subscriptions',
    initialData: (initialData as AsyncData<Result, null>).data.value,
  }).data;
}
