(function () {
  const skip =
    localStorage.getItem(
      "\u0073\u006b\u0069\u0070\u006c\u006f\u0061\u0064\u0069\u006e\u0067",
    ) === "\u0074\u0072\u0075\u0065";
  const targets = [
    "/\u0068\u006f\u006d\u0065.\u0068\u0074\u006d\u006c",
    "/\u0073\u0065\u0074\u0074\u0069\u006e\u0067\u0073.\u0068\u0074\u006d\u006c",
    "/\u0061\u0070\u0070\u0073.\u0068\u0074\u006d\u006c",
    "/\u0063\u0072\u0065\u0064\u0069\u0074\u0073.\u0068\u0074\u006d\u006c",
  ];
  const path = window.location.pathname;
  const matchesTarget = targets.some((t) => path.endsWith(t));
  if (skip || !matchesTarget) return;
  const template = document.getElementById(
    "\u0070\u0061\u0067\u0065-\u006c\u006f\u0061\u0064\u0065\u0072-\u0074\u0065\u006d\u0070\u006c\u0061\u0074\u0065",
  );
  function injectLoading() {
    if (
      localStorage.getItem(
        "\u0073\u006b\u0069\u0070\u006c\u006f\u0061\u0064\u0069\u006e\u0067",
      ) === "\u0074\u0072\u0075\u0065"
    )
      return;
    if (window.__loadingInjected) return;
    window.__loadingInjected = true;
    const iframe = template
      ? template.content
          .querySelector("\u0069\u0066\u0072\u0061\u006d\u0065")
          .cloneNode(true)
      : document.createElement("\u0069\u0066\u0072\u0061\u006d\u0065");
    iframe.src =
      "\u006c\u006f\u0061\u0064\u0069\u006e\u0067.\u0068\u0074\u006d\u006c";
    iframe.style.position = "\u0066\u0069\u0078\u0065\u0064";
    iframe.style.top = "0";
    iframe.style.left = "0";
    iframe.style.width = "100\u0076\u0077";
    iframe.style.height = "100\u0076\u0068";
    iframe.style.border = "\u006e\u006f\u006e\u0065";
    iframe.style.zIndex = "999999999";
    iframe.style.background = "#000";
    iframe.style.opacity = "1";
    document.documentElement.appendChild(iframe);
    let loaded = 0;
    let total = 0;
    function sendProgress() {
      const percent = total === 0 ? 0 : (loaded / total) * 100;
      iframe.contentWindow?.postMessage(
        {
          type: "\u0070\u0072\u006f\u0067\u0072\u0065\u0073\u0073",
          value: percent,
        },
        "*",
      );
    }
    function setupTracking() {
      const resources = performance.getEntriesByType(
        "\u0072\u0065\u0073\u006f\u0075\u0072\u0063\u0065",
      );
      loaded = resources.length;
      const scripts = document.querySelectorAll(
        "\u0073\u0063\u0072\u0069\u0070\u0074[\u0073\u0072\u0063]",
      );
      const styles = document.querySelectorAll(
        "\u006c\u0069\u006e\u006b[\u0072\u0065\u006c='\u0073\u0074\u0079\u006c\u0065\u0073\u0068\u0065\u0065\u0074'], \u006c\u0069\u006e\u006b[\u0072\u0065\u006c='\u0070\u0072\u0065\u006c\u006f\u0061\u0064']",
      );
      const bgImages = Array.from(
        document.querySelectorAll(
          ".\u0073\u0074\u0075\u0064\u0079-\u0063\u0061\u0072\u0064",
        ),
      )
        .map((card) => {
          const bg = card.style.backgroundImage;
          if (!bg || !bg.startsWith("\u0075\u0072\u006c(")) return null;
          const url = bg.slice(5, -2);
          return new Promise((res) => {
            const img = new Image();
            img.onload = img.onerror = res;
            img.src = url;
          });
        })
        .filter(Boolean);
      const imgs = document.querySelectorAll(
        "\u0069\u006d\u0067[\u0073\u0072\u0063]",
      );
      total = scripts.length + styles.length + imgs.length + bgImages.length;
      sendProgress();
      const observer = new PerformanceObserver((list) => {
        list.getEntries().forEach(() => {
          loaded++;
          if (loaded > total) total = loaded;
          sendProgress();
        });
      });
      try {
        observer.observe({
          entryTypes: ["\u0072\u0065\u0073\u006f\u0075\u0072\u0063\u0065"],
        });
      } catch (e) {}
      const allBgLoaded = Promise.all(bgImages).then(() => {
        loaded += bgImages.length;
        sendProgress();
      });
      if (
        document.readyState ===
        "\u0063\u006f\u006d\u0070\u006c\u0065\u0074\u0065"
      ) {
        loaded = total;
        sendProgress();
      } else {
        window.addEventListener("\u006c\u006f\u0061\u0064", () => {
          loaded = total;
          sendProgress();
        });
      }
    }
    iframe.onload = () => {
      setupTracking();
    };
    window.addEventListener(
      "\u006d\u0065\u0073\u0073\u0061\u0067\u0065",
      (e) => {
        if (
          e.data ===
          "\u0078\u0079\u006c\u006f\u0072\u0061-\u006c\u006f\u0061\u0064\u0069\u006e\u0067-\u0064\u006f\u006e\u0065"
        ) {
          iframe.style.transition =
            "\u006f\u0070\u0061\u0063\u0069\u0074\u0079 0.25\u0073 \u0065\u0061\u0073\u0065";
          iframe.style.opacity = "0";
          setTimeout(() => {
            iframe.remove();
          }, 250);
        }
      },
    );
  }
  if (
    !template ||
    performance.getEntriesByName?.(
      "\u0066\u0069\u0072\u0073\u0074-\u0070\u0061\u0069\u006e\u0074",
    )?.length
  )
    injectLoading();
  else if (
    window.PerformanceObserver?.supportedEntryTypes?.includes(
      "\u0070\u0061\u0069\u006e\u0074",
    )
  ) {
    const paint = new PerformanceObserver((list) => {
      if (
        !list
          .getEntries()
          .some(
            (entry) =>
              entry.name ===
              "\u0066\u0069\u0072\u0073\u0074-\u0070\u0061\u0069\u006e\u0074",
          )
      )
        return;
      paint.disconnect();
      injectLoading();
    });
    paint.observe({ type: "\u0070\u0061\u0069\u006e\u0074", buffered: true });
  } else requestAnimationFrame(() => requestAnimationFrame(injectLoading));
})();

