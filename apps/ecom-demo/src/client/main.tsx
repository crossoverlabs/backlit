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

import "./app.css";

/*
 * The demo store host: the same code-based TanStack router as the playground.
 * The host owns the router; Backlit's shell is the root route and its page is
 * dropped into one splat route.
 */

const toTail = (args: string[] | undefined) =>
  args === undefined || args.length === 0
    ? ""
    : `/${args.map(encodeURIComponent).join("/")}`;

const fromTail = (splat: string | undefined) =>
  splat === undefined || splat === ""
    ? undefined
    : splat.split("/").map(decodeURIComponent);

const link: LinkComponent = ({ resource, view, args, children, className }) =>
  args && args.length > 0 ? (
    <Link
      className={className}
      to="/$resource/$view/$"
      params={{ resource, view, _splat: toTail(args).slice(1) }}
    >
      {children}
    </Link>
  ) : (
    <Link
      className={className}
      to="/$resource/$view"
      params={{ resource, view }}
    >
      {children}
    </Link>
  );

const navigate: NavigateFunction = ({ resource, view, args }) => {
  if (args && args.length > 0) {
    void router.navigate({
      to: "/$resource/$view/$",
      params: { resource, view, _splat: toTail(args).slice(1) },
    });
    return;
  }

  void router.navigate({ to: "/$resource/$view", params: { resource, view } });
};

const parseSearch = (searchStr: string): SearchParams =>
  parseSearchParams(searchStr);

const stringifySearch = (search: Record<string, unknown>): string => {
  const text = stringifySearchParams(search as SearchParams);
  return text === "" ? "" : `?${text}`;
};

const searchParams: SearchParamsAdapter = {
  useRead: () =>
    useRouterState({
      select: (state) => state.location.search as SearchParams,
    }),
  write: (next) => {
    void router.navigate({ to: ".", search: next as never });
  },
};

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

const bareViewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/$resource/$view",
  component: function BareViewRoute() {
    const { resource, view } = bareViewRoute.useParams();
    return <BacklitViewPage resource={resource} view={view} />;
  },
});

const routeTree = rootRoute.addChildren([indexRoute, viewRoute, bareViewRoute]);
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
      locale="pt-BR"
      link={link}
      navigate={navigate}
      searchParams={searchParams}
    >
      <RouterProvider router={router} />
    </BacklitApp>
  </StrictMode>,
);
