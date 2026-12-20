(function () {
  window.XyloraBrowserCompat = {
    connectionUrl(defaultPath) {
      try {
        const custom = localStorage.getItem("customWisp");
        if (custom && /^wss?:\/\//i.test(custom)) return custom;
      } catch (error) {
        console.warn("Unable to read the custom connection setting:", error);
      }
      return (
        (location.protocol === "https:" ? "wss://" : "ws://") +
        location.host +
        defaultPath
      );
    },
    async createTransport(EpoxyTransport, url) {
      const { cachePublicAssets, recoverWispConnection } =
        await import("/pxa2/public-asset-cache.mjs?v=6&n=20261219-r1");
      return cachePublicAssets(
        recoverWispConnection(new EpoxyTransport({ wisp: url })),
      );
    },
    async removeObsoleteWorkers() {
      for (const worker of await navigator.serviceWorker.getRegistrations()) {
        const path = new URL(worker.scope).pathname;
        if (
          path === "/pxa2/" ||
          path === "/px3/\u0070\u0072\u006f\u0078\u0079/"
        )
          await worker.unregister();
      }
    },
  };
})();
