import { onError } from "@orpc/server";
import { RPCHandler } from "@orpc/server/fetch";
import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";
import { appRouter } from "../server/router";

interface Bindings {
  DB: D1Database;
  REVIEW_TOKEN: string | undefined;
}

const handler = new RPCHandler(appRouter, {
  interceptors: [onError((error) => console.error(error))],
});

export const Route = createFileRoute("/api/rpc/$")({
  server: {
    handlers: {
      ANY: async ({ request }) => {
        const bindings = env as unknown as Bindings;
        const { response } = await handler.handle(request, {
          prefix: "/api/rpc",
          context: { db: bindings.DB, reviewToken: bindings.REVIEW_TOKEN },
        });
        return response ?? new Response("Not Found", { status: 404 });
      },
    },
  },
});