(function () {
  var oldBg = localStorage.getItem(
    "\u0063\u0075\u0073\u0074\u006f\u006d\u0042\u0067",
  );
  var themeMap = {
    "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0078\u0079\u006c\u006f\u0072\u0061.\u0077\u0065\u0062\u0070":
      "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0074\u0068\u0065\u006d\u0065.\u0077\u0065\u0062\u0070",
    "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0074\u006f\u0074\u006f\u0072\u006f-\u0062\u0061\u0063\u006b\u0067\u0072\u006f\u0075\u006e\u0064.\u0070\u006e\u0067":
      "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0074\u0068\u0065\u006d\u0065.\u0077\u0065\u0062\u0070",
    "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0078\u0079\u006c\u006f\u0072\u0061.\u006a\u0070\u0067":
      "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0074\u0068\u0065\u006d\u0065.\u0077\u0065\u0062\u0070",
    "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0066\u006f\u0072\u0065\u0073\u0074_\u00762.\u0070\u006e\u0067":
      "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0066\u006f\u0072\u0065\u0073\u0074_\u00762.\u006a\u0070\u0067",
    "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0073\u0075\u006e\u0072\u0069\u0073\u0065.\u0070\u006e\u0067":
      "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0073\u0075\u006e\u0072\u0069\u0073\u0065.\u006a\u0070\u0067",
    "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0066\u006f\u0067.\u0070\u006e\u0067":
      "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0066\u006f\u0067.\u006a\u0070\u0067",
    "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0074\u0075\u006c\u0069\u0070\u0073.\u0070\u006e\u0067":
      "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0074\u0075\u006c\u0069\u0070\u0073.\u006a\u0070\u0067",
    "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0077\u0061\u0074\u0065\u0072.\u0070\u006e\u0067":
      "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0077\u0061\u0074\u0065\u0072.\u006a\u0070\u0067",
    "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0070\u0069\u006b\u0061\u0063\u0068\u0075.\u0070\u006e\u0067":
      "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0070\u0069\u006b\u0061\u0063\u0068\u0075.\u006a\u0070\u0067",
    "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0062\u0075\u006c\u0062\u0061\u0073\u0061\u0075\u0072.\u0070\u006e\u0067":
      "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0062\u0075\u006c\u0062\u0061\u0073\u0061\u0075\u0072.\u006a\u0070\u0067",
  };
  if (!oldBg) {
    localStorage.setItem(
      "\u0063\u0075\u0073\u0074\u006f\u006d\u0042\u0067",
      "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0074\u0068\u0065\u006d\u0065.\u0077\u0065\u0062\u0070",
    );
  } else if (themeMap[oldBg]) {
    localStorage.setItem(
      "\u0063\u0075\u0073\u0074\u006f\u006d\u0042\u0067",
      themeMap[oldBg],
    );
  }
  if (
    !localStorage.getItem(
      "\u0062\u0067\u0054\u0068\u0065\u006d\u0065\u0056\u0065\u0072\u0073\u0069\u006f\u006e",
    )
  ) {
    if (
      localStorage.getItem(
        "\u0063\u0075\u0073\u0074\u006f\u006d\u0042\u0067",
      ) ===
      "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0070\u0069\u006b\u0061\u0063\u0068\u0075.\u0077\u0065\u0062\u0070"
    ) {
      localStorage.setItem(
        "\u0063\u0075\u0073\u0074\u006f\u006d\u0042\u0067",
        "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0074\u0068\u0065\u006d\u0065\u0073/\u0074\u0068\u0065\u006d\u0065.\u0077\u0065\u0062\u0070",
      );
    }
    localStorage.setItem(
      "\u0062\u0067\u0054\u0068\u0065\u006d\u0065\u0056\u0065\u0072\u0073\u0069\u006f\u006e",
      "2",
    );
  }
})();

