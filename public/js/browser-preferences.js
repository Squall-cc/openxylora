(function () {
  function isFile() {
    return sessionStorage.getItem("xylora:file-mode") === "1";
  }
  function getEngine() {
    return isFile()
      ? sessionStorage.getItem("xylora:file-engine") || "pxa2"
      : localStorage.getItem("\u0067\u0078");
  }
  function setEngine(value) {
    if (isFile()) {
      sessionStorage.setItem("xylora:file-engine", value);
      return;
    }
    localStorage.setItem("\u0067\u0078", value);
    localStorage.setItem("\u006b\u006c-\u006e", value);
  }
  function fileAppUrl(target) {
    return isFile()
      ? "/pxa2/browser.html?app=embedded#" + encodeURIComponent(target)
      : null;
  }
  window.XyloraBrowserPreferences = {
    setEngine,
    getEngine,
    isFile,
    fileAppUrl,
  };
  try {
    const current = localStorage.getItem("\u0067\u0078");
    if (current === null) {
      const old = localStorage.getItem(String.fromCharCode(117, 118));
      if (old !== null) setEngine(old);
    } else if (localStorage.getItem("\u006b\u006c-\u006e") !== current) {
      localStorage.setItem("\u006b\u006c-\u006e", current);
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
