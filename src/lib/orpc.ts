import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createRouterClient } from "@orpc/server";
import type { RouterClient } from "@orpc/server";
import { createIsomorphicFn } from "@tanstack/react-start";
import { env } from "cloudflare:workers";
import { appRouter } from "../server/router";

interface Bindings {
  DB: D1Database;
  REVIEW_TOKEN: string | undefined;
}

const getClient = createIsomorphicFn()
  .server(() => {
    const bindings = env as unknown as Bindings;
    return createRouterClient(appRouter, {
      context: () => ({ db: bindings.DB, reviewToken: bindings.REVIEW_TOKEN }),
    });
  })
  .client((): RouterClient<typeof appRouter> => {
    const link = new RPCLink({ url: `${window.location.origin}/api/rpc` });
    return createORPCClient(link);
  });

export const api: RouterClient<typeof appRouter> = getClient();
