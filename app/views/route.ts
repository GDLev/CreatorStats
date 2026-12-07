// Number of searches so far, as plain text.
import { views } from "@/lib/views";

export const dynamic = "force-dynamic";

export const GET = () => new Response(String(views()), { headers: { "Content-Type": "text/plain", "Cache-Control": "public, max-age=600" } });
