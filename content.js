(() => {
  const PANEL_ID = "cgpt-question-panel";
  const MAX_LEN = 40;

  function createPanel() {
    if (document.getElementById(PANEL_ID)) return;

    const panel = document.createElement("div");
    panel.id = PANEL_ID;
    panel.innerHTML = `<h3>ChatGPT Navigator</h3><ul></ul>`;
    document.body.appendChild(panel);
  }

  function getUserMessages() {
    /**
     * ChatGPT 当前网页中
     * 用户消息通常有 data-message-author-role="user"
     */
    try {
      return Array.from(
        document.querySelectorAll('[data-message-author-role="user"]')
      ).slice(0, 200); // safety cap
    } catch (e) {
      console.error("cgpt: getUserMessages error", e);
      return [];
    }
  }

  function truncate(text) {
    return text.length > MAX_LEN
      ? text.slice(0, MAX_LEN) + "…"
      : text;
  }

  function updatePanel() {
    try {
      const panel = document.getElementById(PANEL_ID);
      if (!panel) return;

      const list = panel.querySelector("ul");
      list.innerHTML = "";

      const messages = getUserMessages();

      messages.forEach((msg) => {
        const text = (msg.innerText || "").replace(/\n+/g, " ").trim();
        if (!text) return;

        const li = document.createElement("li");
        li.textContent = truncate(text);
        li.title = text;

        li.onclick = () => {
          try {
            msg.scrollIntoView({ behavior: "smooth", block: "center" });
          } catch (e) {
            console.error("cgpt: scroll error", e);
          }
        };

        list.appendChild(li);
      });
    } catch (e) {
      console.error("cgpt: updatePanel error", e);
    }
  }

  // 初始化
  createPanel();
  updatePanel();

  // 监听对话变化（ChatGPT 是 SPA）
  // Debounce updates and ignore mutations caused by our own panel to avoid
  // overwhelming the main thread or the page's React.
  const panel = document.getElementById(PANEL_ID);
  if (panel) panel.dataset.cgptPanel = "1";

  let scheduled = false;
  function scheduleUpdate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      updatePanel();
    });
  }

  const observer = new MutationObserver((mutations) => {
    try {
      for (const m of mutations) {
        // if mutation is inside our panel, ignore
        if (panel && (panel.contains(m.target) || Array.from(m.addedNodes || []).some(n => panel.contains(n)))) {
          continue;
        }
        scheduleUpdate();
        break;
      }
    } catch (e) {
      console.error("cgpt: observer error", e);
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
})();
