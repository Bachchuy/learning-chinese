import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";

const expectedSize = 9_122_364;
const path = () => join(process.cwd(), "..", "_private-curriculum", "textbook-audio", "hanyu", "v1", "l1.mp3");

function allowed(request: Request) {
  const host = new URL(request.url).hostname;
  const header = request.headers.get("host") ?? "";
  // Private local development only. Never serve the textbook on Vercel.
  return process.env.NODE_ENV === "development" &&
    ["127.0.0.1", "localhost"].includes(host) &&
    /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(header) &&
    request.headers.get("sec-fetch-site") !== "cross-site" &&
    (request.headers.get("x-forwarded-for") ?? "127.0.0.1").split(",").every(ip => ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(ip.trim()));
}

async function serve(request: Request, head = false) {
  if (!allowed(request)) return new Response(null, { status: 404 });
  let size: number;
  try {
    const file = await stat(path());
    if (!file.isFile() || file.size !== expectedSize) return new Response(null, { status: 404 });
    size = file.size;
  } catch { return new Response(null, { status: 404 }); }

  const headers = new Headers({
    "Content-Type": "audio/mpeg",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-store",
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-Content-Type-Options": "nosniff",
  });
  let start = 0, end = size - 1, status = 200;
  const range = request.headers.get("range");
  if (range && !head) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range);
    const invalid = () => new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    if (!m || (!m[1] && !m[2])) return invalid();
    if (!m[1]) {
      const suffix = Number(m[2]);
      if (!Number.isSafeInteger(suffix) || suffix <= 0) return invalid();
      start = Math.max(0, size - suffix);
    } else {
      start = Number(m[1]); end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    }
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= size || end < start) return invalid();
    status = 206;
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  }
  headers.set("Content-Length", String(end - start + 1));
  if (head) return new Response(null, { status, headers });
  const body = Readable.toWeb(createReadStream(path(), { start, end })) as ReadableStream<Uint8Array>;
  return new Response(body, { status, headers });
}

export async function HEAD(request: Request) { return serve(request, true); }
export async function GET(request: Request) { return serve(request); }
