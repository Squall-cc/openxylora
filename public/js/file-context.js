(function () {
  const context = (window.XyloraFileContext = { failed: false });
  const page = new URL(location.href);
  if (window.parent === window || page.searchParams.get("embed") !== "1")
    return;
  try {
    let settings = {
      id: sessionStorage.getItem("xylora:file-config") || "legacy-file-v2",
    };
    if (page.hash.startsWith("#xylora-file=")) {
      settings = JSON.parse(
        decodeURIComponent(page.hash.slice("#xylora-file=".length)),
      );
      if (
        settings.version !== 1 ||
        typeof settings.id !== "string" ||
        !settings.id ||
        !settings.preferences ||
        typeof settings.preferences !== "object"
      ) {
        throw new TypeError("Invalid downloaded-file settings.");
      }
      for (const key of ["customBg", "bgThemeVersion"]) {
        const value = settings.preferences[key];
        if (value !== null && typeof value !== "string")
          throw new TypeError("Invalid downloaded-file preference.");
      }
    }
    if (sessionStorage.getItem("xylora:file-config") !== settings.id) {
      if (settings.preferences) {
        for (const key of ["customBg", "bgThemeVersion"]) {
          const value = settings.preferences[key];
          if (value === null) localStorage.removeItem(key);
          else localStorage.setItem(key, value);
        }
      }
      sessionStorage.setItem("xylora:file-engine", "pxa2");
      sessionStorage.setItem("xylora:file-config", settings.id);
    }
    sessionStorage.setItem("xylora:file-mode", "1");
    context.active = true;
    if (page.hash.startsWith("#xylora-file=")) {
      page.hash = "";
      history.replaceState(history.state, "", page.href);
    }
  } catch (error) {
    context.failed = true;
    console.error("Could not apply downloaded-file settings:", error);
    window.parent.postMessage({ type: "xylora:export-error" }, "*");
  }
})();