(function () {
  if (document.documentElement.dataset.shell) return;
  var bg = localStorage.getItem(
    "\u0063\u0075\u0073\u0074\u006f\u006d\u0042\u0067",
  );
  if (!bg) return;
  var bgUrl =
    bg.charAt(0) === "/" &&
    bg.indexOf("\u0068\u0074\u0074\u0070") !== 0 &&
    bg.indexOf("\u0064\u0061\u0074\u0061:") !== 0
      ? location.origin + bg
      : bg;
  var s = document.createElement("\u0073\u0074\u0079\u006c\u0065");
  s.id = "__\u0062\u0067\u0053\u0068\u0065\u0065\u0074";
  s.textContent =
    '\u0062\u006f\u0064\u0079{\u0062\u0061\u0063\u006b\u0067\u0072\u006f\u0075\u006e\u0064-\u0069\u006d\u0061\u0067\u0065:\u0075\u0072\u006c("' +
    bgUrl +
    '")!\u0069\u006d\u0070\u006f\u0072\u0074\u0061\u006e\u0074;\u0062\u0061\u0063\u006b\u0067\u0072\u006f\u0075\u006e\u0064-\u0073\u0069\u007a\u0065:\u0063\u006f\u0076\u0065\u0072!\u0069\u006d\u0070\u006f\u0072\u0074\u0061\u006e\u0074;\u0062\u0061\u0063\u006b\u0067\u0072\u006f\u0075\u006e\u0064-\u0070\u006f\u0073\u0069\u0074\u0069\u006f\u006e:\u0063\u0065\u006e\u0074\u0065\u0072!\u0069\u006d\u0070\u006f\u0072\u0074\u0061\u006e\u0074;\u0062\u0061\u0063\u006b\u0067\u0072\u006f\u0075\u006e\u0064-\u0061\u0074\u0074\u0061\u0063\u0068\u006d\u0065\u006e\u0074:\u0066\u0069\u0078\u0065\u0064!\u0069\u006d\u0070\u006f\u0072\u0074\u0061\u006e\u0074}';
  document.head.appendChild(s);
})();

(function () {
  let icon = document.querySelector(
    "\u006c\u0069\u006e\u006b[\u0072\u0065\u006c='\u0069\u0063\u006f\u006e']",
  );
  if (!icon) {
    icon = document.createElement("\u006c\u0069\u006e\u006b");
    icon.rel = "\u0069\u0063\u006f\u006e";
    icon.href =
      "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0067\u0063.\u0069\u0063\u006f";
    document.head.appendChild(icon);
  }
})();

function findCloakPreset(value, presets) {
  if (typeof value !== "\u0073\u0074\u0072\u0069\u006e\u0067") return;
  if (Object.hasOwn(presets, value)) return presets[value];
  const aliases = {
    __proto__: null,
    weewbusbqiiheec: "\u00631",
    weewbu: "\u00632",
    rydw: "\u00633",
    wcqyb: "\u00634",
    tuicei: "\u00635",
    myayfutyq: "\u00636",
    sxhecujqr: "\u00637",
    weewbuthylu: "\u00638",
    sbuluh: "\u00639",
  };
  const encoded = value.replace(/[a-z]/gi, (character) => {
    const base = character <= "\u005a" ? 65 : 97;
    return String.fromCharCode(
      base + ((character.charCodeAt(0) - base + 16) % 26),
    );
  });
  const key = aliases[value] || aliases[encoded];
  if (key && Object.hasOwn(presets, key)) return presets[key];
}

