(function () {
  function rotate(value, shift) {
    return String(value).replace(/[a-z]/gi, (character) => {
      const base = character <= "\u005a" ? 65 : 97;
      return String.fromCharCode(
        base + ((character.charCodeAt(0) - base + shift) % 26),
      );
    });
  }
  const keepEncoded = document.documentElement.hasAttribute(
    "\u0064\u0061\u0074\u0061-\u006b\u0065\u0065\u0070-\u0065\u006e\u0063\u006f\u0064\u0065\u0064",
  );
  const helper = (window.XyloraRot16 = {
    fontFailed: false,
    encode: (value) => rotate(value, 16),
    decode: (value) => rotate(value, 10),
    label(element, text) {
      element.setAttribute(
        "\u0061\u0072\u0069\u0061-\u006c\u0061\u0062\u0065\u006c",
        text,
      );
      const encoded = keepEncoded || !this.fontFailed;
      element.classList.toggle(
        "\u0072\u006f\u007416-\u006c\u0061\u0062\u0065\u006c",
        encoded,
      );
      element.textContent = encoded ? this.encode(text) : text;
    },
  });
  function restore() {
    helper.fontFailed = true;
    document
      .querySelectorAll(".\u0072\u006f\u007416-\u006c\u0061\u0062\u0065\u006c")
      .forEach((element) => {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          if (
            !walker.currentNode.parentElement.closest(
              ".\u0066\u006f\u006e\u0074-\u0077\u006f\u0072\u0064",
            )
          )
            walker.currentNode.data = helper.decode(walker.currentNode.data);
        }
        element.classList.remove(
          "\u0072\u006f\u007416-\u006c\u0061\u0062\u0065\u006c",
        );
      });
    document
      .querySelectorAll(
        ".\u0072\u006f\u007416-\u0070\u006c\u0061\u0063\u0065\u0068\u006f\u006c\u0064\u0065\u0072",
      )
      .forEach((element) => {
        element.placeholder = helper.decode(element.placeholder);
        element.classList.remove(
          "\u0072\u006f\u007416-\u0070\u006c\u0061\u0063\u0065\u0068\u006f\u006c\u0064\u0065\u0072",
        );
      });
  }
  Promise.all([
    document.fonts.load(
      "16\u0070\u0078 \u0058\u0079\u006c\u006f\u0072\u0061\u0052\u006f\u007416",
      "\u0051",
    ),
    document.fonts.load(
      "700 16\u0070\u0078 \u0058\u0079\u006c\u006f\u0072\u0061\u0052\u006f\u007416",
      "\u0051",
    ),
    ...(document.documentElement.hasAttribute(
      "\u0064\u0061\u0074\u0061-\u0077\u006f\u0072\u0064-\u0066\u006f\u006e\u0074",
    )
      ? [
          document.fonts.load(
            "16\u0070\u0078 \u0053\u0065\u0074\u0074\u0069\u006e\u0067\u0073\u0057\u006f\u0072\u0064",
            keepEncoded
              ? helper.encode("\u0065\u0078\u0069\u0074")
              : "\u0065\u0078\u0069\u0074",
          ),
          document.fonts.load(
            "700 16\u0070\u0078 \u0053\u0065\u0074\u0074\u0069\u006e\u0067\u0073\u0057\u006f\u0072\u0064",
            keepEncoded
              ? helper.encode("\u0065\u0078\u0069\u0074")
              : "\u0065\u0078\u0069\u0074",
          ),
        ]
      : []),
  ])
    .then((faces) => {
      if (faces.some((fonts) => !fonts.length))
        throw new Error(
          "\u0052\u004f\u005416 \u0066\u006f\u006e\u0074 \u0075\u006e\u0061\u0076\u0061\u0069\u006c\u0061\u0062\u006c\u0065",
        );
    })
    .catch((error) => {
      if (keepEncoded) {
        helper.fontFailed = true;
        console.error(
          "\u0046\u006f\u006e\u0074 \u006c\u006f\u0061\u0064\u0069\u006e\u0067 \u0066\u0061\u0069\u006c\u0065\u0064; \u0065\u006e\u0063\u006f\u0064\u0065\u0064 \u006c\u0061\u0062\u0065\u006c\u0073 \u0070\u0072\u0065\u0073\u0065\u0072\u0076\u0065\u0064.",
          error,
        );
        return;
      }
      console.error(
        "\u0046\u006f\u006e\u0074 \u006c\u006f\u0061\u0064\u0069\u006e\u0067 \u0066\u0061\u0069\u006c\u0065\u0064; \u0072\u0065\u0073\u0074\u006f\u0072\u0069\u006e\u0067 \u0072\u0065\u0061\u0064\u0061\u0062\u006c\u0065 \u006c\u0061\u0062\u0065\u006c\u0073.",
        error,
      );
      if (document.readyState === "\u006c\u006f\u0061\u0064\u0069\u006e\u0067")
        document.addEventListener(
          "\u0044\u004f\u004d\u0043\u006f\u006e\u0074\u0065\u006e\u0074\u004c\u006f\u0061\u0064\u0065\u0064",
          restore,
          { once: true },
        );
      else restore();
    });
  try {
    if (localStorage.getItem("\u0067\u0078") === null) {
      const old = localStorage.getItem(String.fromCharCode(117, 118));
      if (old !== null) {
        localStorage.setItem("\u0067\u0078", old);
        localStorage.setItem("\u006b\u006c-\u006e", old);
      }
    }

    const engineValue = localStorage.getItem("\u0067\u0078");
    if (engineValue !== null) {
      if (localStorage.getItem("\u006b\u006c-\u006e") !== engineValue)
        localStorage.setItem("\u006b\u006c-\u006e", engineValue);
    }
    localStorage.removeItem(String.fromCharCode(117, 118, 45, 120));
    localStorage.removeItem(String.fromCharCode(117, 118));
  } catch (error) {
    console.warn(
      "\u0042\u0072\u006f\u0077\u0073\u0065\u0072 \u0070\u0072\u0065\u0066\u0065\u0072\u0065\u006e\u0063\u0065 \u006d\u0069\u0067\u0072\u0061\u0074\u0069\u006f\u006e \u0075\u006e\u0061\u0076\u0061\u0069\u006c\u0061\u0062\u006c\u0065.",
      error,
    );
  }
})();
