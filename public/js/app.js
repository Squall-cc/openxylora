(function () {
  const data = document.getElementById("page-payload");
  function load() {
    try {
      const bytes = new TextEncoder().encode(JSON.parse(data.textContent));
      for (let index = 0; index < bytes.length; index++) {
        const value = bytes[index];
        if (value >= 65 && value <= 90)
          bytes[index] = 65 + ((value - 65 + 10) % 26);
        else if (value >= 97 && value <= 122)
          bytes[index] = 97 + ((value - 97 + 10) % 26);
      }
      const source = new TextDecoder().decode(bytes);
      document.open();
      document.write(source);
      document.close();
    } catch (error) {
      console.error("Page decoding failed.", error);
      document.body.textContent = "This page could not load. Please reload it.";
      document.body.setAttribute("role", "alert");
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(load, 0), {
      once: true,
    });
  } else {
    setTimeout(load, 0);
  }
})();