document.addEventListener(
  "\u0044\u004f\u004d\u0043\u006f\u006e\u0074\u0065\u006e\u0074\u004c\u006f\u0061\u0064\u0065\u0064",
  () => {
    (function () {
      const PRESETS = {
        c2: {
          icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0067\u006f\u006f\u0067\u006c\u0065.\u0069\u0063\u006f",
          title: "\u0047\u006f\u006f\u0067\u006c\u0065",
        },
        c3: {
          icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0062\u0069\u006e\u0067.\u0069\u0063\u006f",
          title: "\u0042\u0069\u006e\u0067",
        },
        c4: {
          icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0067\u006d\u0061\u0069\u006c.\u0069\u0063\u006f",
          title: "\u0047\u006d\u0061\u0069\u006c",
        },
        c5: {
          icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0064\u0065\u0073\u006d\u006f\u0073.\u0069\u0063\u006f",
          title:
            "\u0044\u0065\u0073\u006d\u006f\u0073 | \u0047\u0072\u0061\u0070\u0068\u0069\u006e\u0067 \u0043\u0061\u006c\u0063\u0075\u006c\u0061\u0074\u006f\u0072",
        },
        c1: {
          icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0067\u0063.\u0069\u0063\u006f",
          title:
            "\u0048\u006f\u006d\u0065 - \u0043\u006c\u0061\u0073\u0073\u0072\u006f\u006f\u006d",
        },
        c6: {
          icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0077\u0069\u006b\u0069\u0070\u0065\u0064\u0069\u0061.\u0069\u0063\u006f",
          title: "\u0057\u0069\u006b\u0069\u0070\u0065\u0064\u0069\u0061",
        },
        c7: {
          icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0063\u0068\u0072\u006f\u006d\u0065\u006e\u0065\u0077\u0074\u0061\u0062.\u0069\u0063\u006f",
          title: "\u004e\u0065\u0077 \u0054\u0061\u0062",
        },
        c8: {
          icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0067\u006f\u006f\u0067\u006c\u0065\u0064\u0072\u0069\u0076\u0065.\u0069\u0063\u006f",
          title:
            "\u004d\u0079 \u0044\u0072\u0069\u0076\u0065 - \u0047\u006f\u006f\u0067\u006c\u0065 \u0044\u0072\u0069\u0076\u0065",
        },
        c9: {
          icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0063\u006c\u0065\u0076\u0065\u0072.\u0069\u0063\u006f",
          title:
            "\u0043\u006c\u0065\u0076\u0065\u0072 | \u0050\u006f\u0072\u0074\u0061\u006c",
        },
      };
      const K = "\u0074\u0063";
      const key = localStorage.getItem(
        "\u0074\u0061\u0062\u0043\u006c\u006f\u0061\u006b\u0050\u0072\u0065\u0073\u0065\u0074",
      );
      const p = findCloakPreset(key, PRESETS) || PRESETS.c1;
      const applyToPage =
        document.documentElement.dataset.page !==
        "\u0073\u0065\u0074\u0074\u0069\u006e\u0067\u0073";
      if (applyToPage && p.title) document.title = p.title;
      const applyCloak = (doc) => {
        doc
          .querySelectorAll(
            "\u006c\u0069\u006e\u006b[\u0072\u0065\u006c~='\u0069\u0063\u006f\u006e'],\u006c\u0069\u006e\u006b[\u0072\u0065\u006c='\u0073\u0068\u006f\u0072\u0074\u0063\u0075\u0074 \u0069\u0063\u006f\u006e']",
          )
          .forEach((n) => {
            if (n.getAttribute("\u0064\u0061\u0074\u0061-" + K) !== "1")
              n.remove();
          });
        const l1 = doc.createElement("\u006c\u0069\u006e\u006b");
        l1.rel = "\u0069\u0063\u006f\u006e";
        l1.href = p.icon;
        l1.type =
          "\u0069\u006d\u0061\u0067\u0065/\u0078-\u0069\u0063\u006f\u006e";
        l1.setAttribute("\u0064\u0061\u0074\u0061-" + K, "1");
        const l2 = doc.createElement("\u006c\u0069\u006e\u006b");
        l2.rel =
          "\u0073\u0068\u006f\u0072\u0074\u0063\u0075\u0074 \u0069\u0063\u006f\u006e";
        l2.href = p.icon;
        l2.type =
          "\u0069\u006d\u0061\u0067\u0065/\u0078-\u0069\u0063\u006f\u006e";
        l2.setAttribute("\u0064\u0061\u0074\u0061-" + K, "1");
        doc.head.appendChild(l1);
        doc.head.appendChild(l2);
        if (p.title) doc.title = p.title;
      };

      const observeHeadChanges = (doc) => {
        const head = doc.head || doc.querySelector("\u0068\u0065\u0061\u0064");
        if (!head) return;
        const observer = new MutationObserver(() => {
          if (
            !head.querySelector(
              "\u006c\u0069\u006e\u006b[\u0064\u0061\u0074\u0061-" +
                K +
                "='1']",
            )
          )
            applyCloak(doc);
        });
        observer.observe(head, { childList: true });
        return observer;
      };
      if (applyToPage) applyCloak(document);
      const obs = applyToPage ? observeHeadChanges(document) : null;
      const overrideOpen = window.open;
      window.open = function (...args) {
        const win = overrideOpen.apply(this, args);
        try {
          if (win && win.document) {
            win.document.title = p.title;
            const link = win.document.createElement("\u006c\u0069\u006e\u006b");
            link.rel = "\u0069\u0063\u006f\u006e";
            link.href = p.icon;
            win.document.head.appendChild(link);
          }
        } catch {}
        return win;
      };
      window.addEventListener(
        "\u0062\u0065\u0066\u006f\u0072\u0065\u0075\u006e\u006c\u006f\u0061\u0064",
        () => {
          try {
            if (obs) obs.disconnect();
          } catch {}
        },
      );
    })();
  },
);

