import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Prefetch only where individual links opt in; product detail loaders make
    // server calls, so globally preloading every hovered product is wasteful.
    defaultPreload: false,
    defaultPendingComponent: RoutePending,
    defaultPendingMs: 140,
    defaultPendingMinMs: 180,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};

function RoutePending() {
  return (
    <div className="route-pending" role="status" aria-live="polite" aria-label="Loading page">
      <span className="route-pending__wordmark">
        COMFORT <span>WARE</span>
      </span>
      <span className="route-pending__track" aria-hidden="true">
        <span />
      </span>
    </div>
  );
}
