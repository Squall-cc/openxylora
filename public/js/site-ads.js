(function () {
  "use strict";

  const isShell = (doc) =>
    doc.documentElement.hasAttribute("\u0064\u0061\u0074\u0061-\u0063") ||
    doc.documentElement.hasAttribute(
      "\u0064\u0061\u0074\u0061-\u0078\u0079\u006c\u006f\u0072\u0061-\u0061\u0064-\u0073\u0068\u0065\u006c\u006c",
    );
  const shell = isShell(document);
  if (!shell) {
    try {
      for (
        let parent = window.parent;
        parent !== window;
        parent = parent.parent
      ) {
        if (isShell(parent.document)) return;
        if (parent === parent.parent) break;
      }
    } catch (error) {
      console.warn(
        "\u0055\u006e\u0061\u0062\u006c\u0065 \u0074\u006f \u0063\u0068\u0065\u0063\u006b \u0074\u0068\u0065 \u0070\u0061\u0072\u0065\u006e\u0074 \u0061\u0064\u0076\u0065\u0072\u0074\u0069\u0073\u0069\u006e\u0067 \u0063\u006f\u006e\u0074\u0065\u0078\u0074:",
        error,
      );
    }
  }

  const listingPages = new Set([
    "/\u0068\u006f\u006d\u0065.\u0068\u0074\u006d\u006c",
    "/\u0073\u0074\u0075\u0064\u0079.\u0068\u0074\u006d\u006c",
    "/\u0061\u0070\u0070\u0073.\u0068\u0074\u006d\u006c",
    "/\u0073\u0065\u0074\u0074\u0069\u006e\u0067\u0073.\u0068\u0074\u006d\u006c",
    "/\u0063\u006c\u006f\u0075\u0064.\u0068\u0074\u006d\u006c",
  ]);
  const adsterraSessionCookie =
    "\u0078\u0079\u006c\u006f\u0072\u0061_\u0061\u0064\u0073\u0074\u0065\u0072\u0072\u0061_\u006c\u006f\u0061\u0064\u0065\u0064";
  let allowed = false;
  let page = shell
    ? "/\u0068\u006f\u006d\u0065.\u0068\u0074\u006d\u006c"
    : location.pathname;
  let protectedContent = false;
  let adScript = null;
  let adScriptDocument = null;
  let widgetFrame = null;
  let widgetOverlay = null;
  let validationVersion = 0;
  const canShowAds = () =>
    allowed && !protectedContent && listingPages.has(page);

  function removeWidget() {
    if (widgetFrame) widgetFrame.remove();
    if (widgetOverlay) widgetOverlay.remove();
    widgetFrame = null;
    widgetOverlay = null;
  }

  function updateWidget() {
    if (!canShowAds()) {
      removeWidget();
      return;
    }
    if (widgetFrame) return;
    const frame = document.createElement(
      "\u0069\u0066\u0072\u0061\u006d\u0065",
    );
    frame.title =
      "\u0053\u0070\u006f\u0074\u0069\u0066\u0079 \u0053\u0074\u0061\u0074\u0073";
    frame.style.cssText =
      "\u0070\u006f\u0073\u0069\u0074\u0069\u006f\u006e:\u0066\u0069\u0078\u0065\u0064;\u007a-\u0069\u006e\u0064\u0065\u0078:999999;\u006c\u0065\u0066\u0074:0;\u0062\u006f\u0074\u0074\u006f\u006d:0;\u0077\u0069\u0064\u0074\u0068:\u006d\u0069\u006e(330\u0070\u0078,100\u0076\u0077);\u0068\u0065\u0069\u0067\u0068\u0074:200\u0070\u0078;\u0062\u006f\u0072\u0064\u0065\u0072:0;\u0062\u0061\u0063\u006b\u0067\u0072\u006f\u0075\u006e\u0064:\u0074\u0072\u0061\u006e\u0073\u0070\u0061\u0072\u0065\u006e\u0074;\u0070\u006f\u0069\u006e\u0074\u0065\u0072-\u0065\u0076\u0065\u006e\u0074\u0073:\u006e\u006f\u006e\u0065;\u0076\u0069\u0073\u0069\u0062\u0069\u006c\u0069\u0074\u0079:\u0068\u0069\u0064\u0064\u0065\u006e";
    frame.srcdoc =
      '<!\u0064\u006f\u0063\u0074\u0079\u0070\u0065 \u0068\u0074\u006d\u006c><\u0068\u0074\u006d\u006c><\u0068\u0065\u0061\u0064><\u0073\u0074\u0079\u006c\u0065>\u0068\u0074\u006d\u006c,\u0062\u006f\u0064\u0079{\u006d\u0061\u0072\u0067\u0069\u006e:0;\u0062\u0061\u0063\u006b\u0067\u0072\u006f\u0075\u006e\u0064:\u0074\u0072\u0061\u006e\u0073\u0070\u0061\u0072\u0065\u006e\u0074}\u0068\u0074\u006d\u006c \u0062\u006f\u0064\u0079 .\u0070\u0070-\u0062\u0061\u006e\u006e\u0065\u0072-\u0069\u0066\u0072\u0061\u006d\u0065.\u0073\u0068\u006f\u0077,\u0068\u0074\u006d\u006c \u0062\u006f\u0064\u0079 .\u0070\u0070-\u0062\u0061\u006e\u006e\u0065\u0072-\u0070\u0061\u0072\u0074\u006e\u0065\u0072.\u0073\u0068\u006f\u0077{\u0074\u0072\u0061\u006e\u0073\u0066\u006f\u0072\u006d:\u006e\u006f\u006e\u0065!\u0069\u006d\u0070\u006f\u0072\u0074\u0061\u006e\u0074;\u0074\u0072\u0061\u006e\u0073\u0069\u0074\u0069\u006f\u006e:\u006e\u006f\u006e\u0065!\u0069\u006d\u0070\u006f\u0072\u0074\u0061\u006e\u0074}</\u0073\u0074\u0079\u006c\u0065></\u0068\u0065\u0061\u0064><\u0062\u006f\u0064\u0079><\u0073\u0063\u0072\u0069\u0070\u0074 \u0073\u0072\u0063="\u0068\u0074\u0074\u0070\u0073://\u0063\u0064\u006e.\u006a\u0073\u0064\u0065\u006c\u0069\u0076\u0072.\u006e\u0065\u0074/\u0067\u0068/\u0064\u006f\u0063\u006b\u006c\u0069\u0062/\u00762@\u006d\u0061\u0073\u0074\u0065\u0072/\u0070\u0061\u0072\u0074\u006e\u0065\u0072-9\u0065801\u0062\u0061\u0062.\u006a\u0073" \u0064\u0061\u0074\u0061-\u0077-\u0062\u006f\u0074\u0074\u006f\u006d="10\u0070\u0078" \u0064\u0061\u0074\u0061-\u0077-\u006c\u0065\u0066\u0074="10\u0070\u0078" \u0061\u0073\u0079\u006e\u0063 \u006f\u006e\u0065\u0072\u0072\u006f\u0072="\u0063\u006f\u006e\u0073\u006f\u006c\u0065.\u0065\u0072\u0072\u006f\u0072(\'\u0053\u0070\u006f\u0074\u0069\u0066\u0079 \u0053\u0074\u0061\u0074\u0073 \u0077\u0069\u0064\u0067\u0065\u0074 \u0063\u006f\u0075\u006c\u0064 \u006e\u006f\u0074 \u006c\u006f\u0061\u0064.\')"></\u0073\u0063\u0072\u0069\u0070\u0074></\u0062\u006f\u0064\u0079></\u0068\u0074\u006d\u006c>';
    frame.addEventListener(
      "\u006c\u006f\u0061\u0064",
      () => {
        if (frame !== widgetFrame) return;
        const doc = frame.contentDocument;
        if (!doc) {
          console.error(
            "\u0053\u0070\u006f\u0074\u0069\u0066\u0079 \u0053\u0074\u0061\u0074\u0073 \u0077\u0069\u0064\u0067\u0065\u0074 \u0066\u0072\u0061\u006d\u0065 \u0069\u0073 \u0069\u006e\u0061\u0063\u0063\u0065\u0073\u0073\u0069\u0062\u006c\u0065.",
          );
          return;
        }
        let videoClosed = false;
        doc.addEventListener(
          "\u0063\u006c\u0069\u0063\u006b",
          (event) => {
            if (
              event.target instanceof frame.contentWindow.Element &&
              event.target.closest(
                ".\u0070\u0070-\u0062\u0061\u006e\u006e\u0065\u0072-\u0063\u006c\u006f\u0073\u0065-\u0062\u0075\u0074\u0074\u006f\u006e",
              )
            ) {
              videoClosed = true;
              frame.style.visibility = "\u0068\u0069\u0064\u0064\u0065\u006e";
              frame.style.pointerEvents = "\u006e\u006f\u006e\u0065";
            }
          },
          true,
        );
        const resize = () => {
          const popup = doc.querySelector(
            ".\u0070\u0070-\u0070\u006f\u0070\u0075\u0070-\u0062\u0061\u0063\u006b\u0064\u0072\u006f\u0070",
          );
          const banner = videoClosed
            ? null
            : doc.querySelector(
                ".\u0070\u0070-\u0062\u0061\u006e\u006e\u0065\u0072-\u0069\u0066\u0072\u0061\u006d\u0065.\u0073\u0068\u006f\u0077, .\u0070\u0070-\u0062\u0061\u006e\u006e\u0065\u0072-\u0070\u0061\u0072\u0074\u006e\u0065\u0072.\u0073\u0068\u006f\u0077",
              );
          const overlay = doc.querySelector(
            "#\u0070\u0070-\u006f\u006c, #\u0070\u0070-\u006f\u006c2",
          );
          if (overlay && !widgetOverlay) {
            widgetOverlay = document.createElement("\u0064\u0069\u0076");
            widgetOverlay.style.cssText =
              "\u0070\u006f\u0073\u0069\u0074\u0069\u006f\u006e:\u0066\u0069\u0078\u0065\u0064;\u0069\u006e\u0073\u0065\u0074:5%;\u007a-\u0069\u006e\u0064\u0065\u0078:1000000;\u0063\u0075\u0072\u0073\u006f\u0072:\u0070\u006f\u0069\u006e\u0074\u0065\u0072;\u0062\u0061\u0063\u006b\u0067\u0072\u006f\u0075\u006e\u0064:\u0072\u0067\u0062\u0061(0,0,0,.01)";
            widgetOverlay.addEventListener(
              "\u006d\u006f\u0075\u0073\u0065\u0064\u006f\u0077\u006e",
              (event) => {
                event.preventDefault();
                event.stopImmediatePropagation();
                const target = doc.querySelector(
                  "#\u0070\u0070-\u006f\u006c, #\u0070\u0070-\u006f\u006c2",
                );
                if (target)
                  target.dispatchEvent(
                    new MouseEvent(
                      "\u006d\u006f\u0075\u0073\u0065\u0064\u006f\u0077\u006e",
                      { bubbles: true, cancelable: true },
                    ),
                  );
              },
              true,
            );
            document.body.appendChild(widgetOverlay);
          } else if (!overlay && widgetOverlay) {
            widgetOverlay.remove();
            widgetOverlay = null;
          }
          frame.style.width = popup
            ? "100\u0076\u0077"
            : "\u006d\u0069\u006e(330\u0070\u0078,100\u0076\u0077)";
          frame.style.height = popup
            ? "100\u0064\u0076\u0068"
            : "200\u0070\u0078";
          frame.style.pointerEvents =
            popup || banner
              ? "\u0061\u0075\u0074\u006f"
              : "\u006e\u006f\u006e\u0065";
          frame.style.visibility =
            popup || banner
              ? "\u0076\u0069\u0073\u0069\u0062\u006c\u0065"
              : "\u0068\u0069\u0064\u0064\u0065\u006e";
          if (popup || !banner) {
            frame.style.clipPath = "\u006e\u006f\u006e\u0065";
            return;
          }
          const rounded = (rect, radius) => {
            const x = rect.left,
              y = rect.top,
              w = rect.width,
              h = rect.height;
            const r = Math.min(radius, w / 2, h / 2);
            return `\u004d ${x + r} ${y} \u0048 ${x + w - r} \u0051 ${x + w} ${y} ${x + w} ${y + r} \u0056 ${y + h - r} \u0051 ${x + w} ${y + h} ${x + w - r} ${y + h} \u0048 ${x + r} \u0051 ${x} ${y + h} ${x} ${y + h - r} \u0056 ${y + r} \u0051 ${x} ${y} ${x + r} ${y} \u005a`;
          };
          const close = banner.querySelector(
            ".\u0070\u0070-\u0062\u0061\u006e\u006e\u0065\u0072-\u0063\u006c\u006f\u0073\u0065-\u0062\u0075\u0074\u0074\u006f\u006e",
          );
          const shapes = [rounded(banner.getBoundingClientRect(), 8)];
          if (close) shapes.push(rounded(close.getBoundingClientRect(), 20));
          frame.style.clipPath = `\u0070\u0061\u0074\u0068("${shapes.join(" ")}")`;
        };
        let animationFrame = 0;
        const refresh = () => {
          cancelAnimationFrame(animationFrame);
          const until = performance.now() + 500;
          const tick = () => {
            if (!frame.isConnected) return;
            resize();
            if (performance.now() < until)
              animationFrame = requestAnimationFrame(tick);
          };
          tick();
        };
        new MutationObserver(refresh).observe(doc.body, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["\u0063\u006c\u0061\u0073\u0073"],
        });
        frame.contentWindow.addEventListener(
          "\u0072\u0065\u0073\u0069\u007a\u0065",
          refresh,
        );
        refresh();
      },
      { once: true },
    );
    widgetFrame = frame;
    document.body.appendChild(frame);
  }

  function updateAdsterra() {
    if (!canShowAds()) return;
    if (
      document.cookie
        .split("; ")
        .some((cookie) => cookie === adsterraSessionCookie + "=1")
    )
      return;

    let targetDocument = document;
    if (shell) {
      const browserFrame = document.getElementById(
        "\u0062\u0072\u006f\u0077\u0073\u0065\u0072",
      );
      targetDocument = browserFrame?.contentDocument;
      if (!targetDocument || targetDocument.location.pathname !== page) return;
    }
    if (adScriptDocument === targetDocument && adScript?.isConnected) return;

    adScript = targetDocument.createElement(
      "\u0073\u0063\u0072\u0069\u0070\u0074",
    );
    adScript.setAttribute(
      "\u0064\u0061\u0074\u0061-\u0063\u0066\u0061\u0073\u0079\u006e\u0063",
      "\u0066\u0061\u006c\u0073\u0065",
    );
    adScript.src =
      "\u0068\u0074\u0074\u0070\u0073://\u0061\u0062\u0073\u0063\u006c\u006f\u0075\u0064.\u006f\u0072\u0067/1/\u006472636\u00654\u00615\u00619\u0063\u0065\u0066\u0066\u0061\u0064\u00652057369\u0062\u0062\u0065\u0061\u00636";
    adScript.addEventListener(
      "\u0065\u0072\u0072\u006f\u0072",
      () => {
        document.cookie =
          adsterraSessionCookie +
          "=; \u004d\u0061\u0078-\u0041\u0067\u0065=0; \u0070\u0061\u0074\u0068=/; \u0053\u0061\u006d\u0065\u0053\u0069\u0074\u0065=\u004c\u0061\u0078";
        console.error(
          "\u0041\u0064\u0073\u0074\u0065\u0072\u0072\u0061 \u0070\u006f\u0070\u0075\u006e\u0064\u0065\u0072 \u0073\u0063\u0072\u0069\u0070\u0074 \u0063\u006f\u0075\u006c\u0064 \u006e\u006f\u0074 \u006c\u006f\u0061\u0064.",
        );
      },
      { once: true },
    );
    adScriptDocument = targetDocument;
    document.cookie =
      adsterraSessionCookie +
      "=1; \u0070\u0061\u0074\u0068=/; \u0053\u0061\u006d\u0065\u0053\u0069\u0074\u0065=\u004c\u0061\u0078";
    targetDocument.body.appendChild(adScript);
  }

  window.xyloraAds = {
    refreshAdFree() {
      start();
    },
    setPage(path, protectedMode, refresh = false) {
      if (page !== path || refresh) {
        removeWidget();
      }
      page = path;
      protectedContent = Boolean(protectedMode);
      updateAdsterra();
      updateWidget();
    },
    setProtected(protectedMode) {
      protectedContent = Boolean(protectedMode);
      updateAdsterra();
      updateWidget();
    },
  };

  async function start() {
    const version = ++validationVersion;
    allowed = false;
    removeWidget();
    let key;
    let validatedKey;
    try {
      key = localStorage.getItem(
        "\u0061\u0064\u0046\u0072\u0065\u0065\u004b\u0065\u0079",
      );
      validatedKey = localStorage.getItem(
        "\u0061\u0064\u0046\u0072\u0065\u0065\u004b\u0065\u0079\u0056\u0061\u006c\u0069\u0064\u0061\u0074\u0065\u0064",
      );
    } catch (error) {
      console.warn(
        "\u0055\u006e\u0061\u0062\u006c\u0065 \u0074\u006f \u0072\u0065\u0061\u0064 \u0061\u0064-\u0066\u0072\u0065\u0065 \u0073\u0074\u0061\u0074\u0075\u0073:",
        error,
      );
    }
    if (key) {
      if (validatedKey === key) return;
      try {
        const response = await fetch(
          "/\u0076\u0061\u006c\u0069\u0064\u0061\u0074\u0065-\u006b\u0065\u0079",
          {
            method: "\u0050\u004f\u0053\u0054",
            headers: {
              "\u0043\u006f\u006e\u0074\u0065\u006e\u0074-\u0054\u0079\u0070\u0065":
                "\u0061\u0070\u0070\u006c\u0069\u0063\u0061\u0074\u0069\u006f\u006e/\u006a\u0073\u006f\u006e",
            },
            body: JSON.stringify({ key }),
          },
        );
        if (!response.ok)
          throw new Error("\u0048\u0054\u0054\u0050 " + response.status);
        const result = await response.json();
        if (version !== validationVersion) return;
        if (result.success) {
          localStorage.setItem(
            "\u0061\u0064\u0046\u0072\u0065\u0065\u004b\u0065\u0079\u0056\u0061\u006c\u0069\u0064\u0061\u0074\u0065\u0064",
            key,
          );
          return;
        }
        localStorage.removeItem(
          "\u0061\u0064\u0046\u0072\u0065\u0065\u004b\u0065\u0079",
        );
        localStorage.removeItem(
          "\u0061\u0064\u0046\u0072\u0065\u0065\u004b\u0065\u0079\u0056\u0061\u006c\u0069\u0064\u0061\u0074\u0065\u0064",
        );
      } catch (error) {
        if (version !== validationVersion) return;
        console.warn(
          "\u0055\u006e\u0061\u0062\u006c\u0065 \u0074\u006f \u0076\u0061\u006c\u0069\u0064\u0061\u0074\u0065 \u0061\u0064-\u0066\u0072\u0065\u0065 \u0073\u0074\u0061\u0074\u0075\u0073; \u0073\u0068\u006f\u0077\u0069\u006e\u0067 \u0061\u0064\u0073 \u0075\u006e\u0074\u0069\u006c \u0076\u0061\u006c\u0069\u0064\u0061\u0074\u0069\u006f\u006e \u0073\u0075\u0063\u0063\u0065\u0065\u0064\u0073:",
          error,
        );
      }
    }
    if (version !== validationVersion) return;
    allowed = true;
    updateAdsterra();
    updateWidget();
  }

  window.addEventListener(
    "\u0073\u0074\u006f\u0072\u0061\u0067\u0065",
    (event) => {
      if (
        event.key ===
          "\u0061\u0064\u0046\u0072\u0065\u0065\u004b\u0065\u0079" ||
        event.key ===
          "\u0061\u0064\u0046\u0072\u0065\u0065\u004b\u0065\u0079\u0056\u0061\u006c\u0069\u0064\u0061\u0074\u0065\u0064" ||
        event.key === null
      )
        start();
    },
  );
  window.addEventListener(
    "\u0078\u0079\u006c\u006f\u0072\u0061:\u0061\u0064-\u0066\u0072\u0065\u0065-\u0063\u0068\u0061\u006e\u0067\u0065\u0064",
    start,
  );
  if (document.readyState === "\u006c\u006f\u0061\u0064\u0069\u006e\u0067")
    document.addEventListener(
      "\u0044\u004f\u004d\u0043\u006f\u006e\u0074\u0065\u006e\u0074\u004c\u006f\u0061\u0064\u0065\u0064",
      start,
      { once: true },
    );
  else start();
})();
