import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterProvider,
  useParams,
  useRouterState,
} from "@tanstack/react-router";

import { FolderOpenIcon } from "lucide-react";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@backlit/design-system";
import {
  BacklitApp,
  BacklitShell,
  BacklitViewPage,
  parseSearchParams,
  stringifySearchParams,
} from "@backlit/ui";
import type {
  LinkComponent,
  NavigateFunction,
  SearchParams,
  SearchParamsAdapter,
} from "@backlit/ui/types";
import calendar from "@backlit/calendar/client";

import { agentChatClient } from "./agent_chat.tsx";
import { ChartSpike } from "./chart_spike.tsx";
import "./app.css";

/*
 * The host owns the router ([[0044]]). This builds a code-based TanStack router —
 * Backlit's shell as the root route, its page dropped into one splat route —
 * and mounts it inside `BacklitApp`, which supplies the client and registries.
 * `BacklitApp` knows nothing of routing.
 *
 * The app authors no chrome ([[0066]]): the shell, the sidebar and the brand all
 * come from `@backlit/ui`, drawn from the manifest this app declared in
 * `defineApp`. What is left here is routing and the link that serves it.
 */

/**
 * Serializes an address tail into this app's URL shape: the args in declared
 * order, one segment each ([[0094]]). The splat route below parses it back the
 * same way, and neither side ever interprets an arg.
 */
const toTail = (args: string[] | undefined) =>
  args === undefined || args.length === 0
    ? ""
    : `/${args.map(encodeURIComponent).join("/")}`;

/** The inverse: the splat's remainder back into ordered args. */
const fromTail = (splat: string | undefined) =>
  splat === undefined || splat === ""
    ? undefined
    : splat.split("/").map(decodeURIComponent);

/*
 * The link Backlit renders through ([[0065]]). It is handed an address and turns
 * it into this app's URL, which is the whole of what Backlit knows about routing:
 * the `resource/view/…args` shape lives here and nowhere in the renderer.
 */
const link: LinkComponent = ({
  resource,
  view,
  args,
  search,
  children,
  className,
}) =>
  args && args.length > 0 ? (
    <Link
      className={className}
      to="/$resource/$view/$"
      params={{ resource, view, _splat: toTail(args).slice(1) }}
      search={(search ?? {}) as never}
    >
      {children}
    </Link>
  ) : (
    <Link
      className={className}
      to="/$resource/$view"
      params={{ resource, view }}
      search={(search ?? {}) as never}
    >
      {children}
    </Link>
  );

/*
 * The same job as the link, for when nothing was clicked: an action's redirect
 * says where to go and this host turns that into a navigation ([[0092]]).
 */
const navigate: NavigateFunction = ({ resource, view, args, search }) => {
  if (args && args.length > 0) {
    void router.navigate({
      to: "/$resource/$view/$",
      params: { resource, view, _splat: toTail(args).slice(1) },
      search: (search ?? {}) as never,
    });
    return;
  }

  void router.navigate({
    to: "/$resource/$view",
    params: { resource, view },
    search: (search ?? {}) as never,
  });
};

/*
 * The router's search functions come from Backlit's own parse and stringify
 * pair, so the browser URL reads the same as the API request: plain keys for
 * the root, `zone[name]` keys for a zone, repeated keys for arrays.
 * TanStack's default functions write JSON values, which is why they are
 * replaced.
 */
const parseSearch = (searchStr: string): SearchParams =>
  parseSearchParams(searchStr);

const stringifySearch = (search: Record<string, unknown>): string => {
  const text = stringifySearchParams(search as SearchParams);
  return text === "" ? "" : `?${text}`;
};

/*
 * The third router seam, beside the link and the navigate function: Backlit
 * reads and writes the page's search state through it, and never touches the
 * URL. The read is the router's own hook, so every reader re-renders on
 * every change. The write navigates, so the router sees the change and the
 * back button undoes a filter.
 */
const searchParams: SearchParamsAdapter = {
  useRead: () =>
    useRouterState({
      select: (state) => state.location.search as SearchParams,
    }),
  write: (next) => {
    void router.navigate({ to: ".", search: next as never });
  },
};

// The shell is the root route, so it reads the address the router matched and
// hands it to Backlit ([[0065]]) — which area to draw follows from it.
const rootRoute = createRootRoute({
  component: function Root() {
    const { resource, view, _splat } = useParams({ strict: false });
    const args = fromTail(_splat);

    return (
      <BacklitShell
        {...(resource && { resource })}
        {...(view && { view })}
        {...(args && { args })}
      >
        <Outlet />
      </BacklitShell>
    );
  },
});

// The landing route, shown before a resource is picked from the navigation.
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: () => (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FolderOpenIcon />
        </EmptyMedia>
        <EmptyTitle>Pick a resource</EmptyTitle>
        <EmptyDescription>
          Choose a view from the sidebar to get started.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  ),
});

// The page. One splat route serves every address ([[0094]]): the fixed prefix
// names the resource and the view, and whatever follows is the args tail,
// forwarded blind — the route holds the address, the page hands it to the
// client, and the server zips the tail against the declaration it holds.
// Backlit never sees a path.
const viewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/$resource/$view/$",
  component: function SplatViewRoute() {
    const { resource, view, _splat } = viewRoute.useParams();
    const args = fromTail(_splat);
    return (
      <BacklitViewPage
        resource={resource}
        view={view}
        {...(args && { args })}
      />
    );
  },
});

// The same page for an address with no tail. TanStack's splat matches one or
// more segments, so the bare `resource/view` needs its own route; both render
// the one page because there is one kind of view.
const bareViewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/$resource/$view",
  component: function BareViewRoute() {
    const { resource, view } = bareViewRoute.useParams();
    return <BacklitViewPage resource={resource} view={view} />;
  },
});

// The chart spike: a plain page inside the shell, outside Backlit's nodes.
const chartSpikeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/spike/charts",
  component: ChartSpike,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  chartSpikeRoute,
  viewRoute,
  bareViewRoute,
]);
const router = createRouter({ routeTree, parseSearch, stringifySearch });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Missing #root element");
}

createRoot(rootElement).render(
  <StrictMode>
    <BacklitApp
      baseUrl="/api"
      link={link}
      navigate={navigate}
      searchParams={searchParams}
      extensions={[calendar, agentChatClient]}
    >
      <RouterProvider router={router} />
    </BacklitApp>
  </StrictMode>,
);
