const CACHE_NAME = "xylora-public-assets-v1";
const EXPIRES_HEADER = "x-xylora-cache-expires";
const MAX_ENTRIES = 128;
const MAX_BYTES = 2 * 1024 * 1024;
const DESTINATIONS = new Set(["image", "font", "style", "script"]);
class CacheEntryTooLarge extends Error {}

export function recoverWispConnection(transport) {
  const request = transport.request.bind(transport);
  let generation = 0;
  let reconnecting;
  transport.request = async (...args) => {
    for (let attempt = 0; ; attempt++) {
      const startedGeneration = generation;
      try {
        return await request(...args);
      } catch (error) {
        const message = String(error);
        const multiplexorEnded = message.includes("MuxTaskEnded");
        if (
          attempt >= 2 ||
          !["GET", "HEAD"].includes(args[1]) ||
          args[4]?.aborted ||
          (!multiplexorEnded &&
            !/tls handshake eof|BrokenPipe|IncompleteMessage/.test(message))
        )
          throw error;
        const reconnect =
          multiplexorEnded ||
          new Headers(args[3]).get("sec-fetch-dest") === "document";
        if (reconnect && startedGeneration === generation) {
          reconnecting ??= (async () => {
            console.warn(
              "[browser-transport] Reopening the connection after a failed document or relay request:",
              error,
            );
            await transport.client.replace_stream_provider();
            generation++;
          })().finally(() => {
            reconnecting = null;
          });
          await reconnecting;
        } else if (!reconnect) {
          console.warn(
            "[browser-transport] Connection interrupted; retrying the safe request:",
            error,
          );
        }
        if (args[4]?.aborted) throw args[4].reason;
      }
    }
  };
  return transport;
}

function variesSafely(responseHeaders, request, originalHeaders) {
  return (responseHeaders.get("vary") || "").split(",").every((value) => {
    const name = value.trim().toLowerCase();
    return (
      !name ||
      (name !== "*" && request.headers.get(name) === originalHeaders.get(name))
    );
  });
}

function expiresAt(headers) {
  const control = headers.get("cache-control") || "";
  if (
    !/(?:^|,)\s*public\s*(?:,|$)/i.test(control) ||
    /(?:^|,)\s*(?:private|no-store|no-cache)\b/i.test(control)
  )
    return 0;
  const maxAge = control.match(/(?:^|,)\s*max-age\s*=\s*"?(\d+)"?(?:\s*,|$)/i);
  if (!maxAge) return 0;
  const now = Date.now();
  const date = Date.parse(headers.get("date") || "");
  const age = Math.max(
    Number(headers.get("age")) || 0,
    Number.isFinite(date) ? (now - date) / 1000 : 0,
  );
  return now + (Number(maxAge[1]) - age) * 1000;
}

export function cachePublicAssets(transport, storage = globalThis.caches) {
  if (!storage) {
    console.warn(
      "[browser-cache] CacheStorage is unavailable; public assets will be fetched normally.",
    );
    return transport;
  }

  const requestUpstream = transport.request.bind(transport);
  let cachePromise;
  let enabled = true;
  const cacheError = (error) => {
    if (enabled)
      console.warn(
        "[browser-cache] Public asset caching disabled after a storage error:",
        error,
      );
    enabled = false;
  };

  transport.request = async (remote, method, body, rawHeaders, signal) => {
    const headers = new Headers(rawHeaders);
    if (
      !enabled ||
      method !== "GET" ||
      body != null ||
      signal?.aborted ||
      !/^https?:$/.test(remote.protocol) ||
      !DESTINATIONS.has(headers.get("sec-fetch-dest")) ||
      ["cookie", "authorization", "range"].some((name) => headers.has(name)) ||
      /\b(?:no-cache|no-store|max-age\s*=\s*0)\b/i.test(
        headers.get("cache-control") || "",
      )
    ) {
      return requestUpstream(remote, method, body, rawHeaders, signal);
    }

    const key = new Request(remote.href, { headers, credentials: "omit" });
    let cache;
    try {
      cache = await (cachePromise ??= storage.open(CACHE_NAME));
      const cached = await cache.match(key);
      if (cached) {
        if (
          Number(cached.headers.get(EXPIRES_HEADER)) > Date.now() &&
          variesSafely(cached.headers, key, headers)
        ) {
          if (signal?.aborted) throw signal.reason;
          const cachedHeaders = new Headers(cached.headers);
          cachedHeaders.delete(EXPIRES_HEADER);
          return {
            body: cached.body,
            status: cached.status,
            statusText: cached.statusText,
            headers: [...cachedHeaders],
          };
        }
        await cache.delete(key);
      }
    } catch (error) {
      if (signal?.aborted) throw signal.reason;
      cacheError(error);
    }

    const response = await requestUpstream(
      remote,
      method,
      body,
      rawHeaders,
      signal,
    );
    if (
      !cache ||
      !enabled ||
      signal?.aborted ||
      response.status !== 200 ||
      !response.body
    )
      return response;
    const responseHeaders = new Headers(response.headers);
    const length = Number(responseHeaders.get("content-length"));
    const expires = expiresAt(responseHeaders);
    if (
      expires <= Date.now() ||
      responseHeaders.has("set-cookie") ||
      !Number.isSafeInteger(length) ||
      length < 1 ||
      length > MAX_BYTES ||
      !variesSafely(responseHeaders, key, headers)
    )
      return response;

    const output = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
    const copy = output.clone();
    responseHeaders.set(EXPIRES_HEADER, String(expires));
    let bytes = 0;
    const boundedBody = copy.body.pipeThrough(
      new TransformStream({
        transform(chunk, controller) {
          bytes += chunk.byteLength;
          if (bytes > MAX_BYTES) {
            controller.error(
              new CacheEntryTooLarge(
                "Public asset exceeded the cache entry size limit.",
              ),
            );
          } else {
            controller.enqueue(chunk);
          }
        },
      }),
      { signal },
    );
    void cache
      .put(
        key,
        new Response(boundedBody, {
          status: response.status,
          statusText: response.statusText,
          headers: responseHeaders,
        }),
      )
      .then(async () => {
        const keys = await cache.keys();
        await Promise.all(
          keys
            .slice(0, Math.max(0, keys.length - MAX_ENTRIES))
            .map((old) => cache.delete(old)),
        );
      })
      .catch((error) => {
        if (signal?.aborted) return;
        if (error instanceof CacheEntryTooLarge) {
          console.warn(
            "[browser-cache] Asset left uncached because its decoded body exceeds 2 MiB.",
          );
        } else {
          cacheError(error);
        }
      });
    return { ...response, body: output.body };
  };
  return transport;
}
