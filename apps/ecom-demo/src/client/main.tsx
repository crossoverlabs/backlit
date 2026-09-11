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
  BacklitViewDialogs,
  BacklitViewPage,
  parseSearchParams,
  stringifySearchParams,
} from "@backlit/ui";
import type {
  DialogRequest,
  LinkComponent,
  NavigateFunction,
  SearchParams,
  SearchParamsAdapter,
} from "@backlit/ui/types";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /**
     * The views open over the current page, bottom first. Each history
     * entry snapshots the whole stack, so opening one dialog over another
     * pushes a longer stack and walking back pops to the shorter one.
     */
    backlitDialogs?: DialogRequest[];
  }
}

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

const link: LinkComponent = ({
  resource,
  view,
  args,
  mode,
  search,
  children,
  className,
}) => {
  // A dialog link is the masked navigation `navigate` makes, as an anchor:
  // the same state entry and the same mask, so the address bar and a reload
  // read the same either way.
  if (mode === "modal" || mode === "drawer") {
    const entry: DialogRequest = {
      resource,
      view,
      ...(args && args.length > 0 && { args }),
      mode,
      ...(search && { search }),
    };

    return (
      <Link
        className={className}
        to="."
        search={true}
        state={(previous) => ({
          ...previous,
          backlitDialogs: [...(previous.backlitDialogs ?? []), entry],
        })}
        mask={maskFor(entry)}
      >
        {children}
      </Link>
    );
  }

  return args && args.length > 0 ? (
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
};

/*
 * A dialog's own URL, shown in the address bar while it is open: the view's
 * address with the dialog's search. A reload loads it for real and renders
 * the view as a page.
 */
const maskFor = ({ resource, view, args, search }: DialogRequest) =>
  args && args.length > 0
    ? {
        to: "/$resource/$view/$" as const,
        params: { resource, view, _splat: toTail(args).slice(1) },
        search: (search ?? {}) as never,
        unmaskOnReload: true,
      }
    : {
        to: "/$resource/$view" as const,
        params: { resource, view },
        search: (search ?? {}) as never,
        unmaskOnReload: true,
      };

const navigate: NavigateFunction = ({ resource, view, args, mode, search }) => {
  // A dialog target is a masked navigation that stays on the current
  // location: the page keeps rendering, the dialog rides history state with
  // its own search, and the address bar shows the dialog view's own URL.
  if (mode === "modal" || mode === "drawer") {
    const entry: DialogRequest = {
      resource,
      view,
      ...(args && { args }),
      mode,
      ...(search && { search }),
    };

    void router.navigate({
      to: ".",
      search: true,
      state: (previous) => ({
        ...previous,
        backlitDialogs: [...(previous.backlitDialogs ?? []), entry],
      }),
      mask: maskFor(entry),
    });
    return;
  }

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

const parseSearch = (searchStr: string): SearchParams =>
  parseSearchParams(searchStr);

const stringifySearch = (search: Record<string, unknown>): string => {
  const text = stringifySearchParams(search as SearchParams);
  return text === "" ? "" : `?${text}`;
};

/*
 * The page reads and writes the real location. A dialog is a masked
 * navigation, so its own URL is the mask: a dialog surface reads the mask's
 * search and writes it back as a new mask over the same page and state.
 */
/*
 * The page reads and writes the real location. A dialog reads and writes
 * the `search` of its own entry in history state, and the mask follows, so
 * the address bar shows the dialog's current URL and the page underneath
 * keeps its own.
 */
const EMPTY_SEARCH: SearchParams = {};

const searchParams: SearchParamsAdapter = {
  useRead: (dialog) =>
    useRouterState({
      select: (state) =>
        dialog === undefined
          ? (state.location.search as SearchParams)
          : (state.location.state.backlitDialogs?.[dialog]?.search ??
            EMPTY_SEARCH),
    }),
  write: (next, dialog) => {
    if (dialog === undefined) {
      void router.navigate({ to: ".", search: next as never });
      return;
    }

    const stack = router.state.location.state.backlitDialogs ?? [];
    const entry = stack[dialog];
    if (entry === undefined) {
      return;
    }

    const updated: DialogRequest = { ...entry, search: next };
    void router.navigate({
      to: ".",
      search: true,
      state: (previous) => ({
        ...previous,
        backlitDialogs: stack.map((member, at) =>
          at === dialog ? updated : member,
        ),
      }),
      mask: maskFor(updated),
    });
  },
};

const rootRoute = createRootRoute({
  component: function Root() {
    const { resource, view, _splat } = useParams({ strict: false });
    const args = fromTail(_splat);
    const dialogs =
      useRouterState({
        select: (state) => state.location.state.backlitDialogs,
      }) ?? [];

    return (
      <BacklitShell
        {...(resource && { resource })}
        {...(view && { view })}
        {...(args && { args })}
      >
        <Outlet />
        <BacklitViewDialogs
          targets={dialogs}
          onClose={() => router.history.back()}
        />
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