(function () {
  const k = localStorage.getItem(
      "\u0070\u0061\u006e\u0069\u0063\u004b\u0065\u0079",
    ),
    u =
      localStorage.getItem(
        "\u0070\u0061\u006e\u0069\u0063\u0055\u0072\u006c",
      ) ||
      "\u0068\u0074\u0074\u0070\u0073://\u0077\u0077\u0077.\u0067\u006f\u006f\u0067\u006c\u0065.\u0063\u006f\u006d/";
  if (!k) return;
  const keys = new Set(k.split("+")),
    pressed = new Set();
  function down(e) {
    pressed.add(e.key);
    for (let key of keys) if (!pressed.has(key)) return;
    ((document.body.innerHTML = ""), (window.top.location.href = u));
  }
  function up(e) {
    pressed.delete(e.key);
  }
  document.addEventListener("\u006b\u0065\u0079\u0064\u006f\u0077\u006e", down);
  document.addEventListener("\u006b\u0065\u0079\u0075\u0070", up);
})();

let warn =
  localStorage.getItem(
    "\u0077\u0061\u0072\u006e\u0069\u006e\u0067\u006f\u006e\u0063\u006c\u006f\u0073\u0065",
  ) === "\u0074\u0072\u0075\u0065";
let allowRedirect = false;
document.addEventListener(
  "\u0063\u006c\u0069\u0063\u006b",
  function (e) {
    if (
      e.target.tagName === "\u0042\u0055\u0054\u0054\u004f\u004e" ||
      e.target.closest("\u0062\u0075\u0074\u0074\u006f\u006e") ||
      e.target.tagName === "\u0041"
    ) {
      allowRedirect = true;
      setTimeout(() => {
        allowRedirect = false;
      }, 250);
    }
  },
  true,
);
window.addEventListener(
  "\u0062\u0065\u0066\u006f\u0072\u0065\u0075\u006e\u006c\u006f\u0061\u0064",
  (e) => {
    if (!allowRedirect && warn && window.top === window.self) {
      e.preventDefault();
      e.returnValue = "";
    }
  },
);

