(function () {
  window.XyloraFileExport = function (origin) {
    const entry = new URL("/index.html?embed=1", origin);
    if (!["https:", "http:"].includes(entry.protocol)) {
      throw new Error("Download this file from the live site.");
    }
    entry.searchParams.set("v", "file-2");
    const liveEntry = entry.href;
    entry.hash =
      "xylora-file=" +
      encodeURIComponent(
        JSON.stringify({
          version: 1,
          id: crypto.randomUUID(),
          preferences: {
            customBg: localStorage.getItem("customBg"),
            bgThemeVersion: localStorage.getItem("bgThemeVersion"),
          },
        }),
      );
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <title>Google</title>
  <link rel="icon" href="https://www.google.com/favicon.ico">
  <style>
    html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; background: #080808; color: #eee; font: 14px system-ui, sans-serif; }
    iframe { position: fixed; inset: 0; width: 100%; height: 100%; border: 0; }
    button, a { font: inherit; }
    button { cursor: pointer; }
    #notice { position: fixed; inset: 0; z-index: 2; background: #080808e8; overflow: auto; }
    #notice > div { max-width: 430px; margin: 15vh auto; padding: 24px; line-height: 1.6; }
    #notice a { color: #a9ccff; }
    #notice button { margin-right: 12px; padding: 8px 14px; }
  </style>
</head>
<body>
  <iframe id="site" src="${entry.href}" title="Xylora" referrerpolicy="no-referrer"
    allow="autoplay; fullscreen; picture-in-picture; encrypted-media; clipboard-read; clipboard-write; camera; microphone; display-capture; gamepad; web-share" allowfullscreen></iframe>
  <section id="notice" role="dialog" aria-modal="true" aria-labelledby="heading" hidden>
    <div>
      <h1 id="heading">Unable to connect to Xylora</h1>
      <p>This file opens the full, current Xylora site, including its browser, AI, music, and games. It needs an internet connection.</p>
      <p>If the site does not load, check your connection and try again. If your browser blocks an embedded feature, use the live site instead.</p>
      <p><button id="retry" type="button">Retry</button><button id="close" type="button">Back</button></p>
      <a href="${liveEntry}" target="_blank" rel="noopener noreferrer">Open the live site</a>
    </div>
  </section>
  <script>
    const frame = document.getElementById('site');
    const notice = document.getElementById('notice');
    let timer;
    function showNotice(open) {
      notice.hidden = !open;
      (open ? document.getElementById('retry') : frame).focus();
    }
    function waitForSite() {
      clearTimeout(timer);
      timer = setTimeout(() => showNotice(true), 30000);
    }
    window.addEventListener('message', event => {
      if (event.source !== frame.contentWindow || event.origin !== new URL(frame.src).origin) return;
      if (event.data?.type === 'xylora:export-ready') clearTimeout(timer);
      else if (event.data?.type === 'xylora:export-error') {
        clearTimeout(timer);
        showNotice(true);
      }
    });
    frame.addEventListener('error', () => {
      clearTimeout(timer);
      showNotice(true);
    });
    document.getElementById('close').addEventListener('click', () => showNotice(false));
    document.getElementById('retry').addEventListener('click', () => {
      showNotice(false);
      waitForSite();
      frame.src = frame.src;
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !notice.hidden) showNotice(false);
    });
    waitForSite();
  <\/script>
  <noscript>JavaScript is required. <a href="${liveEntry}">Open Xylora</a>.</noscript>
</body>
</html>`;
  };
})();
