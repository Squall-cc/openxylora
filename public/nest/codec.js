// URL codec for the /hive/ engine. Each function must stay self-contained:
// the engine serialises them with toString() and injects them into proxied pages.
self.__nestCodec = {
  encode: (s) => {
    if (!s) return s;
    const k =
      "3e38d149d2e5c15fb28794e53016f8403146a7ed279e2e81dfccd647441d2034";
    const bytes = new TextEncoder().encode(s);
    let masked = "";
    for (let i = 0; i < bytes.length; i++) {
      masked += String.fromCharCode(bytes[i] ^ k.charCodeAt(i % k.length));
    }
    return btoa(masked)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  },
  decode: (s) => {
    if (!s) return s;
    const k =
      "3e38d149d2e5c15fb28794e53016f8403146a7ed279e2e81dfccd647441d2034";
    let b64 = s.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    let masked;
    try {
      masked = atob(b64);
    } catch {
      return s;
    }
    const bytes = new Uint8Array(masked.length);
    for (let i = 0; i < masked.length; i++) {
      bytes[i] = masked.charCodeAt(i) ^ k.charCodeAt(i % k.length);
    }
    return new TextDecoder().decode(bytes);
  },
};
