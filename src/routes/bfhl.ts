import { createFileRoute } from "@tanstack/react-router";

import { processBfhlData } from "@/lib/bfhl";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With, Accept, Origin",
  "Access-Control-Max-Age": "86400",
};

export const Route = createFileRoute("/bfhl")({
  server: {
    handlers: {
      OPTIONS: async () => {
        return new Response(null, { status: 204, headers: corsHeaders });
      },
      POST: async ({ request }) => {
        try {
          const body = await request.json();
          return Response.json(processBfhlData(body?.data), { headers: corsHeaders });
        } catch {
          return Response.json(
            { error: "Invalid JSON body. Expected { data: string[] }." },
            { status: 400, headers: corsHeaders },
          );
        }
      },
    },
  },
});