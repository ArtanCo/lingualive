import { AccessToken } from "livekit-server-sdk";
import superjson from "superjson";
import { schema, type OutputType } from "./livekit-token_POST.schema";

export async function handle(request: Request) {
  try {
    const input = schema.parse(superjson.parse(await request.text()));
    const env = process.env as unknown as Record<string, string | undefined>;
    const apiKey = env["LIVEKIT_API_KEY"];
    const apiSecret = env["LIVEKIT_API_SECRET"];
    const url = env["LIVEKIT_URL"];
    if (!apiKey || !apiSecret || !url) {
      return new Response(superjson.stringify({ error: "LiveKit credentials are not connected yet. Connect LiveKit Cloud in Floot Services." }), { status: 503 });
    }
    const token = new AccessToken(apiKey, apiSecret, { identity: input.identity, name: input.displayName, ttl: "10m" });
    token.addGrant({ roomJoin: true, room: input.room, canPublish: true, canSubscribe: true, canPublishData: true });
    const result = { token: await token.toJwt(), url, room: input.room, identity: input.identity } satisfies OutputType;
    return new Response(superjson.stringify(result), { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid token request";
    return new Response(superjson.stringify({ error: message }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
}