function openAbout() {
  const newWin = window.open(
    "\u0061\u0062\u006f\u0075\u0074:\u0062\u006c\u0061\u006e\u006b",
    "_\u0062\u006c\u0061\u006e\u006b",
  );
  if (!newWin) return;

  newWin.document.write(
    `\n        <\u0068\u0074\u006d\u006c>\n        <\u0068\u0065\u0061\u0064></\u0068\u0065\u0061\u0064>\n        <\u0062\u006f\u0064\u0079 \u0073\u0074\u0079\u006c\u0065="\u006d\u0061\u0072\u0067\u0069\u006e:0;\u006f\u0076\u0065\u0072\u0066\u006c\u006f\u0077:\u0068\u0069\u0064\u0064\u0065\u006e">\n            <\u0069\u0066\u0072\u0061\u006d\u0065 \u0069\u0064="\u0078\u0079\u006c\u006f\u0072\u0061\u0066\u0072\u0061\u006d\u0065" \u0073\u0072\u0063="\u0069\u006e\u0064\u0065\u0078.\u0068\u0074\u006d\u006c" \u0073\u0074\u0079\u006c\u0065="\u0077\u0069\u0064\u0074\u0068:100\u0076\u0077;\u0068\u0065\u0069\u0067\u0068\u0074:100\u0076\u0068;\u0062\u006f\u0072\u0064\u0065\u0072:\u006e\u006f\u006e\u0065"></\u0069\u0066\u0072\u0061\u006d\u0065>\n        </\u0062\u006f\u0064\u0079>\n        <\u0073\u0063\u0072\u0069\u0070\u0074>\n            \u0063\u006f\u006e\u0073\u0074 \u0069\u006e\u0042\u006c\u0061\u006e\u006b = \u0074\u0072\u0075\u0065;\n            \u006c\u0065\u0074 \u0077\u0061\u0072\u006e = ${localStorage.getItem("\u0077\u0061\u0072\u006e\u0069\u006e\u0067\u006f\u006e\u0063\u006c\u006f\u0073\u0065") === "\u0074\u0072\u0075\u0065"};\n            \u006c\u0065\u0074 \u0061\u006c\u006c\u006f\u0077\u0052\u0065\u0064\u0069\u0072\u0065\u0063\u0074 = \u0066\u0061\u006c\u0073\u0065;\n            \u0064\u006f\u0063\u0075\u006d\u0065\u006e\u0074.\u0061\u0064\u0064\u0045\u0076\u0065\u006e\u0074\u004c\u0069\u0073\u0074\u0065\u006e\u0065\u0072("\u0063\u006c\u0069\u0063\u006b", \u0066\u0075\u006e\u0063\u0074\u0069\u006f\u006e(\u0065) {\n                \u0069\u0066 (\u0065.\u0074\u0061\u0072\u0067\u0065\u0074.\u0074\u0061\u0067\u004e\u0061\u006d\u0065 === "\u0042\u0055\u0054\u0054\u004f\u004e" || \u0065.\u0074\u0061\u0072\u0067\u0065\u0074.\u0063\u006c\u006f\u0073\u0065\u0073\u0074("\u0062\u0075\u0074\u0074\u006f\u006e") || \u0065.\u0074\u0061\u0072\u0067\u0065\u0074.\u0074\u0061\u0067\u004e\u0061\u006d\u0065 === "\u0041") {\n                    \u0061\u006c\u006c\u006f\u0077\u0052\u0065\u0064\u0069\u0072\u0065\u0063\u0074 = \u0074\u0072\u0075\u0065;\n                    \u0073\u0065\u0074\u0054\u0069\u006d\u0065\u006f\u0075\u0074(() => { \u0061\u006c\u006c\u006f\u0077\u0052\u0065\u0064\u0069\u0072\u0065\u0063\u0074 = \u0066\u0061\u006c\u0073\u0065; }, 250);\n                }\n            }, \u0074\u0072\u0075\u0065);\n            \u0077\u0069\u006e\u0064\u006f\u0077.\u0061\u0064\u0064\u0045\u0076\u0065\u006e\u0074\u004c\u0069\u0073\u0074\u0065\u006e\u0065\u0072("\u0062\u0065\u0066\u006f\u0072\u0065\u0075\u006e\u006c\u006f\u0061\u0064", (\u0065) => {\n                \u0069\u0066 (!\u0061\u006c\u006c\u006f\u0077\u0052\u0065\u0064\u0069\u0072\u0065\u0063\u0074 && \u0077\u0061\u0072\u006e && \u0077\u0069\u006e\u0064\u006f\u0077.\u0074\u006f\u0070 === \u0077\u0069\u006e\u0064\u006f\u0077.\u0073\u0065\u006c\u0066) {\n                    \u0065.\u0070\u0072\u0065\u0076\u0065\u006e\u0074\u0044\u0065\u0066\u0061\u0075\u006c\u0074();\n                    \u0065.\u0072\u0065\u0074\u0075\u0072\u006e\u0056\u0061\u006c\u0075\u0065 = "";\n                }\n            });\n        </\u0073\u0063\u0072\u0069\u0070\u0074>\n        </\u0068\u0074\u006d\u006c>\n    `,
  );
  newWin.document.close();
  const key = localStorage.getItem(
    "\u0074\u0061\u0062\u0043\u006c\u006f\u0061\u006b\u0050\u0072\u0065\u0073\u0065\u0074",
  );
  const PRESETS = {
    c2: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0067\u006f\u006f\u0067\u006c\u0065.\u0069\u0063\u006f",
      title: "\u0047\u006f\u006f\u0067\u006c\u0065",
    },
    c3: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0062\u0069\u006e\u0067.\u0069\u0063\u006f",
      title: "\u0042\u0069\u006e\u0067",
    },
    c4: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0067\u006d\u0061\u0069\u006c.\u0069\u0063\u006f",
      title: "\u0047\u006d\u0061\u0069\u006c",
    },
    c5: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0064\u0065\u0073\u006d\u006f\u0073.\u0069\u0063\u006f",
      title:
        "\u0044\u0065\u0073\u006d\u006f\u0073 | \u0047\u0072\u0061\u0070\u0068\u0069\u006e\u0067 \u0043\u0061\u006c\u0063\u0075\u006c\u0061\u0074\u006f\u0072",
    },
    c1: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0067\u0063.\u0069\u0063\u006f",
      title: "\u0048\u006f\u006d\u0065",
    },
    c6: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0077\u0069\u006b\u0069\u0070\u0065\u0064\u0069\u0061.\u0069\u0063\u006f",
      title: "\u0057\u0069\u006b\u0069\u0070\u0065\u0064\u0069\u0061",
    },
    c7: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0063\u0068\u0072\u006f\u006d\u0065\u006e\u0065\u0077\u0074\u0061\u0062.\u0069\u0063\u006f",
      title: "\u004e\u0065\u0077 \u0054\u0061\u0062",
    },
    c8: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0067\u006f\u006f\u0067\u006c\u0065\u0064\u0072\u0069\u0076\u0065.\u0069\u0063\u006f",
      title: "\u004d\u0079 \u0044\u0072\u0069\u0076\u0065",
    },
    c9: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0063\u006c\u0065\u0076\u0065\u0072.\u0069\u0063\u006f",
      title:
        "\u0043\u006c\u0065\u0076\u0065\u0072 | \u0050\u006f\u0072\u0074\u0061\u006c",
    },
  };
  const p = findCloakPreset(key, PRESETS) || PRESETS.c1;
  if (p.title) newWin.document.title = p.title;
  const link = newWin.document.createElement("\u006c\u0069\u006e\u006b");
  link.rel =
    "\u0073\u0068\u006f\u0072\u0074\u0063\u0075\u0074 \u0069\u0063\u006f\u006e";
  link.href = p.icon;
  link.type = "\u0069\u006d\u0061\u0067\u0065/\u0078-\u0069\u0063\u006f\u006e";
  newWin.document.head.appendChild(link);

  window.top.location.replace(
    "\u0068\u0074\u0074\u0070\u0073://\u0067\u006f\u006f\u0067\u006c\u0065.\u0063\u006f\u006d",
  );
}
function openBlob() {
  const src =
    window.location.origin +
    "/\u0069\u006e\u0064\u0065\u0078.\u0068\u0074\u006d\u006c";

  const html = `\n        <\u0068\u0074\u006d\u006c>\n        <\u0068\u0065\u0061\u0064></\u0068\u0065\u0061\u0064>\n        <\u0062\u006f\u0064\u0079 \u0073\u0074\u0079\u006c\u0065="\u006d\u0061\u0072\u0067\u0069\u006e:0;\u006f\u0076\u0065\u0072\u0066\u006c\u006f\u0077:\u0068\u0069\u0064\u0064\u0065\u006e">\n            <\u0069\u0066\u0072\u0061\u006d\u0065 \u0069\u0064="\u0078\u0079\u006c\u006f\u0072\u0061\u0066\u0072\u0061\u006d\u0065" \u0073\u0072\u0063="${src}" \u0073\u0074\u0079\u006c\u0065="\u0077\u0069\u0064\u0074\u0068:100\u0076\u0077;\u0068\u0065\u0069\u0067\u0068\u0074:100\u0076\u0068;\u0062\u006f\u0072\u0064\u0065\u0072:\u006e\u006f\u006e\u0065"></\u0069\u0066\u0072\u0061\u006d\u0065>\n        </\u0062\u006f\u0064\u0079>\n        <\u0073\u0063\u0072\u0069\u0070\u0074>\n            \u0063\u006f\u006e\u0073\u0074 \u0069\u006e\u0042\u006c\u0061\u006e\u006b = \u0074\u0072\u0075\u0065;\n            \u006c\u0065\u0074 \u0077\u0061\u0072\u006e = ${localStorage.getItem("\u0077\u0061\u0072\u006e\u0069\u006e\u0067\u006f\u006e\u0063\u006c\u006f\u0073\u0065") === "\u0074\u0072\u0075\u0065"};\n            \u006c\u0065\u0074 \u0061\u006c\u006c\u006f\u0077\u0052\u0065\u0064\u0069\u0072\u0065\u0063\u0074 = \u0066\u0061\u006c\u0073\u0065;\n            \u0064\u006f\u0063\u0075\u006d\u0065\u006e\u0074.\u0061\u0064\u0064\u0045\u0076\u0065\u006e\u0074\u004c\u0069\u0073\u0074\u0065\u006e\u0065\u0072("\u0063\u006c\u0069\u0063\u006b", \u0066\u0075\u006e\u0063\u0074\u0069\u006f\u006e(\u0065) {\n                \u0069\u0066 (\u0065.\u0074\u0061\u0072\u0067\u0065\u0074.\u0074\u0061\u0067\u004e\u0061\u006d\u0065 === "\u0042\u0055\u0054\u0054\u004f\u004e" || \u0065.\u0074\u0061\u0072\u0067\u0065\u0074.\u0063\u006c\u006f\u0073\u0065\u0073\u0074("\u0062\u0075\u0074\u0074\u006f\u006e") || \u0065.\u0074\u0061\u0072\u0067\u0065\u0074.\u0074\u0061\u0067\u004e\u0061\u006d\u0065 === "\u0041") {\n                    \u0061\u006c\u006c\u006f\u0077\u0052\u0065\u0064\u0069\u0072\u0065\u0063\u0074 = \u0074\u0072\u0075\u0065;\n                    \u0073\u0065\u0074\u0054\u0069\u006d\u0065\u006f\u0075\u0074(() => { \u0061\u006c\u006c\u006f\u0077\u0052\u0065\u0064\u0069\u0072\u0065\u0063\u0074 = \u0066\u0061\u006c\u0073\u0065; }, 250);\n                }\n            }, \u0074\u0072\u0075\u0065);\n            \u0077\u0069\u006e\u0064\u006f\u0077.\u0061\u0064\u0064\u0045\u0076\u0065\u006e\u0074\u004c\u0069\u0073\u0074\u0065\u006e\u0065\u0072("\u0062\u0065\u0066\u006f\u0072\u0065\u0075\u006e\u006c\u006f\u0061\u0064", (\u0065) => {\n                \u0069\u0066 (!\u0061\u006c\u006c\u006f\u0077\u0052\u0065\u0064\u0069\u0072\u0065\u0063\u0074 && \u0077\u0061\u0072\u006e && \u0077\u0069\u006e\u0064\u006f\u0077.\u0074\u006f\u0070 === \u0077\u0069\u006e\u0064\u006f\u0077.\u0073\u0065\u006c\u0066) {\n                    \u0065.\u0070\u0072\u0065\u0076\u0065\u006e\u0074\u0044\u0065\u0066\u0061\u0075\u006c\u0074();\n                    \u0065.\u0072\u0065\u0074\u0075\u0072\u006e\u0056\u0061\u006c\u0075\u0065 = "";\n                }\n            });\n        </\u0073\u0063\u0072\u0069\u0070\u0074>\n        </\u0068\u0074\u006d\u006c>\n    `;

  const blob = new Blob([html], {
    type: "\u0074\u0065\u0078\u0074/\u0068\u0074\u006d\u006c",
  });
  const url = URL.createObjectURL(blob);
  const newWin = window.open(url, "_\u0062\u006c\u0061\u006e\u006b");
  if (!newWin) return;
  const key = localStorage.getItem(
    "\u0074\u0061\u0062\u0043\u006c\u006f\u0061\u006b\u0050\u0072\u0065\u0073\u0065\u0074",
  );
  const PRESETS = {
    c2: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0067\u006f\u006f\u0067\u006c\u0065.\u0069\u0063\u006f",
      title: "\u0047\u006f\u006f\u0067\u006c\u0065",
    },
    c3: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0062\u0069\u006e\u0067.\u0069\u0063\u006f",
      title: "\u0042\u0069\u006e\u0067",
    },
    c4: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0067\u006d\u0061\u0069\u006c.\u0069\u0063\u006f",
      title: "\u0047\u006d\u0061\u0069\u006c",
    },
    c5: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0064\u0065\u0073\u006d\u006f\u0073.\u0069\u0063\u006f",
      title:
        "\u0044\u0065\u0073\u006d\u006f\u0073 | \u0047\u0072\u0061\u0070\u0068\u0069\u006e\u0067 \u0043\u0061\u006c\u0063\u0075\u006c\u0061\u0074\u006f\u0072",
    },
    c1: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0067\u0063.\u0069\u0063\u006f",
      title: "\u0048\u006f\u006d\u0065",
    },
    c6: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0077\u0069\u006b\u0069\u0070\u0065\u0064\u0069\u0061.\u0069\u0063\u006f",
      title: "\u0057\u0069\u006b\u0069\u0070\u0065\u0064\u0069\u0061",
    },
    c7: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0063\u0068\u0072\u006f\u006d\u0065\u006e\u0065\u0077\u0074\u0061\u0062.\u0069\u0063\u006f",
      title: "\u004e\u0065\u0077 \u0054\u0061\u0062",
    },
    c8: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0067\u006f\u006f\u0067\u006c\u0065\u0064\u0072\u0069\u0076\u0065.\u0069\u0063\u006f",
      title: "\u004d\u0079 \u0044\u0072\u0069\u0076\u0065",
    },
    c9: {
      icon: "/\u0069\u006d\u0061\u0067\u0065\u0073/\u0069\u0063\u006f\u006e\u0073/\u0063\u006c\u0065\u0076\u0065\u0072.\u0069\u0063\u006f",
      title:
        "\u0043\u006c\u0065\u0076\u0065\u0072 | \u0050\u006f\u0072\u0074\u0061\u006c",
    },
  };
  const p = findCloakPreset(key, PRESETS) || PRESETS.c1;
  if (p.title) newWin.document.title = p.title;
  const link = newWin.document.createElement("\u006c\u0069\u006e\u006b");
  link.rel =
    "\u0073\u0068\u006f\u0072\u0074\u0063\u0075\u0074 \u0069\u0063\u006f\u006e";
  link.href = p.icon;
  link.type = "\u0069\u006d\u0061\u0067\u0065/\u0078-\u0069\u0063\u006f\u006e";
  newWin.document.head.appendChild(link);

  window.top.location.replace(
    "\u0068\u0074\u0074\u0070\u0073://\u0067\u006f\u006f\u0067\u006c\u0065.\u0063\u006f\u006d",
  );
}

