(function () {
  if (window.__onlineUsersSocket || window.__onlineUsersStarted) return;
  window.__onlineUsersStarted = true;
  let sharedSocket = null;
  let state = { count: null, stale: true };
  try {
    if (
      window.parent !== window &&
      window.parent.location.origin === window.location.origin
    ) {
      sharedSocket = window.parent.__onlineUsersSocket;
      state = window.parent.__onlineUsersState || state;
    }
  } catch (error) {
    console.warn(
      "\u0055\u006e\u0061\u0062\u006c\u0065 \u0074\u006f \u0073\u0068\u0061\u0072\u0065 \u0074\u0068\u0065 \u0070\u0061\u0072\u0065\u006e\u0074 \u006f\u006e\u006c\u0069\u006e\u0065 \u0075\u0073\u0065\u0072\u0073 \u0063\u006f\u006e\u006e\u0065\u0063\u0074\u0069\u006f\u006e:",
      error,
    );
  }
  const cacheKey =
    "\u0078\u0079\u006c\u006f\u0072\u0061:\u006f\u006e\u006c\u0069\u006e\u0065-\u0075\u0073\u0065\u0072\u0073";
  if (state.count === null) {
    try {
      const cached = JSON.parse(
        localStorage.getItem(cacheKey) || "\u006e\u0075\u006c\u006c",
      );
      const age = cached ? Date.now() - cached.at : NaN;
      if (
        cached &&
        Number.isSafeInteger(cached.count) &&
        cached.count >= 0 &&
        age >= 0 &&
        age < 300000
      ) {
        state = { count: cached.count, stale: true };
      }
    } catch (error) {
      console.warn(
        "\u0055\u006e\u0061\u0062\u006c\u0065 \u0074\u006f \u0072\u0065\u0073\u0074\u006f\u0072\u0065 \u0074\u0068\u0065 \u006f\u006e\u006c\u0069\u006e\u0065 \u0075\u0073\u0065\u0072\u0073 \u0063\u006f\u0075\u006e\u0074:",
        error,
      );
    }
  }
  window.__onlineUsersState = state;
  function render() {
    const counter = document.getElementById(
      "\u006f\u006e\u006c\u0069\u006e\u0065-\u0063\u006f\u0075\u006e\u0074",
    );
    if (!counter) return;
    const badge = counter.parentElement;
    if (
      badge?.classList.contains("\u006f\u006e\u006c\u0069\u006e\u0065") &&
      !badge.classList.contains(
        "\u006f\u006e\u006c\u0069\u006e\u0065-\u0062\u0061\u0064\u0067\u0065",
      )
    ) {
      badge.classList.add(
        "\u006f\u006e\u006c\u0069\u006e\u0065-\u0062\u0061\u0064\u0067\u0065",
      );
      const label = document.createElement("\u0073\u0070\u0061\u006e");
      label.textContent = "\u004f\u006e\u006c\u0069\u006e\u0065";
      badge.replaceChildren(label, counter);
    }
    counter.textContent = state.count === null ? "" : String(state.count);
    counter.title = state.stale
      ? state.count === null
        ? "\u0043\u006f\u006e\u006e\u0065\u0063\u0074\u0069\u006e\u0067 \u0074\u006f \u0074\u0068\u0065 \u006f\u006e\u006c\u0069\u006e\u0065 \u0063\u006f\u0075\u006e\u0074\u0065\u0072..."
        : "\u0052\u0065\u0063\u006f\u006e\u006e\u0065\u0063\u0074\u0069\u006e\u0067; \u0073\u0068\u006f\u0077\u0069\u006e\u0067 \u0074\u0068\u0065 \u006c\u0061\u0073\u0074 \u0072\u0065\u0063\u0065\u0069\u0076\u0065\u0064 \u0063\u006f\u0075\u006e\u0074."
      : "\u004f\u006e\u006c\u0069\u006e\u0065 \u0075\u0073\u0065\u0072\u0073";
  }
  if (
    !document.querySelector(
      '\u006c\u0069\u006e\u006b[\u0068\u0072\u0065\u0066^="/\u0063\u0073\u0073/\u006f\u006e\u006c\u0069\u006e\u0065-\u0075\u0073\u0065\u0072\u0073.\u0063\u0073\u0073"]',
    )
  ) {
    const stylesheet = document.createElement("\u006c\u0069\u006e\u006b");
    stylesheet.rel =
      "\u0073\u0074\u0079\u006c\u0065\u0073\u0068\u0065\u0065\u0074";
    stylesheet.href =
      "/\u0063\u0073\u0073/\u006f\u006e\u006c\u0069\u006e\u0065-\u0075\u0073\u0065\u0072\u0073.\u0063\u0073\u0073?\u0076=2";
    document.head.appendChild(stylesheet);
  }
  document.addEventListener(
    "\u0044\u004f\u004d\u0043\u006f\u006e\u0074\u0065\u006e\u0074\u004c\u006f\u0061\u0064\u0065\u0064",
    render,
    { once: true },
  );
  render();

  function connect() {
    if (
      !sharedSocket &&
      typeof io === "\u0075\u006e\u0064\u0065\u0066\u0069\u006e\u0065\u0064"
    ) {
      console.error(
        "\u0053\u006f\u0063\u006b\u0065\u0074.\u0049\u004f \u0063\u006c\u0069\u0065\u006e\u0074 \u006c\u006f\u0061\u0064\u0065\u0064 \u0077\u0069\u0074\u0068\u006f\u0075\u0074 \u0065\u0078\u0070\u006f\u0073\u0069\u006e\u0067 \u0069\u006f",
      );
      return;
    }

    const socket =
      sharedSocket ||
      io({
        path: "/\u0078\u0079\u006c\u006f\u0072\u0061-\u0073\u006f\u0063\u006b\u0065\u0074",
      });
    window.__onlineUsersSocket = socket;
    render();

    const onConnect = () => {
      if (sharedSocket) return;
      const id = localStorage.deviceId || crypto.randomUUID();
      localStorage.deviceId = id;
      socket.emit(
        "\u0072\u0065\u0067\u0069\u0073\u0074\u0065\u0072-\u0064\u0065\u0076\u0069\u0063\u0065",
        id,
      );
    };

    const onError = (error) => {
      console.warn(
        "\u0055\u006e\u0061\u0062\u006c\u0065 \u0074\u006f \u0063\u006f\u006e\u006e\u0065\u0063\u0074 \u0074\u006f \u0074\u0068\u0065 \u006f\u006e\u006c\u0069\u006e\u0065 \u0075\u0073\u0065\u0072\u0073 \u0063\u006f\u0075\u006e\u0074\u0065\u0072:",
        error,
      );
      state.stale = true;
      render();
    };

    const onDisconnect = () => {
      state.stale = true;
      render();
    };

    const onCount = (value) => {
      if (!Number.isSafeInteger(value) || value < 0) {
        console.warn(
          "\u0049\u006e\u0076\u0061\u006c\u0069\u0064 \u006f\u006e\u006c\u0069\u006e\u0065 \u0075\u0073\u0065\u0072\u0073 \u0063\u006f\u0075\u006e\u0074:",
          value,
        );
        return;
      }
      state.count = value;
      state.stale = false;
      if (!sharedSocket) {
        try {
          localStorage.setItem(
            cacheKey,
            JSON.stringify({ count: value, at: Date.now() }),
          );
        } catch (error) {
          console.warn(
            "\u0055\u006e\u0061\u0062\u006c\u0065 \u0074\u006f \u0063\u0061\u0063\u0068\u0065 \u0074\u0068\u0065 \u006f\u006e\u006c\u0069\u006e\u0065 \u0075\u0073\u0065\u0072\u0073 \u0063\u006f\u0075\u006e\u0074:",
            error,
          );
        }
      }
      render();
      const message = {
        type: "\u006f\u006e\u006c\u0069\u006e\u0065-\u0075\u0073\u0065\u0072\u0073",
        count: value,
      };
      window.postMessage(message, window.location.origin);
      if (window.parent !== window)
        window.parent.postMessage(message, window.location.origin);
      for (const id of [
        "\u0066\u0072\u0061\u006d\u0065",
        "\u0062\u0072\u006f\u0077\u0073\u0065\u0072",
      ]) {
        const frame = document.getElementById(id);
        try {
          if (
            frame?.contentDocument?.getElementById(
              "\u006f\u006e\u006c\u0069\u006e\u0065-\u0063\u006f\u0075\u006e\u0074",
            )
          ) {
            frame.contentWindow.postMessage(message, window.location.origin);
          }
        } catch (error) {
          console.warn(
            "\u0055\u006e\u0061\u0062\u006c\u0065 \u0074\u006f \u0075\u0070\u0064\u0061\u0074\u0065 \u0061\u006e \u0065\u006d\u0062\u0065\u0064\u0064\u0065\u0064 \u006f\u006e\u006c\u0069\u006e\u0065 \u0063\u006f\u0075\u006e\u0074\u0065\u0072:",
            error,
          );
        }
      }
    };
    const handlers = {
      connect: onConnect,
      connect_error: onError,
      disconnect: onDisconnect,
      "\u006f\u006e\u006c\u0069\u006e\u0065-\u0075\u0073\u0065\u0072\u0073":
        onCount,
    };
    for (const [event, handler] of Object.entries(handlers))
      socket.on(event, handler);
    window.addEventListener(
      "\u0070\u0061\u0067\u0065\u0068\u0069\u0064\u0065",
      (event) => {
        if (event.persisted) return;
        for (const [name, handler] of Object.entries(handlers))
          socket.off(name, handler);
        if (!sharedSocket) socket.disconnect();
      },
    );
  }

  let attempts = 0;
  function loadClient() {
    attempts++;
    const script = document.createElement(
      "\u0073\u0063\u0072\u0069\u0070\u0074",
    );
    script.src =
      "/\u0078\u0079\u006c\u006f\u0072\u0061-\u0073\u006f\u0063\u006b\u0065\u0074/\u0073\u006f\u0063\u006b\u0065\u0074.\u0069\u006f.\u006a\u0073";
    script.onload = connect;
    script.onerror = () => {
      console.error(
        "\u0046\u0061\u0069\u006c\u0065\u0064 \u0074\u006f \u006c\u006f\u0061\u0064 \u0053\u006f\u0063\u006b\u0065\u0074.\u0049\u004f \u0063\u006c\u0069\u0065\u006e\u0074 (\u0061\u0074\u0074\u0065\u006d\u0070\u0074 " +
          attempts +
          ")",
      );
      state.stale = true;
      render();
      script.remove();
      if (attempts < 3) setTimeout(loadClient, attempts * 2000);
    };
    document.head.appendChild(script);
  }
  if (
    sharedSocket ||
    typeof io !== "\u0075\u006e\u0064\u0065\u0066\u0069\u006e\u0065\u0064"
  ) {
    connect();
  } else {
    loadClient();
  }
})();
