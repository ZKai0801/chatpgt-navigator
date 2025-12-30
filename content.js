(() => {
  const PANEL_ID = "cgpt-question-panel";
  const HOVER_AREA_ID = "cgpt-question-panel-hover-area";
  const INDICATOR_BAR_ID = "cgpt-indicator-bar";
  const MAX_LEN = 40;
  let hideTimeout = null;

  function createPanel() {
    if (document.getElementById(PANEL_ID)) return;

    // 创建指示器bar
    const indicatorBar = document.createElement("div");
    indicatorBar.id = INDICATOR_BAR_ID;
    document.body.appendChild(indicatorBar);

    // 创建悬停区域
    const hoverArea = document.createElement("div");
    hoverArea.id = HOVER_AREA_ID;
    document.body.appendChild(hoverArea);

    // 创建主面板
    const panel = document.createElement("div");
    panel.id = PANEL_ID;
    panel.innerHTML = `<h3>ChatGPT Navigator</h3><ul></ul>`;
    document.body.appendChild(panel);

    // 添加鼠标事件监听器
    setupMouseEvents();
  }

  function setupMouseEvents() {
    const panel = document.getElementById(PANEL_ID);
    const hoverArea = document.getElementById(HOVER_AREA_ID);
    const indicatorBar = document.getElementById(INDICATOR_BAR_ID);

    if (!panel || !hoverArea || !indicatorBar) return;

    // 鼠标进入悬停区域时显示面板
    hoverArea.addEventListener('mouseenter', () => {
      showPanel();
    });

    // 鼠标离开面板时隐藏面板
    panel.addEventListener('mouseleave', () => {
      hidePanelWithDelay();
    });

    // 鼠标进入面板时取消隐藏
    panel.addEventListener('mouseenter', () => {
      clearTimeout(hideTimeout);
    });

    // 点击指示器bar显示面板
    indicatorBar.addEventListener('click', () => {
      showPanel();
    });

    // 鼠标进入指示器bar时显示面板
    indicatorBar.addEventListener('mouseenter', () => {
      showPanel();
    });

    // 鼠标离开指示器bar时隐藏面板
    indicatorBar.addEventListener('mouseleave', () => {
      hidePanelWithDelay();
    });
  }

  function showPanel() {
    const panel = document.getElementById(PANEL_ID);
    const indicatorBar = document.getElementById(INDICATOR_BAR_ID);
    
    if (panel) {
      clearTimeout(hideTimeout);
      panel.classList.add('show');
    }
    
    if (indicatorBar) {
      indicatorBar.style.opacity = '0.3'; // 面板显示时指示器变淡
    }
  }

  function hidePanel() {
    const panel = document.getElementById(PANEL_ID);
    const indicatorBar = document.getElementById(INDICATOR_BAR_ID);
    
    if (panel) {
      panel.classList.remove('show');
    }
    
    if (indicatorBar) {
      indicatorBar.style.opacity = '1'; // 面板隐藏时指示器恢复
    }
  }

  function hidePanelWithDelay() {
    clearTimeout(hideTimeout);
    hideTimeout = setTimeout(() => {
      hidePanel();
    }, 500); // 500ms延迟后隐藏
  }

  function initialShow() {
    // 页面加载时显示面板3秒
    showPanel();
    setTimeout(() => {
      hidePanelWithDelay();
    }, 3000);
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
  initialShow();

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