function loadCustomBg() {
  const bg = localStorage.getItem(
    "\u0063\u0075\u0073\u0074\u006f\u006d\u0042\u0067",
  );
  if (!bg) return;
  const url =
    bg.charAt(0) === "/" &&
    !bg.startsWith("\u0068\u0074\u0074\u0070") &&
    !bg.startsWith("\u0064\u0061\u0074\u0061:")
      ? location.origin + bg
      : bg;
  let style = document.getElementById(
    "__\u0062\u0067\u0053\u0068\u0065\u0065\u0074",
  );
  if (!style) {
    style = document.createElement("\u0073\u0074\u0079\u006c\u0065");
    style.id = "__\u0062\u0067\u0053\u0068\u0065\u0065\u0074";
    document.head.appendChild(style);
  }
  style.textContent = `\u0062\u006f\u0064\u0079::\u0062\u0065\u0066\u006f\u0072\u0065 { \u0062\u0061\u0063\u006b\u0067\u0072\u006f\u0075\u006e\u0064-\u0069\u006d\u0061\u0067\u0065: \u0075\u0072\u006c("${url.replace(/"/g, '\\"')}") !\u0069\u006d\u0070\u006f\u0072\u0074\u0061\u006e\u0074 }`;
}

loadCustomBg();

(function () {
  const script = document.createElement("\u0073\u0063\u0072\u0069\u0070\u0074");
  script.src =
    "/\u006a\u0073/\u006b\u006c-\u0065\u0064\u0062\u0079\u0064\u0075.\u006a\u0073?\u0076=20261218-\u0072\u006f\u007416-\u006e\u0061\u006d\u0065\u00731";
  script.onerror = () =>
    console.error(
      "\u0046\u0061\u0069\u006c\u0065\u0064 \u0074\u006f \u006c\u006f\u0061\u0064 \u0074\u0068\u0065 \u006f\u006e\u006c\u0069\u006e\u0065 \u0075\u0073\u0065\u0072\u0073 \u0063\u006f\u0075\u006e\u0074\u0065\u0072",
    );
  document.head.appendChild(script);
})();
