(() => {
  const root = document.documentElement;
  const DEFAULT_BG = "/images/themes/theme.webp";
  const CACHE_KEY = "xyThemeCache";
  const presets = {
    "theme.webp": [150, 46, 70, "dark", 95],
    "xylora.jpg": [150, 46, 70, "dark", 95],
    "bg.webp": [150, 46, 70, "dark", 95],
    "forest_v2.jpg": [88, 38, 64, "dark", 40],
    "sunrise.jpg": [30, 88, 64, "dark", 350],
    "fog.jpg": [205, 24, 40, "light", 160],
    "tulips.jpg": [46, 92, 58, "dark", 100],
    "water.jpg": [168, 42, 58, "dark", 120],
    "pikachu.webp": [50, 96, 60, "dark", 188],
    "bulbasaur.jpg": [172, 52, 58, "dark", 95],
    "flawlesstuneski.png": [352, 78, 52, "light", 210],
  };
  const fallback = presets["theme.webp"];
  const docs = new Set([document]);
  let current = { palette: fallback, wall: DEFAULT_BG, source: "" };
  let token = 0;

  function hslHex(h, s, l) {
    s /= 100;
    l /= 100;
    const k = (n) => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) =>
      Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1))))
        .toString(16)
        .padStart(2, "0");
    return `#${f(0)}${f(8)}${f(4)}`;
  }

  function paint(doc) {
    const [h, s, l, tone, h2] = current.palette;
    const el = doc.documentElement;
    el.style.setProperty("--ah", String(Math.round(h)));
    el.style.setProperty("--as", `${Math.round(s)}%`);
    el.style.setProperty("--al", `${Math.round(l)}%`);
    el.style.setProperty("--ah2", String(Math.round(h2)));
    el.style.setProperty("--wall", `url(${JSON.stringify(current.wall)})`);
    el.dataset.tone = tone;
    const color = tone === "light" ? hslHex(h, 18, 94) : hslHex(h, 22, 6);
    let meta = doc.querySelector('meta[name="theme-color"]');
    if (!meta && doc.head) {
      meta = doc.createElement("meta");
      meta.name = "theme-color";
      doc.head.append(meta);
    }
    if (meta) meta.content = color;
  }

  function commit(palette, wall, source) {
    current = { palette, wall, source };
    for (const doc of [...docs]) {
      try {
        paint(doc);
      } catch {
        docs.delete(doc);
      }
    }
    const [h, s, l, tone, h2] = palette;
    window.dispatchEvent(
      new CustomEvent("xy:theme", {
        detail: { h, s, l, tone, h2, wall, source },
      }),
    );
  }

  function rgbToHsl(r, g, b) {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b),
      min = Math.min(r, g, b),
      l = (max + min) / 2;
    if (max === min) return [0, 0, l];
    const d = max - min,
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    const h =
      max === r
        ? (g - b) / d + (g < b ? 6 : 0)
        : max === g
          ? (b - r) / d + 2
          : (r - g) / d + 4;
    return [h * 60, s, l];
  }

  function readCache() {
    try {
      return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}") || {};
    } catch {
      return {};
    }
  }

  function writeCache(href, palette) {
    try {
      const cache = readCache();
      cache[href] = palette;
      const keys = Object.keys(cache);
      while (keys.length > 12) delete cache[keys.shift()];
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch {}
  }

  function sample(img) {
    const canvas = document.createElement("canvas");
    canvas.width = 48;
    canvas.height = 27;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, 48, 27);
    const data = ctx.getImageData(0, 0, 48, 27).data;
    const bins = Array.from({ length: 24 }, () => ({ score: 0, sat: 0, n: 0 }));
    let lum = 0;
    for (let i = 0; i < data.length; i += 4) {
      const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      lum += l;
      const bin = bins[Math.floor(h / 15) % 24];
      bin.score += s * (1 - Math.abs(l - 0.5) * 2);
      bin.sat += s;
      bin.n += 1;
    }
    lum /= data.length / 4;
    const ranked = bins
      .map((bin, i) => ({ ...bin, h: i * 15 + 7 }))
      .sort((a, b) => b.score - a.score);
    const top = ranked[0];
    const second =
      ranked.find((bin) => Math.abs(bin.h - top.h) > 60) || ranked[1];
    if (!top.score)
      return [
        fallback[0],
        8,
        lum > 0.6 ? 40 : 70,
        lum > 0.6 ? "light" : "dark",
        fallback[4],
      ];
    const sat = Math.min(
      90,
      Math.max(30, (top.sat / Math.max(1, top.n)) * 120),
    );
    return [
      top.h,
      sat,
      lum > 0.6 ? 40 : 66,
      lum > 0.6 ? "light" : "dark",
      second.h,
    ];
  }

  function resolve(value) {
    const raw = typeof value === "string" ? value.trim() : "";
    if (!raw) return null;
    try {
      const url = new URL(raw, location.href);
      return ["http:", "https:", "data:", "blob:"].includes(url.protocol)
        ? url
        : null;
    } catch {
      return null;
    }
  }

  function apply(value) {
    const run = ++token;
    const url = resolve(value);
    if (!url) {
      commit(fallback, new URL(DEFAULT_BG, location.href).href, "");
      return;
    }
    const file = decodeURIComponent(url.pathname.split("/").pop() || "");
    const preset = url.origin === location.origin ? presets[file] : null;
    const cached = preset ? null : readCache()[url.href];
    commit(preset || cached || fallback, url.href, url.href);
    const img = new Image();
    if (
      !preset &&
      url.origin !== location.origin &&
      url.protocol !== "data:" &&
      url.protocol !== "blob:"
    )
      img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = () => {
      if (run !== token || preset) return;
      let palette;
      try {
        palette = sample(img);
      } catch {
        palette = fallback;
      }
      if (palette !== fallback) writeCache(url.href, palette);
      commit(palette, url.href, url.href);
    };
    img.onerror = () => {
      if (run !== token) return;
      if (img.crossOrigin) {
        const plain = new Image();
        plain.onload = () => {
          if (run === token && !cached) commit(fallback, url.href, url.href);
        };
        plain.onerror = () => {
          if (run === token)
            commit(fallback, new URL(DEFAULT_BG, location.href).href, "");
        };
        plain.src = url.href;
        return;
      }
      commit(fallback, new URL(DEFAULT_BG, location.href).href, "");
    };
    img.src = url.href;
  }

  function stored() {
    try {
      return localStorage.getItem("customBg");
    } catch {
      return null;
    }
  }

  function attach(doc) {
    if (!doc || docs.has(doc)) return;
    docs.add(doc);
    paint(doc);
  }

  function detach(doc) {
    if (doc !== document) docs.delete(doc);
  }

  window.addEventListener("storage", (event) => {
    if (event.key === "customBg" || event.key === null)
      apply(event.key === null ? stored() : event.newValue);
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) apply(stored());
  });
  window.xyTheme = {
    apply,
    attach,
    detach,
    presets,
    get palette() {
      return current.palette;
    },
    get tone() {
      return current.palette[3];
    },
    get wall() {
      return current.wall;
    },
    refresh: () => apply(stored()),
  };
  apply(stored());
})();
