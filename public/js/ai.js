(() => {
  const STORAGE_KEY = "xylora-ai-chats-v1";
  const $ = (selector) => document.querySelector(selector);
  const historyList = $("#historyList");
  const historySearch = $("#historySearch");
  const messageList = $("#messages");
  const welcome = $("#welcome");
  const chatArea = $(".chat-area");
  const conversation = $("#conversation");
  const prompt = $("#prompt");
  const sendButton = $("#sendButton");
  const setupNotice = $("#setupNotice");
  const mathKeyboard = $("#mathKeyboard");
  const mathToggle = $("#mathToggle");
  const app = $(".ai-app");
  const privacyNote = $(".privacy-note");
  const brand = $(".brand");
  const historyToggle = $("#historyToggle");
  const historyScrim = $("#historyScrim");
  const chatTitle = $("#chatTitle");
  const titleInput = $("#titleInput");
  const chatMeta = $("#chatMeta");
  const modelPicker = $("#modelPicker");
  const composerTray = $("#composerTray");
  const screenThumb = $("#screenThumb");
  const rotatingQuestion = $("#rotatingQuestion");
  const mobileQuery = window.matchMedia("(max-width: 980px)");
  const questions = [
    "How can I solve this problem?",
    "Can you explain this in a simpler way?",
    "Help me brainstorm something new.",
    "What should I try next?",
  ];
  let questionIndex = 0;
  let questionLength = 0;
  let erasingQuestion = false;
  function animateQuestion() {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      rotatingQuestion.textContent = questions[0];
      return;
    }
    if (!document.hidden && !welcome.hidden) {
      const current = questions[questionIndex];
      questionLength += erasingQuestion ? -1 : 1;
      rotatingQuestion.textContent = current.slice(0, questionLength);
      if (questionLength === current.length) {
        erasingQuestion = true;
        setTimeout(animateQuestion, 1900);
        return;
      }
      if (questionLength === 0) {
        erasingQuestion = false;
        questionIndex = (questionIndex + 1) % questions.length;
      }
    }
    setTimeout(
      animateQuestion,
      document.hidden || welcome.hidden ? 1000 : erasingQuestion ? 35 : 75,
    );
  }
  animateQuestion();

  function setHistoryOpen(open) {
    app.classList.toggle("history-closed", !open);
    historyToggle.setAttribute("aria-expanded", String(open));
  }
  historyScrim.addEventListener("click", () => setHistoryOpen(false));
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      mobileQuery.matches &&
      !app.classList.contains("history-closed")
    ) {
      setHistoryOpen(false);
      historyToggle.focus();
    }
  });

  const mathKeys = [
    { label: "≤", value: "≤" },
    { label: "≥", value: "≥" },
    { label: "≠", value: "≠" },
    { label: "≈", value: "≈" },
    { label: "±", value: "±" },
    { label: "∞", value: "∞" },
    { label: "√", value: "√()", caret: -1 },
    { label: "π", value: "π" },
    { label: "∑", value: "∑" },
    { label: "∫", value: "∫" },
    { label: "Δ", value: "Δ" },
    { label: "θ", value: "θ" },
    { label: "x²", value: "x²" },
    { label: "xⁿ", value: "xⁿ" },
    { label: "xₙ", value: "xₙ" },
    { label: "a⁄b", value: "( )⁄( )", caret: -5 },
    { label: "×", value: "×" },
    { label: "÷", value: "÷" },
    { label: "·", value: "·" },
    { label: "∠", value: "∠" },
    { label: "∈", value: "∈" },
    { label: "∉", value: "∉" },
    { label: "∝", value: "∝" },
    { label: "∴", value: "∴" },
  ];

  let chats = loadChats();
  let currentChatId = chats[0]?.id || null;
  let activeController = null;
  let isSending = false;
  let statusAvailable = false;
  let screenStream = null;
  let screenStartedAt = 0;
  let models = [];
  let selectedModel = null;

  const MODEL_LOGOS = [
    [/gpt|openai|\bo[134]\b/i, "openai.svg"],
    [/gemini|gemma|google/i, "gemini.svg"],
    [/deepseek/i, "deepseek.svg"],
    [/qwen|qwq/i, "qwen.png"],
    [/mistral|mixtral|ministral|codestral/i, "mistral.svg"],
  ];

  function modelLogo(id) {
    const entry = models.find((model) => model.id === id);
    const key = `${id || ""} ${entry?.name || ""}`;
    const match = MODEL_LOGOS.find(([pattern]) => pattern.test(key));
    return match ? `/img/ai-models/${match[1]}` : null;
  }

  function logoImage(id, className, doc = document) {
    const src = modelLogo(id);
    if (!src) return null;
    const img = doc.createElement("img");
    img.className = className;
    img.src = src;
    img.alt = "";
    img.decoding = "async";
    img.draggable = false;
    return img;
  }
  function modelInitials(entry) {
    const name = entry?.name || "AI";
    const match = name.match(/\b(OSS|[A-Z])/g);
    return /oss/i.test(name)
      ? "OS"
      : (match?.[0] || name.charAt(0)).toUpperCase();
  }
  const FEATURE_LABELS = {
    search: "Web search",
    read_links: "Read links",
    calculator: "Calculator",
    time: "Current time",
    code: "Code generation",
    preview: "Live HTML preview",
    downloads: "Code downloads",
    image_generation: "Image generation",
    images: "Image analysis",
    screen: "Screen analysis",
  };
  function modelFeatureSummary(entry) {
    return (entry.features || [])
      .map((feature) => FEATURE_LABELS[feature])
      .filter(Boolean)
      .join(" · ");
  }
  function modelCapabilities(entry, className) {
    const group = document.createElement("span");
    group.className = "chips";
    if (!entry) return group;
    const badges = [
      entry.kind === "image"
        ? ["Image", "Creates images from text", true]
        : [
            entry.vision ? "Vision" : "Text",
            entry.vision ? "Understands text and images" : "Text only",
            entry.vision,
          ],
    ];
    for (const [feature, label] of [
      ["search", "Web"],
      ["code", "Code"],
      ["calculator", "Math"],
    ]) {
      if (entry.features?.includes(feature))
        badges.push([label, FEATURE_LABELS[feature], false]);
    }
    for (const [label, title, on] of badges) {
      const badge = document.createElement("span");
      badge.className = `chip ${className}${on ? " on" : ""}`;
      badge.textContent = label;
      badge.title = title;
      group.append(badge);
    }
    return group;
  }
  let pendingUpload = null;
  let preparingUpload = false;
  let preparingScreen = false;
  const screenSnapshots = new Map();
  const uploadInput = $("#uploadInput");
  const uploadButton = $("#uploadButton");
  const uploadPreview = $("#uploadPreview");
  const shareButton = $("#shareButton");
  const screenFeedback = $("#screenFeedback");
  const screenBar = $("#screenBar");
  const solveScreen = $("#solveScreen");
  const expandScreen = $("#expandScreen");
  const popOutScreen = $("#popOutScreen");
  const popOutTop = $("#popOut");
  const embedded = window.parent !== window;
  expandScreen.hidden = !embedded;

  function syncTray() {
    screenThumb.hidden = !(screenStream?.active && selectedModel?.vision);
    composerTray.hidden = uploadPreview.hidden && screenThumb.hidden;
  }

  function setShareLabel(sharing) {
    shareButton.classList.toggle("is-live", sharing);
    shareButton.setAttribute(
      "aria-label",
      sharing ? "Stop sharing screen" : "Share screen",
    );
    shareButton.title = sharing
      ? "Stop sharing"
      : "Choose a screen or tab to share";
    syncTray();
  }
  setShareLabel(false);

  const previewDialog = document.createElement("dialog");
  previewDialog.className = "screen-preview";
  previewDialog.setAttribute("aria-labelledby", "screen-preview-title");
  previewDialog.innerHTML =
    '<h2 id="screen-preview-title">Review your screen</h2><p>This image will be sent to the selected AI provider. While sharing, follow-up questions automatically send a fresh screenshot. Check for private information before sending.</p><img alt="Preview of the screen to send"><div><button type="button" class="preview-cancel">Cancel</button><button type="button" class="preview-send">Send and solve</button></div>';
  document.body.append(previewDialog);
  let pendingScreenImage = null;

  function postToShell(type) {
    if (window.parent !== window)
      window.parent.postMessage({ type }, location.origin);
  }

  brand.addEventListener("click", (event) => {
    try {
      if (
        window.parent !== window &&
        window.parent.document.getElementById("ai-frame")?.contentWindow ===
          window
      ) {
        event.preventDefault();
        postToShell("xylora:ai-home");
      }
    } catch (error) {
      console.warn("Unable to navigate the AI shell:", error);
    }
  });

  function stopScreenSharing() {
    if (!screenStream) return;
    const stream = screenStream;
    screenStream = null;
    stream.getTracks().forEach((track) => track.stop());
    for (const [id, snapshot] of screenSnapshots) {
      if (snapshot.screen) screenSnapshots.delete(id);
    }
    pendingScreenImage = null;
    if (previewDialog.open) previewDialog.close();
    screenBar.hidden = true;
    setShareLabel(false);
    document.body.classList.remove("compact-ai");
    closeAiPip();
    postToShell("xylora:ai-share-stopped");
  }

  shareButton.addEventListener("click", async () => {
    screenFeedback.textContent = "";
    if (screenStream) {
      stopScreenSharing();
      return;
    }
    if (!navigator.mediaDevices?.getDisplayMedia) {
      screenFeedback.textContent =
        "Screen sharing is not available in this browser.";
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const track = stream.getVideoTracks()[0];
      if (!track) {
        stream.getTracks().forEach((item) => item.stop());
        throw new Error("No screen was selected.");
      }
      screenStream = stream;
      screenStartedAt = Date.now();
      track.addEventListener("ended", stopScreenSharing, { once: true });
      screenBar.hidden = false;
      setShareLabel(true);
      postToShell("xylora:ai-share-started");
      if (!(await openAiPip()) && pipHost()) {
        screenFeedback.textContent =
          "Click Pop out to open the floating AI window.";
        popOutScreen.classList.add("attention");
      }
    } catch (error) {
      if (error.name === "NotAllowedError") {
        screenFeedback.textContent =
          "Screen sharing was canceled or blocked by your browser.";
      } else {
        console.error("Unable to share the screen:", error);
        screenFeedback.textContent =
          "Could not start screen sharing. Please try again.";
      }
    }
  });

  function updateModelControls() {
    const vision = selectedModel?.vision === true;
    const locked = isSending || preparingScreen || !models.length;
    modelPicker.classList.toggle("is-locked", locked);
    for (const option of modelPicker.querySelectorAll(".m"))
      option.disabled = locked;
    uploadButton.disabled =
      isSending || preparingUpload || preparingScreen || !vision;
    solveScreen.disabled =
      isSending || preparingUpload || preparingScreen || !vision;
    sendButton.disabled = !isSending && (preparingUpload || preparingScreen);
    solveScreen.title = vision
      ? "Capture and review your screen"
      : "Choose a vision model to solve your screen";
    uploadButton.title = vision
      ? "Attach an image (or paste one with Ctrl+V)"
      : "Choose a vision model to attach an image";
    syncTray();
    updatePipControls();
  }

  function renderModelOptions() {
    for (const node of modelPicker.querySelectorAll(".m, .models-loading"))
      node.remove();
    if (!models.length) {
      const empty = document.createElement("span");
      empty.className = "models-loading";
      empty.textContent = statusAvailable
        ? "No models available"
        : "Models unavailable";
      modelPicker.append(empty);
      return;
    }
    for (const entry of models) {
      const selected = entry.id === selectedModel?.id;
      const option = document.createElement("button");
      option.type = "button";
      option.className = `m${selected ? " on" : ""}`;
      option.dataset.model = entry.id;
      option.setAttribute("role", "option");
      option.setAttribute("aria-selected", String(selected));
      option.tabIndex = selected ? 0 : -1;
      const kind =
        entry.kind === "image"
          ? "Creates images"
          : entry.vision
            ? "Vision"
            : "Text";
      option.title = `${entry.name} · ${kind}${modelFeatureSummary(entry) ? ` · ${modelFeatureSummary(entry)}` : ""}`;
      option.setAttribute(
        "aria-label",
        `${entry.name}, ${entry.kind === "image" ? "image generation" : entry.vision ? "vision" : "text only"}`,
      );
      const logo = logoImage(entry.id, "mlogo");
      if (logo) option.append(logo);
      else {
        const initials = document.createElement("span");
        initials.className = "f";
        initials.setAttribute("aria-hidden", "true");
        initials.textContent = modelInitials(entry);
        option.append(initials);
      }
      const name = document.createElement("span");
      name.className = "nm";
      name.textContent = entry.name;
      option.append(name, modelCapabilities(entry, "model-chip"));
      option.addEventListener("click", () => {
        if (option.disabled) return;
        selectedModel = entry;
        modelChanged();
        modelPicker.querySelector(".m.on")?.focus();
      });
      modelPicker.append(option);
    }
    requestAnimationFrame(() =>
      modelPicker
        .querySelector(".m.on")
        ?.scrollIntoView({ block: "nearest", inline: "nearest" }),
    );
  }

  function modelChanged() {
    screenFeedback.textContent =
      selectedModel?.kind === "image"
        ? "FLUX creates images from text; it cannot read images or your screen."
        : selectedModel?.vision
          ? ""
          : "This model supports text only here. Choose a vision model to send images.";
    renderModelOptions();
    updateModelControls();
  }

  modelPicker.addEventListener("keydown", (event) => {
    if (
      ![
        "ArrowRight",
        "ArrowLeft",
        "ArrowDown",
        "ArrowUp",
        "Home",
        "End",
      ].includes(event.key)
    )
      return;
    const options = [...modelPicker.querySelectorAll(".m")];
    if (!options.length) return;
    event.preventDefault();
    const current = options.indexOf(document.activeElement);
    const forward = event.key === "ArrowRight" || event.key === "ArrowDown";
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? options.length - 1
          : (current + (forward ? 1 : -1) + options.length) % options.length;
    options.forEach((option, index) => {
      option.tabIndex = index === next ? 0 : -1;
    });
    options[next].focus();
  });

  uploadButton.addEventListener("click", () => uploadInput.click());
  uploadPreview.querySelector("button").addEventListener("click", () => {
    pendingUpload = null;
    uploadInput.value = "";
    uploadPreview.hidden = true;
    uploadPreview.querySelector("img").removeAttribute("src");
    syncTray();
  });
  async function attachImageFile(file) {
    screenFeedback.textContent = "";
    if (
      !file?.type?.startsWith("image/") ||
      file.type === "image/svg+xml" ||
      file.size > 25 * 1024 * 1024
    ) {
      showFeedback("Choose a JPEG, PNG, or WebP image smaller than 25 MB.");
      return;
    }
    if (!selectedModel?.vision) {
      showFeedback("Choose a vision model to attach images.");
      return;
    }
    if (preparingUpload || preparingScreen || isSending) return;
    preparingUpload = true;
    screenFeedback.textContent = "Preparing image…";
    updateModelControls();
    let objectUrl;
    try {
      objectUrl = URL.createObjectURL(file);
      const picture = new Image();
      picture.src = objectUrl;
      await picture.decode();
      let scale = Math.min(
        1,
        1280 / picture.naturalWidth,
        960 / picture.naturalHeight,
      );
      const canvas = document.createElement("canvas");
      for (let attempt = 0; attempt < 4; attempt++) {
        canvas.width = Math.max(1, Math.round(picture.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(picture.naturalHeight * scale));
        const context = canvas.getContext("2d");
        if (!context)
          throw new Error("The browser could not prepare the image.");
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(picture, 0, 0, canvas.width, canvas.height);
        const image = canvas.toDataURL("image/jpeg", 0.72);
        if (image.length <= 1_200_000) {
          pendingUpload = image;
          uploadPreview.querySelector("img").src = image;
          uploadPreview.hidden = false;
          uploadPreview.classList.remove("is-new");
          void uploadPreview.offsetWidth;
          uploadPreview.classList.add("is-new");
          syncTray();
          screenFeedback.textContent = "";
          prompt.focus();
          return;
        }
        scale *= 0.75;
      }
      throw new Error("This image is too large to send.");
    } catch (error) {
      showFeedback(error.message || "Could not read this image.");
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      uploadInput.value = "";
      preparingUpload = false;
      updateModelControls();
    }
  }
  uploadInput.addEventListener("change", () =>
    attachImageFile(uploadInput.files?.[0]),
  );
  const clipboardImage = (list) =>
    [...(list || [])]
      .find((item) => item.kind === "file" && item.type.startsWith("image/"))
      ?.getAsFile() || null;
  document.addEventListener("paste", (event) => {
    const file = clipboardImage(event.clipboardData?.items);
    if (!file) return;
    event.preventDefault();
    attachImageFile(file);
  });
  const composerEl = $("#composer");
  composerEl.addEventListener("dragover", (event) => {
    if (![...(event.dataTransfer?.types || [])].includes("Files")) return;
    event.preventDefault();
    composerEl.classList.add("is-dropping");
  });
  composerEl.addEventListener("dragleave", (event) => {
    if (!composerEl.contains(event.relatedTarget))
      composerEl.classList.remove("is-dropping");
  });
  composerEl.addEventListener("drop", (event) => {
    composerEl.classList.remove("is-dropping");
    const file = [...(event.dataTransfer?.files || [])].find((entry) =>
      entry.type.startsWith("image/"),
    );
    if (!file) return;
    event.preventDefault();
    attachImageFile(file);
  });

  async function captureScreen() {
    if (!screenStream?.active) throw new Error("Screen sharing has ended.");
    const stream = screenStream;
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    let timer;
    try {
      await Promise.race([
        video.play(),
        new Promise((_, reject) => {
          timer = setTimeout(
            () =>
              reject(
                new Error(
                  "The shared screen did not become ready. Please try again.",
                ),
              ),
            8000,
          );
        }),
      ]);
      if (screenStream !== stream || !stream.active)
        throw new Error(
          "Screen sharing ended before the capture could be sent.",
        );
      if (!video.videoWidth || !video.videoHeight)
        throw new Error("The shared screen is not ready yet.");
      let scale = Math.min(1, 1280 / video.videoWidth, 960 / video.videoHeight);
      const canvas = document.createElement("canvas");
      for (let attempt = 0; attempt < 4; attempt++) {
        canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
        canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
        const context = canvas.getContext("2d");
        if (!context)
          throw new Error("The browser could not capture the shared screen.");
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const image = canvas.toDataURL("image/jpeg", 0.72);
        if (image.length <= 1_200_000) return image;
        scale *= 0.75;
      }
      throw new Error("The shared screen is too large to send.");
    } finally {
      clearTimeout(timer);
      video.srcObject = null;
    }
  }

  solveScreen.addEventListener("click", async () => {
    if (isSending) return;
    screenFeedback.textContent = "";
    solveScreen.disabled = true;
    try {
      pendingScreenImage = await captureScreen();
      if (!screenStream?.active) throw new Error("Screen sharing has ended.");
      previewDialog.querySelector("img").src = pendingScreenImage;
      previewDialog.showModal();
    } catch (error) {
      screenFeedback.textContent =
        error.message || "Could not capture the shared screen.";
    } finally {
      updateModelControls();
    }
  });
  previewDialog
    .querySelector(".preview-cancel")
    .addEventListener("click", () => previewDialog.close());
  previewDialog.addEventListener("close", () => {
    pendingScreenImage = null;
    previewDialog.querySelector("img").removeAttribute("src");
  });
  previewDialog.querySelector(".preview-send").addEventListener("click", () => {
    if (!pendingScreenImage || !screenStream?.active) return;
    const image = pendingScreenImage;
    previewDialog.close();
    void sendMessage({
      text: "Please solve the problem shown on my screen. Explain your answer clearly.",
      image,
      fromScreen: true,
    });
  });
  expandScreen.addEventListener("click", () => postToShell("xylora:ai-expand"));
  $("#stopScreen").addEventListener("click", stopScreenSharing);

  const pipIcons = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-8 8M10 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4"/></svg>',
    close:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    finder:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="2.5"/></svg>',
    send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>',
    stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>',
  };
  const pip = {
    win: null,
    el: null,
    timer: 0,
    painted: [],
    streamLength: 0,
    renderer: null,
    image: null,
    queued: false,
  };

  function pipHost() {
    try {
      const host = window.top;
      return host.documentPictureInPicture ? host : null;
    } catch {
      return null;
    }
  }

  popOutScreen.title =
    "Open a floating AI window that stays on top of other tabs";
  popOutScreen.hidden = !pipHost();
  popOutTop.hidden = !pipHost();
  for (const button of [popOutScreen, popOutTop]) {
    button.addEventListener("click", () => {
      popOutScreen.classList.remove("attention");
      screenFeedback.textContent = "";
      void openAiPip();
    });
  }

  function buildPipDocument(doc) {
    doc.title = "Xylora AI";
    for (const href of [
      "/css/xy-theme.css?v=1",
      "/css/ai-pip.css?v=9",
      document.querySelector('link[href*="katex"]')?.href,
    ].filter(Boolean)) {
      const link = doc.createElement("link");
      link.rel = "stylesheet";
      link.href = new URL(href, location.href).href;
      link.addEventListener("load", () => {
        const log = doc.querySelector(".pip-log");
        if (log) log.scrollTop = log.scrollHeight;
      });
      doc.head.append(link);
    }
    doc.body.className = "pip-body";
    window.xyTheme?.attach(doc);
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || "");
    doc.body.innerHTML = `
      <main class="pip-shell">
        <header class="pip-head">
          <div class="pip-title">
            <b class="pip-wordmark">xy<em>lora</em> ai</b>
            <div class="pip-meta-line"><span class="pip-live" aria-hidden="true"></span><span class="pip-timer">00:00</span><span class="pip-model-logo" aria-hidden="true"></span><small class="pip-sub"></small></div>
          </div>
          <div class="pip-head-actions">
            <button type="button" class="pip-icon pip-back" aria-label="Back to full chat" title="Back to full chat">${pipIcons.back}</button>
            <button type="button" class="pip-icon pip-close" aria-label="Close floating window" title="Close floating window">${pipIcons.close}</button>
          </div>
        </header>
        <section class="pip-log" aria-live="polite" aria-label="Conversation">
          <div class="pip-empty">
            <div class="pip-finder" aria-hidden="true"><i></i><i></i><i></i><i></i><span class="pip-finder-line"></span><span class="pip-finder-lines"><b></b><b></b><b></b></span></div>
            <h1>Point it at a question</h1>
            <p>Switch to the tab you're stuck on, then press <b>Solve this tab</b>. You'll see the capture before anything is sent.</p>
          </div>
          <div class="pip-messages"></div>
        </section>
        <div class="pip-review" hidden role="dialog" aria-modal="true" aria-labelledby="pip-review-title">
          <div class="pip-review-card">
            <div class="pip-review-head"><h2 id="pip-review-title">Review capture</h2><span>Only you can see this</span></div>
            <div class="pip-review-frame"><img alt="Preview of the screen to send"><i></i><i></i><i></i><i></i></div>
            <p>This image is sent to the selected AI provider. Check it for passwords or anything private.</p>
            <div class="pip-review-actions"><button type="button" class="pip-cancel">Cancel</button><button type="button" class="pip-confirm">Send &amp; solve <kbd>↵</kbd></button></div>
          </div>
        </div>
        <footer class="pip-foot">
          <button type="button" class="pip-solve">${pipIcons.finder}<span class="pip-solve-label">Solve this tab</span><span class="pip-keys" aria-hidden="true"><kbd>${mac ? "⌥" : "Alt"}</kbd><kbd>S</kbd></span></button>
          <form class="pip-ask">
            <input type="text" maxlength="4000" placeholder="Ask a follow-up" aria-label="Ask a follow-up" autocomplete="off">
            <button type="submit" class="pip-send" aria-label="Send follow-up">${pipIcons.send}</button>
          </form>
          <div class="pip-meta"><p class="pip-status" role="status"></p><button type="button" class="pip-stop-share">${pipIcons.stop}Stop sharing</button></div>
        </footer>
      </main>`;
    const q = (selector) => doc.querySelector(selector);
    return {
      sub: q(".pip-sub"),
      log: q(".pip-log"),
      empty: q(".pip-empty"),
      messages: q(".pip-messages"),
      review: q(".pip-review"),
      reviewImage: q(".pip-review img"),
      confirm: q(".pip-confirm"),
      cancel: q(".pip-cancel"),
      solve: q(".pip-solve"),
      solveLabel: q(".pip-solve-label"),
      form: q(".pip-ask"),
      input: q(".pip-ask input"),
      send: q(".pip-send"),
      status: q(".pip-status"),
      back: q(".pip-back"),
      close: q(".pip-close"),
      stopShare: q(".pip-stop-share"),
      timer: q(".pip-timer"),
      modelLogo: q(".pip-model-logo"),
    };
  }

  function showFeedback(text) {
    screenFeedback.textContent = text;
    if (pip.el) pip.el.status.textContent = text;
  }

  async function makeThumb(source) {
    const picture = new Image();
    picture.src = source;
    await picture.decode();
    const scale = Math.min(
      1,
      480 / picture.naturalWidth,
      360 / picture.naturalHeight,
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(picture.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(picture.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable");
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.7);
  }

  const imageViewer = document.createElement("dialog");
  imageViewer.className = "image-viewer";
  imageViewer.innerHTML =
    '<img alt="Attached image"><button type="button" aria-label="Close image">×</button>';
  document.body.append(imageViewer);
  imageViewer.addEventListener("click", () => imageViewer.close());
  function openImageViewer(src) {
    imageViewer.querySelector("img").src = src;
    if (!imageViewer.open) imageViewer.showModal();
  }

  function makeImageGenerationState(doc = document) {
    const state = doc.createElement("div");
    state.className = "image-generation";
    state.setAttribute("role", "status");
    state.setAttribute("aria-live", "polite");
    state.innerHTML =
      '<div class="image-generation-art" aria-hidden="true"><span class="image-generation-orbit"></span><svg viewBox="0 0 24 24" fill="none"><path d="M12 3.5 13.8 9l5.7 2-5.7 2L12 18.5 10.2 13l-5.7-2 5.7-2L12 3.5Z"/><path d="m18.5 16 .7 2.1 2.1.7-2.1.7-.7 2.1-.7-2.1-2.1-.7 2.1-.7.7-2.1Z"/></svg></div><div class="image-generation-meta"><span class="image-generation-label"><i></i> GENERATING</span><strong>Creating your image</strong><small>Good things take a moment.</small></div>';
    return state;
  }

  function makeGeneratedImage(message, doc = document) {
    const source = message.preview || message.thumb;
    const previewOnly = !message.preview;
    const card = doc.createElement("div");
    card.className = "generated-image";
    const imageButton = doc.createElement("button");
    imageButton.type = "button";
    imageButton.className = "generated-image-view";
    imageButton.setAttribute("aria-label", "View generated image");
    const picture = doc.createElement("img");
    picture.src = source;
    picture.alt = "Generated image";
    picture.decoding = "async";
    imageButton.append(picture);
    imageButton.addEventListener("click", () => {
      openImageViewer(source);
      if (doc !== document) postToShell("xylora:ai-expand");
    });

    const actions = doc.createElement("div");
    actions.className = "generated-image-actions";
    const copy = doc.createElement("button");
    copy.type = "button";
    copy.className = "generated-image-action";
    copy.setAttribute(
      "aria-label",
      previewOnly ? "Copy image preview" : "Copy image",
    );
    copy.title = previewOnly ? "Copy preview" : "Copy image";
    copy.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h1"/></svg>';
    const download = doc.createElement("a");
    download.className = "generated-image-action";
    download.href = source;
    download.download = previewOnly
      ? "xylora-flux-preview.jpg"
      : "xylora-flux.jpg";
    download.setAttribute(
      "aria-label",
      previewOnly ? "Download image preview" : "Download image",
    );
    download.title = previewOnly ? "Download preview" : "Download image";
    download.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4v10m-4-4 4 4 4-4M5 16v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2"/></svg>';
    const status = doc.createElement("span");
    status.className = "generated-image-status";
    status.setAttribute("role", "status");
    copy.addEventListener("click", async () => {
      copy.disabled = true;
      try {
        const view = doc.defaultView;
        if (!view?.navigator.clipboard?.write || !view.ClipboardItem)
          throw new Error("Image clipboard access is unavailable.");
        const png = (async () => {
          const picture = new view.Image();
          picture.src = source;
          await picture.decode();
          if (!picture.naturalWidth || !picture.naturalHeight)
            throw new Error("The image could not be decoded.");
          const canvas = doc.createElement("canvas");
          canvas.width = picture.naturalWidth;
          canvas.height = picture.naturalHeight;
          const context = canvas.getContext("2d");
          if (!context) throw new Error("The image could not be prepared.");
          context.drawImage(picture, 0, 0);
          return new Promise((resolve, reject) =>
            canvas.toBlob(
              (value) =>
                value
                  ? resolve(value)
                  : reject(new Error("The image could not be prepared.")),
              "image/png",
            ),
          );
        })();
        const write = Promise.resolve().then(() =>
          view.navigator.clipboard.write([
            new view.ClipboardItem({ "image/png": png }),
          ]),
        );
        await Promise.all([png, write]);
        status.textContent = previewOnly ? "Preview copied" : "Copied";
      } catch (error) {
        console.warn("Unable to copy the generated image:", error);
        status.textContent = "Could not copy image";
      } finally {
        copy.disabled = false;
      }
    });
    actions.append(copy, download);
    card.append(imageButton, actions, status);
    return card;
  }

  function closePipReview() {
    if (!pip.el) return;
    pip.image = null;
    pip.el.review.hidden = true;
    pip.el.reviewImage.removeAttribute("src");
    updatePipControls();
  }

  function updatePipControls() {
    if (!pip.el) return;
    const vision = selectedModel?.vision === true;
    const sharing = Boolean(screenStream?.active);
    pip.el.sub.textContent = `${sharing ? (selectedModel?.vision ? "Screenshot sent with each question · " : "Screen not sent to this model · ") : "Not sharing · "}${selectedModel?.name || "No model"}`;
    if (pip.el.modelLogo.dataset.model !== (selectedModel?.id || "")) {
      pip.el.modelLogo.dataset.model = selectedModel?.id || "";
      const logo = logoImage(selectedModel?.id, "", pip.win.document);
      pip.el.modelLogo.replaceChildren(...(logo ? [logo] : []));
      pip.el.modelLogo.hidden = !logo;
    }
    pip.el.solve.disabled =
      isSending ||
      preparingScreen ||
      !vision ||
      !sharing ||
      !pip.el.review.hidden;
    pip.el.solve.classList.toggle("busy", isSending);
    pip.el.solveLabel.textContent = isSending ? "Solving…" : "Solve this tab";
    pip.el.solve.title = !vision
      ? "Choose a vision model to solve your screen"
      : sharing
        ? "Capture and review this tab"
        : "Start screen sharing first";
    pip.el.send.innerHTML = isSending ? pipIcons.stop : pipIcons.send;
    pip.el.send.disabled = preparingScreen;
    pip.el.send.setAttribute(
      "aria-label",
      isSending ? "Stop response" : "Send follow-up",
    );
    pip.el.stopShare.hidden = !sharing;
    pip.win.document.body.classList.toggle("not-sharing", !sharing);
    pip.win.document.body.classList.toggle("is-sending", isSending);
  }

  function paintPip() {
    pip.queued = false;
    if (!pip.el) return;
    updatePipControls();
    const messages = currentChat()?.messages || [];
    pip.el.empty.hidden = messages.length > 0;
    const list = pip.el.messages;
    const follow =
      pip.el.log.scrollHeight - pip.el.log.scrollTop - pip.el.log.clientHeight <
      90;
    const stale =
      list.children.length !== pip.painted.length ||
      pip.painted.some((message, index) => messages[index] !== message);
    if (stale) {
      list.replaceChildren();
      pip.painted = [];
    }
    let added = false;
    messages.forEach((message, index) => {
      let row = list.children[index];
      const last = index === messages.length - 1;
      if (!row || pip.painted[index] !== message) {
        row = pip.win.document.createElement("article");
        row.className = `pip-msg ${message.role}`;
        row.style.setProperty("--i", String(Math.min(index, 6)));
        const body = pip.win.document.createElement("div");
        body.className = "pip-bubble";
        row.append(body);
        list.append(row);
        pip.painted[index] = message;
        row.dataset.state = "";
        added = true;
        if (last) {
          pip.streamLength = 0;
          pip.renderer = null;
        }
      }
      const body = row.firstChild;
      row.classList.toggle("error", Boolean(message.error));
      if (message.thinking) {
        const status = message.status || "Reading your screen";
        const state = message.generatingImage
          ? "generating-image"
          : `thinking:${status}`;
        if (row.dataset.state !== state) {
          row.dataset.state = state;
          body.replaceChildren(
            message.generatingImage
              ? makeImageGenerationState(pip.win.document)
              : makeThinking(status),
          );
        }
        return;
      }
      if (message.role !== "assistant" || message.error || message.generated) {
        const label = message.hasImage
          ? `${message.text}\u0000img${message.thumb || message.preview ? 1 : 0}`
          : message.text;
        if (row.dataset.state !== `text:${label}`) {
          row.dataset.state = `text:${label}`;
          body.textContent = message.text;
          if (message.hasImage && (message.thumb || message.preview)) {
            if (message.generated)
              body.prepend(makeGeneratedImage(message, pip.win.document));
            else {
              const picture = pip.win.document.createElement("img");
              picture.className = "pip-message-image";
              picture.alt = "Attached image";
              picture.src = message.thumb || message.preview;
              body.prepend(picture);
            }
          } else if (message.hasImage) {
            const tag = pip.win.document.createElement("span");
            tag.className = "pip-attach";
            tag.innerHTML = `${pipIcons.finder}Screen capture`;
            body.append(tag);
          }
        }
        return;
      }
      if (!last || !isSending) {
        if (row.dataset.state !== `final:${message.text.length}`) {
          row.dataset.state = `final:${message.text.length}`;
          body.replaceChildren();
          createAssistantRenderer(body, false, { plainCode: true }).write(
            message.text,
            true,
          );
        }
        return;
      }
      if (
        row.dataset.state !== "stream" ||
        message.text.length < pip.streamLength
      ) {
        row.dataset.state = "stream";
        body.replaceChildren();
        pip.streamLength = 0;
        pip.renderer = createAssistantRenderer(body, true, { plainCode: true });
      }
      pip.renderer.write(message.text.slice(pip.streamLength));
      pip.streamLength = message.text.length;
    });
    if (follow || stale || added)
      pip.el.log.scrollTop = pip.el.log.scrollHeight;
  }

  function syncPip() {
    if (!pip.win || pip.queued) return;
    pip.queued = true;
    pip.win.requestAnimationFrame(paintPip);
  }

  function closeAiPip() {
    const win = pip.win;
    if (!win) return;
    try {
      win.clearInterval(pip.timer);
    } catch {}
    pip.win = null;
    pip.el = null;
    pip.painted = [];
    pip.image = null;
    window.xyTheme?.detach(win.document);
    try {
      win.close();
    } catch {}
    document.body.classList.remove("pip-open");
    postToShell("xylora:ai-pip-closed");
  }

  async function openAiPip() {
    if (pip.win) {
      pip.win.focus();
      return true;
    }
    const host = pipHost();
    if (!host) return false;
    let win;
    try {
      win = await host.documentPictureInPicture.requestWindow({
        width: 380,
        height: 580,
      });
    } catch (error) {
      console.warn("Unable to open the floating AI window:", error);
      return false;
    }
    pip.win = win;
    pip.el = buildPipDocument(win.document);
    pip.painted = [];
    document.body.classList.add("pip-open");
    postToShell("xylora:ai-pip-opened");
    const el = pip.el;

    el.solve.addEventListener("click", async () => {
      if (isSending || !screenStream?.active) return;
      el.status.textContent = "";
      el.solve.disabled = true;
      el.solve.classList.add("capturing");
      try {
        const image = await captureScreen();
        if (!screenStream?.active || pip.el !== el) return;
        pip.image = image;
        el.reviewImage.src = image;
        el.review.hidden = false;
        el.confirm.focus();
      } catch (error) {
        el.status.textContent =
          error.message || "Could not capture the shared screen.";
      } finally {
        el.solve.classList.remove("capturing");
        updatePipControls();
      }
    });
    el.cancel.addEventListener("click", closePipReview);
    el.confirm.addEventListener("click", () => {
      const image = pip.image;
      if (!image || !screenStream?.active) return;
      closePipReview();
      void sendMessage({
        text: "Please solve the problem shown on my screen. Explain your answer clearly.",
        image,
        fromScreen: true,
        useUpload: false,
      });
    });
    win.document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !el.review.hidden) closePipReview();
      if (event.altKey && event.code === "KeyS" && !el.solve.disabled) {
        event.preventDefault();
        el.solve.click();
      }
      if (
        event.key === "Enter" &&
        !el.review.hidden &&
        event.target === win.document.body
      )
        el.confirm.click();
    });
    const tick = () => {
      if (pip.el !== el) return;
      const seconds = screenStartedAt
        ? Math.max(0, Math.floor((Date.now() - screenStartedAt) / 1000))
        : 0;
      const pad = (n) => String(n).padStart(2, "0");
      el.timer.textContent =
        seconds >= 3600
          ? `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`
          : `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
    };
    tick();
    pip.timer = win.setInterval(tick, 1000);
    el.form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (isSending) {
        stopSending();
        return;
      }
      const text = el.input.value.trim();
      if (!text) return;
      el.status.textContent = "";
      void sendMessage({
        text,
        useUpload: false,
        onStarted: () => {
          if (el.input.value.trim() === text) el.input.value = "";
        },
      });
    });
    el.back.addEventListener("click", () => {
      closeAiPip();
      postToShell("xylora:ai-expand");
      try {
        window.top.focus();
      } catch {}
    });
    el.close.addEventListener("click", closeAiPip);
    el.stopShare.addEventListener("click", stopScreenSharing);
    win.addEventListener(
      "pagehide",
      () => {
        if (pip.win === win) closeAiPip();
      },
      { once: true },
    );
    paintPip();
    el.log.scrollTop = el.log.scrollHeight;
    return true;
  }
  window.addEventListener("message", (event) => {
    if (event.origin !== location.origin || event.source !== window.parent)
      return;
    if (event.data?.type === "xylora:ai-expanded") {
      document.body.classList.toggle(
        "compact-ai",
        event.data.expanded === false,
      );
    } else if (
      event.data?.type === "xylora:ai-dock" &&
      typeof event.data.open === "boolean"
    ) {
      document.body.classList.toggle("shell-dock-open", event.data.open);
    }
  });
  conversation.addEventListener(
    "pointermove",
    (event) => {
      const box = conversation.getBoundingClientRect();
      conversation.style.setProperty("--mx", `${event.clientX - box.left}px`);
      conversation.style.setProperty(
        "--my",
        `${event.clientY - box.top + conversation.scrollTop}px`,
      );
    },
    { passive: true },
  );
  window.addEventListener("pagehide", () => {
    stopScreenSharing();
    closeAiPip();
  });

  function loadChats() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(value)) return [];
      return value
        .filter(
          (chat) =>
            chat && typeof chat.id === "string" && Array.isArray(chat.messages),
        )
        .map((chat) => ({
          id: chat.id,
          title:
            typeof chat.title === "string"
              ? chat.title.slice(0, 80)
              : "New chat",
          updatedAt: Number(chat.updatedAt) || Date.now(),
          messages: chat.messages
            .filter(
              (message) =>
                message &&
                ["user", "assistant"].includes(message.role) &&
                typeof message.text === "string",
            )
            .map((message) => ({
              role: message.role,
              text:
                message.thinking && !message.text
                  ? "The response ended before any text arrived. Please try again."
                  : message.text.slice(0, 160000),
              error: Boolean(
                message.error || (message.thinking && !message.text),
              ),
              ...(typeof message.notice === "string"
                ? { notice: message.notice.slice(0, 200) }
                : {}),
              hasImage: Boolean(message.hasImage),
              generated: Boolean(message.generated),
              ...(typeof message.thumb === "string" &&
              message.thumb.startsWith("data:image/jpeg;base64,") &&
              message.thumb.length < 200_000
                ? { thumb: message.thumb }
                : {}),
              ...(typeof message.model === "string"
                ? { model: message.model.slice(0, 80) }
                : {}),
            }))
            .slice(-80),
        }))
        .sort((a, b) => b.updatedAt - a.updatedAt);
    } catch (error) {
      console.warn("Unable to load saved AI chats:", error);
      return [];
    }
  }

  function saveChats() {
    try {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(chats, (key, value) =>
            key === "preview" ? undefined : value,
          ),
        );
      } catch {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(chats, (key, value) =>
            key === "preview" || key === "thumb" ? undefined : value,
          ),
        );
      }
    } catch (error) {
      console.error("Unable to save AI chat history:", error);
      setupNotice.hidden = false;
      setupNotice.querySelector("b").textContent = "Chat not saved";
      setupNotice.querySelector("span:not(.notice-dot)").textContent =
        "This browser is out of storage. Clear space and try again.";
    }
  }

  function currentChat() {
    return chats.find((chat) => chat.id === currentChatId) || null;
  }

  function createChat() {
    stopSending();
    const chat = {
      id: crypto.randomUUID(),
      title: "New chat",
      updatedAt: Date.now(),
      messages: [],
    };
    chats.unshift(chat);
    currentChatId = chat.id;
    saveChats();
    render();
    prompt.focus();
  }

  function switchChat(id) {
    if (!chats.some((chat) => chat.id === id)) return;
    stopSending();
    currentChatId = id;
    if (mobileQuery.matches) setHistoryOpen(false);
    render();
  }

  function removeChat(id) {
    stopSending();
    screenSnapshots.delete(id);
    chats = chats.filter((chat) => chat.id !== id);
    if (currentChatId === id) currentChatId = chats[0]?.id || null;
    saveChats();
    render();
  }

  function renderHistory() {
    historyList.replaceChildren();
    if (!chats.length) {
      const empty = document.createElement("div");
      empty.className = "history-empty";
      empty.textContent = "Your conversations will show up here.";
      historyList.append(empty);
      return;
    }
    const query = historySearch.value.trim().toLowerCase();
    const visible = query
      ? chats.filter(
          (chat) =>
            (chat.title || "").toLowerCase().includes(query) ||
            chat.messages.some((message) =>
              message.text.toLowerCase().includes(query),
            ),
        )
      : chats;
    if (!visible.length) {
      const empty = document.createElement("div");
      empty.className = "history-empty";
      empty.textContent = "No chats match that search.";
      historyList.append(empty);
      return;
    }
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const today = startOfDay.getTime();
    const week = today - 6 * 86400000;
    const groups = [
      ["Today", []],
      ["This week", []],
      ["Earlier", []],
    ];
    for (const chat of visible)
      groups[
        chat.updatedAt >= today ? 0 : chat.updatedAt >= week ? 1 : 2
      ][1].push(chat);
    for (const [label, list] of groups) {
      if (!list.length) continue;
      const heading = document.createElement("p");
      heading.className = "group";
      heading.textContent = label;
      historyList.append(heading);
      for (const chat of list) {
        const row = document.createElement("div");
        row.className = `history-item${chat.id === currentChatId ? " active" : ""}`;
        const open = document.createElement("button");
        open.type = "button";
        open.className = "history-open";
        open.textContent = chat.title || "New chat";
        open.title = chat.title || "New chat";
        if (chat.id === currentChatId)
          open.setAttribute("aria-current", "true");
        open.addEventListener("click", () => switchChat(chat.id));
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "history-delete";
        remove.setAttribute("aria-label", `Delete ${chat.title || "chat"}`);
        remove.title = "Delete chat";
        remove.innerHTML =
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M5 7l1 14h12l1-14M9 7V4h6v3"/></svg>';
        remove.addEventListener("click", () => removeChat(chat.id));
        row.append(open, remove);
        historyList.append(row);
      }
    }
  }

  function makeThinking(status = "thinking") {
    const wrap = document.createElement("span");
    wrap.className = "thinking";
    wrap.textContent = `${status} `;
    const dots = document.createElement("span");
    dots.className = "thinking-dots";
    dots.setAttribute("aria-hidden", "true");
    dots.innerHTML = "<i></i><i></i><i></i>";
    wrap.append(dots);
    return wrap;
  }

  const codeIcons = {
    file: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.25 1.75H4.5A1.75 1.75 0 0 0 2.75 3.5v9a1.75 1.75 0 0 0 1.75 1.75h7a1.75 1.75 0 0 0 1.75-1.75V5.75z"/><path d="M9.25 1.75v4h4"/></svg>',
    web: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.25"/><path d="M1.75 8h12.5M8 1.75c1.7 1.75 2.5 3.8 2.5 6.25S9.7 12.5 8 14.25C6.3 12.5 5.5 10.45 5.5 8S6.3 3.5 8 1.75"/></svg>',
    code: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m5.5 4.25-3.75 3.75 3.75 3.75M10.5 4.25l3.75 3.75-3.75 3.75"/></svg>',
    play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.75 3.1v9.8a.6.6 0 0 0 .9.52l8.05-4.9a.6.6 0 0 0 0-1.04L5.65 2.58a.6.6 0 0 0-.9.52"/></svg>',
    copy: '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="5.25" y="5.25" width="8.5" height="8.5" rx="1.75"/><path d="M10.75 5.25V3.5A1.25 1.25 0 0 0 9.5 2.25h-6A1.25 1.25 0 0 0 2.25 3.5v6a1.25 1.25 0 0 0 1.25 1.25h1.75"/></svg>',
    check:
      '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3.25 3.25L13 5"/></svg>',
    download:
      '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.25v8M4.75 7 8 10.25 11.25 7M2.75 13.75h10.5"/></svg>',
    reload:
      '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.25 8A5.25 5.25 0 1 1 11.7 4.3"/><path d="M12.25 1.9v2.85H9.4"/></svg>',
    expand:
      '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.75 2.25h4v4M6.25 13.75h-4v-4M13.75 2.25 9.5 6.5M2.25 13.75 6.5 9.5"/></svg>',
    shrink:
      '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.5 6.5h-4v-4M2.5 9.5h4v4M9.5 6.5l4.25-4.25M6.5 9.5l-4.25 4.25"/></svg>',
    close:
      '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.75 3.75 8.5 8.5M12.25 3.75l-8.5 8.5"/></svg>',
  };
  const codeLanguages = {
    html: ["index.html", "HTML", "text/html"],
    htm: ["index.html", "HTML", "text/html"],
    css: ["styles.css", "CSS", "text/css"],
    js: ["script.js", "JavaScript", "text/javascript"],
    javascript: ["script.js", "JavaScript", "text/javascript"],
    jsx: ["App.jsx", "React", "text/javascript"],
    ts: ["main.ts", "TypeScript", "text/plain"],
    typescript: ["main.ts", "TypeScript", "text/plain"],
    tsx: ["App.tsx", "React", "text/plain"],
    json: ["data.json", "JSON", "application/json"],
    py: ["main.py", "Python", "text/x-python"],
    python: ["main.py", "Python", "text/x-python"],
    java: ["Main.java", "Java", "text/plain"],
    c: ["main.c", "C", "text/plain"],
    cpp: ["main.cpp", "C++", "text/plain"],
    "c++": ["main.cpp", "C++", "text/plain"],
    cs: ["Program.cs", "C#", "text/plain"],
    csharp: ["Program.cs", "C#", "text/plain"],
    go: ["main.go", "Go", "text/plain"],
    rust: ["main.rs", "Rust", "text/plain"],
    rs: ["main.rs", "Rust", "text/plain"],
    rb: ["main.rb", "Ruby", "text/plain"],
    ruby: ["main.rb", "Ruby", "text/plain"],
    php: ["index.php", "PHP", "text/plain"],
    lua: ["main.lua", "Lua", "text/plain"],
    sh: ["script.sh", "Shell", "text/x-sh"],
    bash: ["script.sh", "Shell", "text/x-sh"],
    shell: ["script.sh", "Shell", "text/x-sh"],
    powershell: ["script.ps1", "PowerShell", "text/plain"],
    ps1: ["script.ps1", "PowerShell", "text/plain"],
    bat: ["script.bat", "Batch", "text/plain"],
    sql: ["query.sql", "SQL", "text/plain"],
    md: ["README.md", "Markdown", "text/markdown"],
    markdown: ["README.md", "Markdown", "text/markdown"],
    svg: ["image.svg", "SVG", "image/svg+xml"],
    xml: ["data.xml", "XML", "application/xml"],
    yaml: ["config.yaml", "YAML", "text/plain"],
    yml: ["config.yaml", "YAML", "text/plain"],
    kotlin: ["Main.kt", "Kotlin", "text/plain"],
    swift: ["main.swift", "Swift", "text/plain"],
    dart: ["main.dart", "Dart", "text/plain"],
    vue: ["App.vue", "Vue", "text/plain"],
  };
  const codeCanvas = { el: null, file: null, view: "preview" };

  function describeCode(lang, source) {
    const key = lang.toLowerCase();
    const known = codeLanguages[key];
    if (known)
      return {
        name: known[0],
        label: known[1],
        mime: known[2],
        preview: key === "html" || key === "htm" || key === "svg",
      };
    if (/^\s*(<!doctype html|<html[\s>])/i.test(source))
      return {
        name: "index.html",
        label: "HTML",
        mime: "text/html",
        preview: true,
      };
    const ext = /^[a-z0-9]{1,10}$/.test(key) ? key : "txt";
    return {
      name: ext === "txt" ? "snippet.txt" : `code.${ext}`,
      label: lang ? lang.toUpperCase().slice(0, 14) : "Code",
      mime: "text/plain",
      preview: false,
    };
  }

  function downloadCode(file) {
    const url = URL.createObjectURL(
      new Blob(
        [file.source.endsWith("\n") ? file.source : `${file.source}\n`],
        { type: `${file.mime};charset=utf-8` },
      ),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function copyCode(file, button) {
    navigator.clipboard
      ?.writeText(file.source)
      .then(() => {
        const label = button.querySelector(".code-btn-icon + span");
        const before = label?.textContent;
        button.classList.add("is-done");
        button.querySelector(".code-btn-icon").innerHTML = codeIcons.check;
        if (label) label.textContent = "Copied";
        setTimeout(() => {
          button.classList.remove("is-done");
          button.querySelector(".code-btn-icon").innerHTML = codeIcons.copy;
          if (label) label.textContent = before;
        }, 1600);
      })
      .catch(() => {});
  }

  function codeButton(icon, label, title, onClick, extra = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `code-btn ${extra}`.trim();
    button.title = title;
    button.setAttribute("aria-label", title);
    button.innerHTML = `<span class="code-btn-icon">${codeIcons[icon]}</span>${label ? `<span>${label}</span>` : ""}`;
    button.addEventListener("click", onClick);
    return button;
  }

  function previewBackground() {
    const value = getComputedStyle(document.documentElement)
      .getPropertyValue("--preview-bg")
      .trim();
    return /^[\w\s#%(),./-]+$/.test(value) ? value : "#fff";
  }

  function buildPreviewDocument(file) {
    let doc = file.source;
    if (file.label === "SVG")
      return `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;height:100%;display:grid;place-items:center;background:${previewBackground()}}svg{max-width:100%;max-height:100%}</style>${doc}`;
    const styles = file.siblings.filter(
      (item) =>
        item.label === "CSS" && !doc.includes(item.source.trim().slice(0, 60)),
    );
    const scripts = file.siblings.filter(
      (item) =>
        item.label === "JavaScript" &&
        !doc.includes(item.source.trim().slice(0, 60)),
    );
    const shim =
      "<script>try{window.localStorage.length}catch(e){const m=()=>{const d=new Map;return{get length(){return d.size},key:i=>[...d.keys()][i]??null,getItem:k=>d.has(String(k))?d.get(String(k)):null,setItem:(k,v)=>{d.set(String(k),String(v))},removeItem:k=>{d.delete(String(k))},clear:()=>d.clear()}};try{Object.defineProperty(window,'localStorage',{value:m()});Object.defineProperty(window,'sessionStorage',{value:m()})}catch(e){}}addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a||e.defaultPrevented)return;const h=a.getAttribute('href').trim();e.preventDefault();if(h.startsWith('#')){const t=h.length>1&&(document.getElementById(decodeURIComponent(h.slice(1)))||document.getElementsByName(decodeURIComponent(h.slice(1)))[0]);t?t.scrollIntoView({behavior:'smooth'}):h==='#'||h==='#top'?scrollTo({top:0,behavior:'smooth'}):0}else if(/^https?:\\/\\//i.test(h))open(h,'_blank','noopener')});addEventListener('submit',e=>{if(!e.defaultPrevented)e.preventDefault()});addEventListener('DOMContentLoaded',()=>requestAnimationFrame(()=>requestAnimationFrame(()=>parent.postMessage({xyloraPreview:'ready'},'*'))));</script>";
    const css = styles
      .map((item) => `<style>\n${item.source}\n</style>`)
      .join("\n");
    const js = scripts
      .map(
        (item) =>
          `<script>\n${item.source.replace(/<\/script/gi, "<\\/script")}\n</script>`,
      )
      .join("\n");
    doc = /<head[^>]*>/i.test(doc)
      ? doc.replace(/<head[^>]*>/i, (tag) => `${tag}${shim}${css}`)
      : `${shim}${css}${doc}`;
    if (js)
      doc = /<\/body>/i.test(doc)
        ? doc.replace(/<\/body>/i, `${js}</body>`)
        : `${doc}${js}`;
    return doc;
  }

  function ensureCodeCanvas() {
    if (codeCanvas.el) return codeCanvas.el;
    const el = document.createElement("aside");
    el.className = "code-canvas";
    el.hidden = true;
    el.setAttribute("aria-label", "Code preview");
    el.innerHTML = `
      <header class="code-canvas-bar">
        <div class="code-canvas-file"><span class="code-canvas-icon">${codeIcons.web}</span><span class="code-canvas-name"><b></b><small></small></span></div>
        <div class="code-canvas-tabs" role="tablist" aria-label="View">
          <button type="button" role="tab" data-view="preview">${codeIcons.play}<span>Preview</span></button>
          <button type="button" role="tab" data-view="code">${codeIcons.code}<span>Code</span></button>
        </div>
        <div class="code-canvas-actions"></div>
      </header>
      <div class="code-canvas-stage">
        <iframe title="Live preview" sandbox="allow-scripts allow-forms allow-modals allow-popups allow-pointer-lock" referrerpolicy="no-referrer"></iframe>
        <div class="code-canvas-loading" hidden><span class="thinking-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>Loading preview</span></div>
        <pre class="code-canvas-code" hidden><code></code></pre>
      </div>`;
    const frame = el.querySelector("iframe");
    const loading = el.querySelector(".code-canvas-loading");
    const ready = () => {
      clearTimeout(codeCanvas.loadingTimer);
      loading.hidden = true;
    };
    frame.addEventListener("load", ready);
    window.addEventListener("message", (event) => {
      if (
        event.source === frame.contentWindow &&
        event.data?.xyloraPreview === "ready"
      )
        ready();
    });
    const actions = el.querySelector(".code-canvas-actions");
    actions.append(
      codeButton(
        "reload",
        "",
        "Reload preview",
        () => showCanvasView(codeCanvas.view, true),
        "is-icon js-reload",
      ),
      codeButton(
        "copy",
        "",
        "Copy code",
        (event) => copyCode(codeCanvas.file, event.currentTarget),
        "is-icon",
      ),
      codeButton(
        "download",
        "Download",
        `Download file`,
        () => downloadCode(codeCanvas.file),
        "is-primary",
      ),
      codeButton(
        "expand",
        "",
        "Expand",
        () => {
          const expanded = el.classList.toggle("is-expanded");
          const button = el.querySelector(".js-expand");
          button.querySelector(".code-btn-icon").innerHTML = expanded
            ? codeIcons.shrink
            : codeIcons.expand;
          button.title = expanded ? "Exit full width" : "Expand";
        },
        "is-icon js-expand",
      ),
      codeButton("close", "", "Close preview", closeCodeCanvas, "is-icon"),
    );
    el.querySelectorAll(".code-canvas-tabs button").forEach((button) => {
      button.addEventListener("click", () =>
        showCanvasView(button.dataset.view),
      );
    });
    el.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeCodeCanvas();
    });
    app.append(el);
    codeCanvas.el = el;
    return el;
  }

  function showCanvasView(view, reload = false) {
    const el = codeCanvas.el;
    const file = codeCanvas.file;
    if (!el || !file) return;
    codeCanvas.view = file.preview ? view : "code";
    const frame = el.querySelector("iframe");
    const code = el.querySelector(".code-canvas-code");
    el.querySelectorAll(".code-canvas-tabs button").forEach((button) => {
      const active = button.dataset.view === codeCanvas.view;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
      button.disabled = button.dataset.view === "preview" && !file.preview;
    });
    el.querySelector(".js-reload").hidden = codeCanvas.view !== "preview";
    if (codeCanvas.view !== "preview")
      el.querySelector(".code-canvas-loading").hidden = true;
    frame.hidden = codeCanvas.view !== "preview";
    code.hidden = codeCanvas.view !== "code";
    if (
      codeCanvas.view === "preview" &&
      (reload || frame.dataset.key !== file.key)
    ) {
      frame.dataset.key = file.key;
      const loading = el.querySelector(".code-canvas-loading");
      loading.hidden = false;
      clearTimeout(codeCanvas.loadingTimer);
      codeCanvas.loadingTimer = setTimeout(() => {
        loading.hidden = true;
      }, 8000);
      frame.srcdoc = buildPreviewDocument(file);
    }
    if (codeCanvas.view === "code" && code.dataset.key !== file.key) {
      code.dataset.key = file.key;
      highlightCode(code.firstChild, file.source, file.label);
    }
  }

  function openCodeCanvas(file, view = "preview") {
    const el = ensureCodeCanvas();
    codeCanvas.file = file;
    el.querySelector(".code-canvas-name b").textContent = file.name;
    el.querySelector(".code-canvas-name small").textContent =
      `${file.label} · ${file.lines} line${file.lines === 1 ? "" : "s"}`;
    el.querySelector(".code-canvas-icon").innerHTML = file.preview
      ? codeIcons.web
      : codeIcons.file;
    el.querySelector(".code-canvas-code").scrollTop = 0;
    showCanvasView(view, true);
    if (el.hidden) {
      el.hidden = false;
      requestAnimationFrame(() => {
        app.classList.add("canvas-open");
        el.classList.add("is-open");
      });
    }
  }

  function closeCodeCanvas() {
    const el = codeCanvas.el;
    if (!el || el.hidden) return;
    app.classList.remove("canvas-open");
    el.classList.remove("is-open", "is-expanded");
    el.querySelector(".js-expand .code-btn-icon").innerHTML = codeIcons.expand;
    setTimeout(() => {
      if (el.classList.contains("is-open")) return;
      el.hidden = true;
      el.querySelector("iframe").removeAttribute("srcdoc");
      el.querySelector("iframe").dataset.key = "";
    }, 260);
  }

  const KEYWORDS = new Set(
    "abstract and as async await break case catch class const continue def default del delete do elif else enum except export extends false final finally fn for from func function go if impl import in instanceof interface is let lambda loop match mod mut new nil none not null or package pass private protected pub public raise return self static struct super switch this throw throws trait true try type typeof undefined use val var void where while with yield None True False echo fi then esac local".split(
      " ",
    ),
  );
  const HASH_COMMENTS = new Set([
    "Python",
    "Shell",
    "Ruby",
    "YAML",
    "PowerShell",
  ]);
  function highlightCode(codeEl, source, label) {
    if (!source || source.length > 80000) {
      codeEl.textContent = source;
      return;
    }
    const fragment = document.createDocumentFragment();
    const push = (text, cls) => {
      if (!text) return;
      if (!cls) {
        fragment.append(document.createTextNode(text));
        return;
      }
      const span = document.createElement("span");
      span.className = `tok-${cls}`;
      span.textContent = text;
      fragment.append(span);
    };
    if (["HTML", "SVG", "XML", "Vue"].includes(label)) {
      const pattern =
        /(<!--[\s\S]*?(?:-->|$))|(<\/?)([\w:-]+)|("[^"]*"|'[^']*')|([\w:-]+)(?==)|(\/?>)/g;
      let last = 0;
      let inTag = false;
      for (const match of source.matchAll(pattern)) {
        push(source.slice(last, match.index));
        if (match[1]) push(match[1], "com");
        else if (match[2]) {
          push(match[2], "punc");
          push(match[3], "key");
          inTag = true;
        } else if (match[4]) push(match[4], inTag ? "str" : "");
        else if (match[5]) push(match[5], inTag ? "fn" : "");
        else if (match[6]) {
          push(match[6], inTag ? "punc" : "");
          inTag = false;
        }
        last = match.index + match[0].length;
      }
      push(source.slice(last));
      codeEl.replaceChildren(fragment);
      return;
    }
    const comment = HASH_COMMENTS.has(label)
      ? String.raw`#[^\n]*`
      : label === "SQL" || label === "Lua"
        ? String.raw`--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)`
        : label === "JSON"
          ? "(?!)"
          : String.raw`\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)`;
    const pattern = new RegExp(
      String.raw`(${comment})|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|` +
        "`(?:\\\\.|[^`\\\\])*`" +
        String.raw`)|(\b\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?\b|\b0x[\da-f]+\b)|([A-Za-z_$][\w$]*)(\s*\()?|([{}()[\];,.:<>=+\-*/%!&|^~?@]+)`,
      "gi",
    );
    let last = 0;
    for (const match of source.matchAll(pattern)) {
      push(source.slice(last, match.index));
      if (match[1]) push(match[1], "com");
      else if (match[2]) push(match[2], "str");
      else if (match[3]) push(match[3], "num");
      else if (match[4]) {
        push(match[4], KEYWORDS.has(match[4]) ? "key" : match[5] ? "fn" : "");
        if (match[5]) push(match[5], "");
      } else if (match[6]) push(match[6], "punc");
      last = match.index + match[0].length;
    }
    push(source.slice(last));
    codeEl.replaceChildren(fragment);
  }

  const miniObserver =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              miniObserver.unobserve(entry.target);
              entry.target.loadMini?.();
            }
          },
          { rootMargin: "200px" },
        )
      : null;

  function createCodeCard(lang, { plain = false, live = false } = {}) {
    let source = "";
    if (plain) {
      const pre = document.createElement("pre");
      pre.className = "plain-code";
      const code = document.createElement("code");
      pre.append(code);
      return {
        el: pre,
        append(text) {
          source += text;
          code.textContent = source;
        },
        finish() {
          code.textContent = source.replace(/\n$/, "");
        },
      };
    }
    const card = document.createElement("div");
    card.className = "code-card is-writing";
    const head = document.createElement("div");
    head.className = "code-card-head";
    const icon = document.createElement("span");
    icon.className = "code-card-icon";
    const name = document.createElement("span");
    name.className = "code-card-name";
    const title = document.createElement("b");
    const meta = document.createElement("small");
    name.append(title, meta);
    const actions = document.createElement("div");
    actions.className = "code-card-actions";
    head.append(icon, name, actions);
    const pre = document.createElement("pre");
    pre.className = "code-card-body";
    const code = document.createElement("code");
    pre.append(code);
    card.append(head, pre);

    let info = describeCode(lang, "");
    const paint = (writing) => {
      info = describeCode(lang, source);
      icon.innerHTML = info.preview ? codeIcons.web : codeIcons.code;
      title.textContent = info.name;
      const lines = source ? source.replace(/\n$/, "").split("\n").length : 0;
      meta.textContent = writing
        ? `Writing ${info.label}…`
        : `${info.label} · ${lines} line${lines === 1 ? "" : "s"}`;
      return lines;
    };
    paint(true);

    return {
      el: card,
      append(text) {
        if (!text) return;
        source += text;
        code.append(document.createTextNode(text));
        if (source.length - text.length < 400 || /\n/.test(text)) paint(true);
        pre.scrollTop = pre.scrollHeight;
      },
      finish() {
        source = source.replace(/\n$/, "");
        const lines = paint(false);
        highlightCode(code, source, info.label);
        card.classList.remove("is-writing");
        const body = card.closest(".message-body");
        const used = new Set(
          [...(body?.querySelectorAll(".code-card") || [])]
            .filter((item) => item !== card && item.codeFile)
            .map((item) => item.codeFile.name),
        );
        let fileName = info.name;
        for (let n = 2; used.has(fileName); n++)
          fileName = info.name.replace(/(\.[^.]+)?$/, `-${n}$1`);
        title.textContent = fileName;
        const file = {
          ...info,
          name: fileName,
          source,
          lines,
          key: `${fileName}:${source.length}:${source.slice(0, 40)}`,
          get siblings() {
            return [
              ...(card
                .closest(".message-body")
                ?.querySelectorAll(".code-card") || []),
            ]
              .filter((item) => item !== card && item.codeFile)
              .map((item) => item.codeFile);
          },
        };
        card.codeFile = file;
        card.classList.toggle("is-previewable", info.preview);
        if (info.preview) {
          card.classList.add("is-collapsed");
          const mini = document.createElement("button");
          mini.type = "button";
          mini.className = "code-card-mini";
          mini.setAttribute("aria-label", `Open live preview of ${fileName}`);
          mini.innerHTML =
            '<span class="code-card-mini-label">Live preview</span>';
          mini.loadMini = () => {
            const frame = document.createElement("iframe");
            frame.title = `Preview of ${fileName}`;
            frame.tabIndex = -1;
            frame.setAttribute("sandbox", "allow-scripts");
            frame.setAttribute("referrerpolicy", "no-referrer");
            frame.setAttribute("aria-hidden", "true");
            frame.srcdoc = buildPreviewDocument(file);
            mini.prepend(frame);
          };
          mini.addEventListener("click", () => openCodeCanvas(file, "preview"));
          card.insertBefore(mini, pre);
          if (miniObserver) miniObserver.observe(mini);
          else mini.loadMini();
          actions.append(
            codeButton(
              "play",
              "Preview",
              `Preview ${fileName}`,
              () => openCodeCanvas(file, "preview"),
              "is-primary",
            ),
          );
          actions.append(
            codeButton(
              "code",
              "",
              "Show code",
              (event) => {
                const collapsed = card.classList.toggle("is-collapsed");
                event.currentTarget.title = collapsed
                  ? "Show code"
                  : "Hide code";
                event.currentTarget.classList.toggle("is-active", !collapsed);
              },
              "is-icon",
            ),
          );
        }
        actions.append(
          codeButton(
            "copy",
            "",
            "Copy code",
            (event) => copyCode(file, event.currentTarget),
            "is-icon",
          ),
          codeButton(
            "download",
            info.preview ? "" : "Download",
            `Download ${fileName}`,
            () => downloadCode(file),
            info.preview ? "is-icon" : "",
          ),
        );
        if (
          live &&
          info.preview &&
          source.length > 80 &&
          window.matchMedia("(min-width: 1100px)").matches
        ) {
          openCodeCanvas(file, "preview");
        }
      },
    };
  }

  function createAssistantRenderer(
    body,
    animated = false,
    { plainCode = false, inline = false } = {},
  ) {
    let pending = "";
    let fence = null;
    let trimLead = false;
    let warnedAboutKatex = false;
    let textNode = null;
    let target = body;
    let lineStart = !inline;

    function clearThinking() {
      if (body.querySelector(".thinking")) {
        body.replaceChildren();
        target = body;
      }
    }

    function append(node) {
      clearThinking();
      if (animated) node.classList.add("stream-chunk");
      if (!target.isConnected && target !== body && !body.contains(target))
        target = body;
      target.append(node);
      textNode = null;
    }

    function appendBlock(node) {
      clearThinking();
      target = body;
      if (animated) node.classList.add("stream-chunk");
      body.append(node);
      textNode = null;
    }

    function appendText(text) {
      if (trimLead && text) {
        text = text.replace(/^[ \t]*\n+/, "");
        if (text) trimLead = false;
      }
      if (!text) return;
      if (
        textNode &&
        textNode.parentNode &&
        textNode.parentNode === target.lastChild
      ) {
        textNode.appendData(text);
        return;
      }
      const span = document.createElement("span");
      const nextTextNode = document.createTextNode(text);
      span.append(nextTextNode);
      append(span);
      textNode = nextTextNode;
    }

    function findClose(text, start, close) {
      for (let i = start; i < text.length; i++) {
        if (text.startsWith(close, i)) return i;
        if (text[i] === "\\") i++;
      }
      return -1;
    }

    function findTicks(text, start, count) {
      let at = start;
      while (at < text.length) {
        const found = text.indexOf("`", at);
        if (found < 0) return -1;
        let end = found;
        while (text[end] === "`") end++;
        if (end - found === count) return found;
        at = end;
      }
      return -1;
    }

    function startLine(final) {
      const lineEnd = pending.indexOf("\n");
      const head = lineEnd < 0 ? pending : pending.slice(0, lineEnd);
      if (
        !final &&
        lineEnd < 0 &&
        head.length < 8 &&
        /^[ \t]*(?:[-*•>]|\d{1,3}[.)]?|#{1,6}|[-*_]{1,3})?[ \t]*$/.test(head)
      )
        return false;
      lineStart = false;
      target = body;
      const rule = /^[ \t]*([-*_])(?:[ \t]*\1){2,}[ \t]*$/.exec(head);
      if (rule && (lineEnd >= 0 || final)) {
        appendBlock(document.createElement("hr"));
        pending = lineEnd < 0 ? "" : pending.slice(lineEnd + 1);
        lineStart = true;
        trimLead = true;
        return true;
      }
      const list = /^([ \t]*)([-*•]|\d{1,3}[.)])[ \t]+(?=\S)/.exec(head);
      if (list) {
        const item = document.createElement("span");
        const ordered = /\d/.test(list[2]);
        item.className = `md-li${ordered ? " ol" : ""}${list[1].replace(/\t/g, "  ").length >= 2 ? " nested" : ""}`;
        if (ordered) item.dataset.n = list[2].replace(")", ".");
        appendBlock(item);
        target = item;
        pending = pending.slice(list[0].length);
        return true;
      }
      const heading = /^(#{1,6})[ \t]+(?=\S)/.exec(head);
      if (heading) {
        const item = document.createElement("span");
        item.className = `md-h h${Math.min(heading[1].length, 4)}`;
        appendBlock(item);
        target = item;
        pending = pending.slice(heading[0].length);
        return true;
      }
      const quote = /^[ \t]*>[ \t]?/.exec(head);
      if (quote && lineEnd !== 0) {
        const item = document.createElement("span");
        item.className = "md-q";
        appendBlock(item);
        target = item;
        pending = pending.slice(quote[0].length);
        return true;
      }
      return true;
    }

    return {
      write(text, final = false) {
        pending += text;
        let i = 0;
        while (i < pending.length || (lineStart && pending.length && i === 0)) {
          if (fence) {
            const closing = new RegExp(
              `${fence.lineStart ? "(?:^|\\n)" : "\\n"}[ \\t]*\`{${fence.ticks},}[ \\t]*(?=\\n${final ? "|$" : ""})`,
            ).exec(pending);
            if (closing) {
              fence.card.append(pending.slice(0, closing.index));
              fence.card.finish();
              fence = null;
              let rest = closing.index + closing[0].length;
              if (pending[rest] === "\n") rest++;
              pending = pending.slice(rest);
              trimLead = true;
              lineStart = !inline;
              target = body;
              i = 0;
              continue;
            }
            const lastBreak = pending.lastIndexOf("\n");
            const tail = pending.slice(lastBreak + 1);
            const cut =
              !final &&
              /^[ \t]*`*$/.test(tail) &&
              (lastBreak >= 0 || fence.lineStart)
                ? lastBreak + 1
                : pending.length;
            if (cut > 0) {
              fence.card.append(pending.slice(0, cut));
              fence.lineStart = pending[cut - 1] === "\n";
              pending = pending.slice(cut);
            }
            break;
          }
          if (lineStart && i === 0) {
            if (!startLine(final)) break;
            continue;
          }
          if (pending[i] === "\n") {
            appendText(pending.slice(0, i));
            if (target !== body) target = body;
            else appendText("\n");
            pending = pending.slice(i + 1);
            i = 0;
            lineStart = !inline;
            continue;
          }
          if (pending[i] === "`") {
            let end = i + 1;
            while (pending[end] === "`") end++;
            const count = end - i;
            if (!final && end === pending.length && count < 3) break;
            if (count >= 3) {
              const lineEnd = pending.indexOf("\n", end);
              if (lineEnd < 0 && !final) break;
              const infoString = pending
                .slice(end, lineEnd < 0 ? pending.length : lineEnd)
                .trim();
              if (!infoString.includes("`")) {
                appendText(pending.slice(0, i).replace(/\s+$/, ""));
                const card = createCodeCard(infoString.split(/\s+/)[0] || "", {
                  plain: plainCode,
                  live: animated,
                });
                appendBlock(card.el);
                fence = { ticks: count, card, lineStart: true };
                pending = lineEnd < 0 ? "" : pending.slice(lineEnd + 1);
                i = 0;
                continue;
              }
            }
            const closeAt = findTicks(pending, end, count);
            const inner = closeAt < 0 ? "" : pending.slice(end, closeAt);
            if (closeAt < 0 || inner.includes("\n\n")) {
              if (
                closeAt < 0 &&
                !final &&
                pending.length - i < 512 &&
                !pending.slice(end).includes("\n")
              )
                break;
              i = end;
              continue;
            }
            if (!inner.trim()) {
              i = closeAt + count;
              continue;
            }
            appendText(pending.slice(0, i));
            const code = document.createElement("code");
            code.className = "md-code";
            code.textContent = inner
              .replace(/\n/g, " ")
              .replace(/^ (.*\S.*) $/, "$1");
            append(code);
            pending = pending.slice(closeAt + count);
            i = 0;
            continue;
          }
          if (pending[i] === "\\" && i + 1 === pending.length && !final) break;

          if (pending[i] === "*") {
            if (i + 1 === pending.length && !final) break;
            if (pending[i + 1] === "*") {
              const endBold = pending.indexOf("**", i + 2);
              if (endBold < 0) {
                if (
                  !final &&
                  pending.length - i < 512 &&
                  !pending.slice(i).includes("\n")
                )
                  break;
                i += 2;
                continue;
              }
              const inner = pending.slice(i + 2, endBold);
              if (endBold > i + 2 && !inner.includes("\n")) {
                appendText(pending.slice(0, i));
                const strong = document.createElement("strong");
                createAssistantRenderer(strong, false, { inline: true }).write(
                  inner,
                  true,
                );
                append(strong);
                pending = pending.slice(endBold + 2);
                i = 0;
                continue;
              }
              i += 2;
              continue;
            }
          }

          if (pending[i] === "=") {
            if (i + 1 === pending.length && !final) break;
            if (
              pending[i + 1] === "=" &&
              pending[i + 2] !== "=" &&
              pending[i - 1] !== "="
            ) {
              const endAnswer = pending.indexOf("==", i + 2);
              const lineEnd = pending.indexOf("\n", i + 2);
              if (endAnswer < 0 || (lineEnd >= 0 && lineEnd < endAnswer)) {
                if (
                  endAnswer < 0 &&
                  lineEnd < 0 &&
                  !final &&
                  pending.length - i < 512
                )
                  break;
                if (pending[i + 2] === "\n" || i + 2 === pending.length) {
                  appendText(pending.slice(0, i));
                  pending = pending.slice(i + 2);
                  i = 0;
                  continue;
                }
                i += 2;
                continue;
              }
              const answer = pending.slice(i + 2, endAnswer);
              if (answer.trim() && answer === answer.trim()) {
                appendText(pending.slice(0, i));
                const mark = document.createElement("mark");
                mark.className = "answer";
                createAssistantRenderer(mark, false, { inline: true }).write(
                  answer,
                  true,
                );
                append(mark);
                pending = pending.slice(endAnswer + 2);
                i = 0;
                continue;
              }
              i += 2;
              continue;
            }
          }

          let open = "";
          let close = "";
          let displayMode = false;
          if (pending[i] === "$") {
            if (i + 1 === pending.length && !final) break;
            displayMode = pending[i + 1] === "$";
            open = close = displayMode ? "$$" : "$";
          } else if (
            pending[i] === "\\" &&
            ["(", "["].includes(pending[i + 1])
          ) {
            displayMode = pending[i + 1] === "[";
            open = pending.slice(i, i + 2);
            close = displayMode ? "\\]" : "\\)";
          }

          if (!open) {
            i +=
              pending[i] === "\\" &&
              i + 1 < pending.length &&
              pending[i + 1] !== "\n"
                ? 2
                : 1;
            continue;
          }

          appendText(pending.slice(0, i));
          pending = pending.slice(i);
          i = 0;
          const end = findClose(pending, open.length, close);
          if (end < 0) {
            if (
              !final &&
              pending.length < 512 &&
              (displayMode || !pending.includes("\n"))
            )
              break;
            appendText(open);
            pending = pending.slice(open.length);
            continue;
          }
          if (
            open === "$" &&
            (pending.slice(1, end).includes("`") ||
              pending.slice(1, end).includes("\n") ||
              (/^\d/.test(pending.slice(1)) &&
                /\d/.test(pending[end + 1] || "")))
          ) {
            appendText(open);
            pending = pending.slice(1);
            continue;
          }

          const source = pending.slice(open.length, end);
          if (window.katex) {
            const math = document.createElement(displayMode ? "div" : "span");
            math.className = displayMode ? "md-math display" : "md-math";
            window.katex.render(source.trim(), math, {
              displayMode,
              throwOnError: false,
              trust: false,
              maxExpand: 1000,
              maxSize: 10,
            });
            if (displayMode && target === body) appendBlock(math);
            else append(math);
          } else {
            if (!warnedAboutKatex) {
              console.error("Xylora AI math renderer could not be loaded.");
              warnedAboutKatex = true;
            }
            appendText(pending.slice(0, end + close.length));
          }
          pending = pending.slice(end + close.length);
        }
        appendText(pending.slice(0, i));
        pending = pending.slice(i);
        if (final) {
          if (fence) {
            fence.card.append(pending);
            pending = "";
            fence.card.finish();
            fence = null;
          } else if (pending) {
            appendText(pending);
            pending = "";
          }
        }
      },
    };
  }

  function renderMessages() {
    const chat = currentChat();
    const messages = chat?.messages || [];
    welcome.hidden = messages.length > 0;
    chatArea?.classList.toggle("is-empty", messages.length === 0);
    app.classList.toggle("has-messages", messages.length > 0);
    messageList.replaceChildren();

    for (const message of messages) {
      const row = document.createElement("article");
      const live =
        message.role === "assistant" &&
        (Boolean(message.thinking) ||
          (isSending && message === messages.at(-1)));
      row.className = `message turn ${message.role}${message.error ? " error" : ""}${live ? " live" : ""}`;
      const avatar = document.createElement("span");
      avatar.className = "message-avatar node";
      avatar.setAttribute("aria-hidden", "true");
      row.append(avatar);
      if (message.role === "assistant") {
        const entry = models.find((model) => model.id === message.model);
        const avatarLogo = logoImage(message.model, "model-logo mlogo");
        if (avatarLogo) {
          avatar.classList.add("has-logo");
          avatar.append(avatarLogo);
        } else {
          avatar.textContent = entry ? modelInitials(entry) : "AI";
        }
        const head = document.createElement("div");
        head.className = "message-head";
        const name = document.createElement("b");
        name.textContent = message.error
          ? "Xylora AI"
          : entry?.name ||
            (message.model ? message.model.replace(/^.*\//, "") : "Xylora AI");
        head.append(name);
        if (message.error) {
          const tag = document.createElement("span");
          tag.textContent = "Something went wrong";
          head.append(tag);
        }
        row.append(head);
      }

      const body = document.createElement("div");
      body.className = "message-body";
      if (message.thinking)
        body.append(
          message.generatingImage
            ? makeImageGenerationState()
            : makeThinking(message.status),
        );
      else if (message.role === "assistant" && !message.error) {
        createAssistantRenderer(body).write(message.text, true);
      } else body.textContent = message.text;
      if (message.notice && !message.thinking) {
        const notice = document.createElement("p");
        notice.className = "message-notice";
        notice.textContent = message.notice;
        body.append(notice);
      }
      const imageSource = message.preview || message.thumb;
      if (message.hasImage && imageSource) {
        if (message.generated) body.prepend(makeGeneratedImage(message));
        else {
          const frame = document.createElement("button");
          frame.type = "button";
          frame.className = "message-image";
          frame.setAttribute("aria-label", "View attached image");
          const picture = document.createElement("img");
          picture.alt = "Attached image";
          picture.decoding = "async";
          picture.src = imageSource;
          frame.append(picture);
          frame.addEventListener("click", () => openImageViewer(imageSource));
          body.prepend(frame);
        }
        row.classList.add("has-image");
      } else if (message.hasImage) {
        const attachment = document.createElement("span");
        attachment.className = "message-attachment";
        attachment.textContent = "Image attached";
        body.append(attachment);
      }
      row.append(body);
      messageList.append(row);
    }
    requestAnimationFrame(() => {
      conversation.scrollTop = messages.length ? conversation.scrollHeight : 0;
    });
  }

  function render() {
    const chat = currentChat();
    if (!titleInput.hidden) finishRename(false);
    chatTitle.textContent = chat?.title || "New chat";
    document.title =
      chat && chat.messages.length ? `${chat.title} · Xylora AI` : "Xylora AI";
    const count =
      chat?.messages.filter((message) => !message.thinking).length || 0;
    chatMeta.textContent = count
      ? `· ${count} message${count === 1 ? "" : "s"}`
      : "";
    $("#renameChat").disabled = !chat || !chat.messages.length;
    $("#deleteChat").disabled = !chat || !chat.messages.length;
    renderHistory();
    renderMessages();
    syncPip();
  }

  function showError(text) {
    const chat = currentChat();
    if (!chat) {
      createChat();
      return showError(text);
    }
    chat.messages.push({ role: "assistant", text, error: true });
    chat.updatedAt = Date.now();
    saveChats();
    render();
  }

  function setSending(value) {
    isSending = value;
    updateModelControls();
    sendButton.classList.toggle("is-stop", value);
    sendButton.title = value ? "Stop response" : "Send message";
    sendButton.setAttribute(
      "aria-label",
      value ? "Stop response" : "Send message",
    );
    const lastRow = messageList.lastElementChild;
    if (lastRow?.classList.contains("assistant"))
      lastRow.classList.toggle("live", value);
    if (!value) {
      const chat = currentChat();
      const last = chat?.messages.at(-1);
      if (last?.thinking) {
        last.thinking = false;
        if (!last.text)
          last.text =
            "The response ended before any text arrived. Please try again.";
        last.error = last.text.startsWith("The response ended");
        saveChats();
        render();
      }
    }
  }

  function stopSending() {
    if (!activeController) return;
    activeController.abort();
    activeController = null;
    const last = currentChat()?.messages.at(-1);
    if (last?.role === "assistant" && !last.generatingImage) {
      if (!last.text) {
        last.text = "Stopped before a reply arrived.";
        last.error = false;
      } else if (!last.notice) last.notice = "Stopped";
      last.thinking = false;
      delete last.status;
    }
    setSending(false);
    saveChats();
    render();
  }

  function fitPrompt() {
    prompt.style.height = "auto";
    prompt.style.height = `${Math.min(prompt.scrollHeight, 150)}px`;
  }

  function insertMath(value, caretOffset = 0) {
    const start = prompt.selectionStart;
    const end = prompt.selectionEnd;
    const next = prompt.value.slice(0, start) + value + prompt.value.slice(end);
    if (next.length > prompt.maxLength) return;
    prompt.value = next;
    const caret = start + value.length + caretOffset;
    prompt.focus();
    prompt.setSelectionRange(caret, caret);
    fitPrompt();
  }

  function buildMathKeyboard() {
    mathKeyboard.replaceChildren();
    for (const key of mathKeys) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "math-key";
      button.textContent = key.label;
      button.setAttribute("aria-label", `Insert ${key.label}`);
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", () =>
        insertMath(key.value, key.caret || 0),
      );
      mathKeyboard.append(button);
    }
  }

  async function checkStatus() {
    try {
      const response = await fetch("/api/ai/status", { cache: "no-store" });
      if (!response.ok)
        throw new Error(`AI status request failed (${response.status}).`);
      const status = await response.json();
      statusAvailable = status.available === true;
      setupNotice.hidden = statusAvailable;
      models = Array.isArray(status.models) ? status.models : [];
      selectedModel = models.find((entry) => entry.id === status.model) || null;
      renderModelOptions();
      updateModelControls();
      if (!isSending && currentChat()?.messages.length) renderMessages();
      privacyNote.textContent =
        "Messages and images may be sent to the selected AI provider. Only small image previews are kept in this browser. AI can make mistakes.";
    } catch (error) {
      console.warn("Unable to check Xylora AI status:", error);
      setupNotice.hidden = false;
    }
    if (!statusAvailable) {
      setupNotice.querySelector("b").textContent = "Xylora AI is unavailable";
      setupNotice.querySelector("span:not(.notice-dot)").textContent =
        "Xylora AI is starting or under heavy load. Please try again shortly.";
    }
  }

  function parseSseEvent(block, message) {
    let eventName = "message";
    const data = [];
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith("event:")) eventName = line.slice(6).trim();
      else if (line.startsWith("data:")) data.push(line.slice(5).trim());
    }
    if (!data.length) return;
    let payload;
    try {
      payload = JSON.parse(data.join("\n"));
    } catch {
      throw new Error("The AI returned a response that could not be read.");
    }
    if (eventName === "error") {
      const error = new Error(
        payload.error || "The AI connection was interrupted.",
      );
      error.retryable = /interrupted|unavailable|busy|try again shortly/i.test(
        error.message,
      );
      throw error;
    }
    if (eventName === "status" && message.thinking) {
      if (payload.status === "waiting")
        message.status = "Waiting for another conversation";
      else if (payload.status === "preparing")
        message.status = "Preparing your answer";
      else if (payload.status === "searching")
        message.status = payload.detail
          ? `Searching the web for “${payload.detail}”`
          : "Searching the web";
      else if (payload.status === "reading")
        message.status = payload.detail
          ? `Reading ${payload.detail}`
          : "Reading the page";
      else if (payload.status === "viewing")
        message.status = payload.detail
          ? `Looking at an image from ${payload.detail}`
          : "Looking at an image";
      else if (payload.status === "calculating") message.status = "Calculating";
      else if (payload.status === "checking_time")
        message.status = "Checking the current time";
      return;
    }
    if (typeof payload.text === "string") {
      if (typeof message.resume === "string") {
        message.resume += payload.text;
        if (message.resume.length >= 240) flushResume(message);
        return;
      }
      message.text += payload.text;
      message.thinking = false;
    }
  }

  function flushResume(message) {
    let addition = message.resume;
    delete message.resume;
    if (!addition) return;
    const insideFence =
      (message.text.match(/^[ \t]*`{3,}/gm) || []).length % 2 === 1;
    if (insideFence)
      addition = addition.replace(/^\s*`{3,}[\w+#-]*[ \t]*\n/, "");
    const tail = message.text.slice(-400);
    for (let n = Math.min(tail.length, addition.length); n >= 12; n--) {
      if (tail.endsWith(addition.slice(0, n))) {
        addition = addition.slice(n);
        break;
      }
    }
    message.text += addition;
    message.thinking = false;
  }

  async function streamReply(response, message) {
    if (!response.body) throw new Error("The AI returned an empty response.");
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let renderQueued = false;
    let renderedLength = 0;
    let renderer = null;
    let streaming = true;
    const renderNewText = (final = false) => {
      if (message !== currentChat()?.messages.at(-1)) return;
      const body = messageList.lastElementChild?.querySelector(".message-body");
      if (!body) return;
      const thinking = body.querySelector(".thinking");
      if (thinking && message.thinking && message.status) {
        thinking.firstChild.textContent = `${message.status} `;
      }
      const follow =
        conversation.scrollHeight -
          conversation.scrollTop -
          conversation.clientHeight <
        80;
      if (!renderer) renderer = createAssistantRenderer(body, true);
      renderer.write(message.text.slice(renderedLength), final);
      renderedLength = message.text.length;
      if (follow) conversation.scrollTop = conversation.scrollHeight;
    };
    const queueRender = () => {
      if (renderQueued) return;
      renderQueued = true;
      requestAnimationFrame(() => {
        renderQueued = false;
        if (streaming) renderNewText();
      });
    };

    try {
      while (true) {
        const { value, done } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop();
        for (const block of blocks) {
          parseSseEvent(block, message);
          queueRender();
          syncPip();
        }
        if (done) break;
      }
      if (buffer.trim()) parseSseEvent(buffer, message);
      flushResume(message);
      renderNewText(true);
    } finally {
      streaming = false;
      reader.releaseLock();
    }
    if (!message.text)
      throw new Error(
        "Xylora AI didn’t return a response. Try rephrasing your message.",
      );
  }

  async function sendMessage({
    text: requestedText,
    image,
    fromScreen = false,
    useUpload = true,
    onStarted,
  } = {}) {
    if (isSending || preparingScreen) return;
    if (preparingUpload) {
      showFeedback("Please wait for your image to finish preparing.");
      return;
    }
    const text =
      typeof requestedText === "string"
        ? requestedText.trim()
        : prompt.value.trim();
    if (!text) return;
    if (useUpload) image ||= pendingUpload;
    if (!selectedModel) {
      showFeedback(
        "The AI model list is unavailable. Please reload and try again.",
      );
      return;
    }
    if (selectedModel.kind === "image" && text.length > 2000) {
      showFeedback("Image prompts must be 2000 characters or fewer.");
      return;
    }
    if (image && selectedModel.kind === "image") {
      showFeedback(
        "FLUX accepts a text prompt only. Remove the attached image first.",
      );
      return;
    }
    if (
      (image || (screenStream?.active && selectedModel.kind !== "image")) &&
      !selectedModel.vision
    ) {
      showFeedback(
        "Choose a vision model to send an image or use your shared screen.",
      );
      return;
    }

    if (!image && screenStream?.active && selectedModel.vision) {
      const stream = screenStream;
      const chatId = currentChatId;
      preparingScreen = true;
      updateModelControls();
      showFeedback("Capturing your shared screen…");
      try {
        image = await captureScreen();
        if (screenStream !== stream || !stream.active)
          throw new Error(
            "Screen sharing ended before the capture could be sent.",
          );
        if (currentChatId !== chatId)
          throw new Error(
            "The chat changed during capture. Please send your question again.",
          );
        fromScreen = true;
        showFeedback("");
      } catch (error) {
        showFeedback(error.message || "Could not capture the shared screen.");
        return;
      } finally {
        preparingScreen = false;
        updateModelControls();
      }
    } else if (image && !fromScreen && screenStream?.active) {
      showFeedback(
        "Your attached image will be sent instead of the shared screen.",
      );
    } else if (selectedModel.kind === "image" && screenStream?.active) {
      showFeedback(
        "FLUX uses your text prompt only; the shared screen is not sent.",
      );
    }

    if (!currentChat()) createChat();
    const chat = currentChat();
    onStarted?.();
    if (!requestedText) {
      prompt.value = "";
      fitPrompt();
    }
    const userMessage = { role: "user", text, hasImage: Boolean(image) };
    if (image) {
      userMessage.preview = image;
      makeThumb(image)
        .then((thumb) => {
          userMessage.thumb = thumb;
          saveChats();
        })
        .catch(() => {});
    }
    chat.messages.push(userMessage);
    if (image)
      screenSnapshots.set(chat.id, {
        message: userMessage,
        image,
        screen: fromScreen,
      });
    if (image === pendingUpload) uploadPreview.querySelector("button").click();
    if (chat.title === "New chat")
      chat.title = text.replace(/\s+/g, " ").slice(0, 42) || "New chat";
    const assistant = {
      role: "assistant",
      text: "",
      thinking: true,
      model: selectedModel?.id,
      generatingImage: selectedModel.kind === "image",
    };
    chat.messages.push(assistant);
    chat.updatedAt = Date.now();
    chats.sort((a, b) => b.updatedAt - a.updatedAt);
    currentChatId = chat.id;
    saveChats();
    render();
    setSending(true);

    const messages = chat.messages
      .filter((message) => !message.thinking && message.text)
      .slice(-19)
      .map((message) => {
        const snapshot = screenSnapshots.get(chat.id);
        return {
          role: message.role,
          text:
            message.role === "assistant" && message.text.length > 12000
              ? `${message.text.slice(0, 11900)}\n[…earlier code trimmed]`
              : message.text,
          ...(selectedModel.vision &&
          (!snapshot?.screen || screenStream) &&
          snapshot?.message === message
            ? { image: snapshot.image }
            : {}),
        };
      });
    let contextLength = messages.reduce(
      (length, message) => length + message.text.length,
      0,
    );
    while (messages.length > 1 && contextLength > 24000) {
      contextLength -= messages.shift().text.length;
      if (messages[0]?.role === "assistant") {
        contextLength -= messages.shift().text.length;
      }
    }
    const sendController = new AbortController();
    activeController = sendController;

    const continuationMessages = () => {
      const partial =
        assistant.text.length > 11000
          ? `…${assistant.text.slice(-11000)}`
          : assistant.text;
      const list = [
        ...messages,
        { role: "assistant", text: partial },
        {
          role: "user",
          text: "Your last reply was cut off by a dropped connection. Continue it from the exact character where it stopped. Do not repeat anything, do not add a preamble, and do not reopen a code block that was already open.",
        },
      ];
      let length = list.reduce(
        (total, message) => total + message.text.length,
        0,
      );
      while (list.length > 3 && length > 23500) {
        length -= list.shift().text.length + list.shift().text.length;
      }
      return list.map(({ image, ...message }) => message);
    };
    const wait = (ms) =>
      new Promise((resolve, reject) => {
        const timer = setTimeout(resolve, ms);
        sendController.signal.addEventListener(
          "abort",
          () => {
            clearTimeout(timer);
            reject(new DOMException("Cancelled", "AbortError"));
          },
          { once: true },
        );
      });

    try {
      if (selectedModel.kind === "image") {
        const response = await fetch("/api/ai/image", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ prompt: text }),
          signal: sendController.signal,
        });
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            result.error || `Image generation failed (${response.status}).`,
          );
        if (
          typeof result.image !== "string" ||
          !result.image.startsWith("data:image/jpeg;base64,")
        ) {
          throw new Error("The image provider returned an invalid image.");
        }
        assistant.preview = result.image;
        assistant.hasImage = true;
        assistant.generated = true;
        assistant.text =
          "Image generated. Download it to keep the full-resolution image.";
        assistant.thinking = false;
        makeThumb(result.image)
          .then((thumb) => {
            assistant.thumb = thumb;
            saveChats();
          })
          .catch((error) =>
            console.warn(
              "Unable to create the generated image preview:",
              error,
            ),
          );
        if (currentChatId === chat.id) render();
      } else
        for (let attempt = 0; ; attempt++) {
          try {
            const resuming = Boolean(assistant.text);
            if (resuming) assistant.resume = "";
            const response = await fetch("/api/ai/chat", {
              method: "POST",
              headers: {
                "content-type": "application/json",
                accept: "text/event-stream",
              },
              body: JSON.stringify({
                messages: resuming ? continuationMessages() : messages,
                model: selectedModel.id,
              }),
              signal: sendController.signal,
            });
            if (!response.ok) {
              const body = await response.json().catch(() => ({}));
              const error = new Error(
                body.error || `The AI request failed (${response.status}).`,
              );
              error.retryable = [502, 503, 504].includes(response.status);
              throw error;
            }
            await streamReply(response, assistant);
            break;
          } catch (error) {
            delete assistant.resume;
            const dropped = error instanceof TypeError;
            if (
              error.name === "AbortError" ||
              !(dropped || error.retryable) ||
              attempt >= 3
            ) {
              if (dropped)
                error.message =
                  "The connection to Xylora AI dropped. Please try again.";
              throw error;
            }
            assistant.status = "Reconnecting";
            if (assistant.thinking) render();
            else if (currentChatId === chat.id) {
              const body =
                messageList.lastElementChild?.querySelector(".message-body");
              if (body && !body.querySelector(".thinking"))
                body.append(makeThinking("Reconnecting"));
            }
            await wait(1200 * (attempt + 1));
          }
        }
      assistant.thinking = false;
      delete assistant.status;
      chat.updatedAt = Date.now();
      chats.sort((a, b) => b.updatedAt - a.updatedAt);
      saveChats();
    } catch (error) {
      if (error.name !== "AbortError") {
        assistant.thinking = false;
        const notice =
          error.message ||
          "The AI connection was interrupted. Please try again.";
        if (assistant.text) assistant.notice = notice;
        else {
          assistant.error = true;
          assistant.text = notice;
        }
        chat.updatedAt = Date.now();
        saveChats();
        if (currentChatId === chat.id) render();
      }
    } finally {
      if (activeController === sendController) {
        activeController = null;
        setSending(false);
      }
    }
  }

  function startRename() {
    const chat = currentChat();
    if (!chat || !chat.messages.length) return;
    titleInput.value = chat.title || "";
    titleInput.hidden = false;
    chatTitle.hidden = true;
    titleInput.focus();
    titleInput.select();
  }

  function finishRename(save = true) {
    if (titleInput.hidden) return;
    const chat = currentChat();
    const value = titleInput.value.replace(/\s+/g, " ").trim().slice(0, 80);
    titleInput.hidden = true;
    chatTitle.hidden = false;
    if (save && chat && value && value !== chat.title) {
      chat.title = value;
      saveChats();
      render();
    }
  }

  $("#renameChat").addEventListener("click", startRename);
  chatTitle.addEventListener("dblclick", startRename);
  titleInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      finishRename(true);
    } else if (event.key === "Escape") {
      event.preventDefault();
      finishRename(false);
    }
  });
  titleInput.addEventListener("blur", () => finishRename(true));
  $("#deleteChat").addEventListener("click", () => {
    const chat = currentChat();
    if (chat) removeChat(chat.id);
  });
  historySearch.addEventListener("input", renderHistory);
  $("#newChat").addEventListener("click", () => {
    createChat();
    if (mobileQuery.matches) setHistoryOpen(false);
  });
  sendButton.addEventListener("click", () => {
    if (isSending) stopSending();
    else sendMessage();
  });
  prompt.addEventListener("input", fitPrompt);
  prompt.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      if (!isSending) sendMessage();
    }
  });
  function setMathOpen(opening) {
    mathKeyboard.hidden = !opening;
    mathToggle.classList.toggle("is-active", opening);
    mathToggle.setAttribute("aria-expanded", String(opening));
    mathToggle.setAttribute(
      "aria-label",
      opening ? "Close math keyboard" : "Open math keyboard",
    );
  }
  mathToggle.addEventListener("click", () => {
    const opening = mathKeyboard.hidden;
    setMathOpen(opening);
    if (opening) prompt.focus();
  });
  document.addEventListener("pointerdown", (event) => {
    if (
      !mathKeyboard.hidden &&
      !mathKeyboard.contains(event.target) &&
      !mathToggle.contains(event.target) &&
      event.target !== prompt
    )
      setMathOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !mathKeyboard.hidden) setMathOpen(false);
  });
  historyToggle.addEventListener("click", () => {
    setHistoryOpen(app.classList.contains("history-closed"));
    if (mobileQuery.matches && !app.classList.contains("history-closed"))
      historySearch.focus({ preventScroll: true });
  });
  mobileQuery.addEventListener("change", (event) =>
    setHistoryOpen(!event.matches),
  );
  document.querySelectorAll("[data-prompt]").forEach((button) => {
    button.addEventListener("click", () => {
      prompt.value = button.dataset.prompt || "";
      fitPrompt();
      prompt.focus();
    });
  });

  buildMathKeyboard();
  updateModelControls();
  setHistoryOpen(!mobileQuery.matches);
  render();
  void checkStatus();
})();
