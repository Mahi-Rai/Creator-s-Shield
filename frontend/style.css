
const toast = document.getElementById("toast");

let timer;
let dashboardData = null;

const API_BASE_URL = "https://creators-shield-backend.onrender.com";

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(timer);

  timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2500);
}

// DASHBOARD SECTIONS
const dashboardSections = [
  document.querySelector(".heading"),
  document.querySelector(".stats"),
  document.querySelector(".charts"),
  document.querySelector(".bottom"),
  document.querySelector("footer")
];

// PAGE NAVIGATION
function openPage(page) {
  document.querySelectorAll("nav button").forEach(button => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  const analyticsPage = document.getElementById("analyticsPage");
  const aiAssistantPage = document.getElementById("aiAssistantPage");
  const communityPage = document.getElementById("communityPage");
  const settingsPage = document.getElementById("settingsPage");

  [analyticsPage, aiAssistantPage, communityPage, settingsPage].forEach(section => {
    if (section) section.hidden = true;
  });

  if (page === "Community") {
    dashboardSections.forEach(section => {
      if (section) section.hidden = true;
    });

    if (communityPage) communityPage.hidden = false;

    document.getElementById("title").textContent = "Community";
    document.getElementById("subtitle").textContent =
      "Manage your team members and permissions";
    return;
  }

  if (page === "AI Assistant") {
    dashboardSections.forEach(section => {
      if (section) section.hidden = true;
    });

    if (aiAssistantPage) aiAssistantPage.hidden = false;

    document.getElementById("title").textContent = "Creator's AI";
    document.getElementById("subtitle").textContent =
      "Your personal creative assistant";
    return;
  }

  if (page === "Settings") {
    dashboardSections.forEach(section => {
      if (section) section.hidden = true;
    });

    if (settingsPage) settingsPage.hidden = false;

    document.getElementById("title").textContent = "Settings";
    document.getElementById("subtitle").textContent =
      "Manage your account and Creator's Shield preferences";
    return;
  }

  if (page === "Dashboard") {
    document.getElementById("title").textContent = "Overview";
    document.getElementById("subtitle").textContent =
      "Your content performance across platforms";

    dashboardSections.forEach(section => {
      if (section) section.hidden = false;
    });

    return;
  }

  if (page === "Analytics") {
    document.getElementById("title").textContent = "Analytics";
    document.getElementById("subtitle").textContent =
      "Track your content performance across platforms";

    dashboardSections.forEach(section => {
      if (section) section.hidden = true;
    });

    if (analyticsPage) analyticsPage.hidden = false;
    showToast("Analytics opened");
  }
}

// SETTINGS TAB SWITCHING
document.querySelectorAll(".settings-tab").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".settings-tab").forEach(tab => {
      tab.classList.toggle("active", tab === button);
    });

    document.querySelectorAll(".settings-panel").forEach(panel => {
      panel.hidden = true;
    });

    const selectedPanel = document.getElementById(
      `settings-${button.dataset.settingsTab}`
    );

    if (selectedPanel) selectedPanel.hidden = false;
  });
});

// NAVIGATION BUTTONS
document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    const page = button.dataset.page;

    if (page === "Community") {
      if (typeof showCommunityPage === "function") {
        showCommunityPage();
      } else {
        openPage(page);
      }
      return;
    }

    if (typeof hideCommunityPage === "function") {
      hideCommunityPage();
    }

    openPage(page);
  });
});

// SEARCH
const searchInput = document.getElementById("search");

if (searchInput) {
  searchInput.addEventListener("input", event => {
    const query = event.target.value.toLowerCase();

    document.querySelectorAll(".card[data-platform]").forEach(card => {
      card.style.display =
        card.dataset.platform.includes(query) ? "" : "none";
    });
  });
}

// DATE FILTER
const periodSelect = document.getElementById("period");

if (periodSelect) {
  periodSelect.addEventListener("change", event => {
    showToast(
      event.target.options[event.target.selectedIndex].text + " selected"
    );
  });
}

// NOTIFICATIONS
const notifyButton = document.getElementById("notify");

if (notifyButton) {
  notifyButton.addEventListener("click", () => {
    showToast("You're all caught up!");
  });
}

// BACKEND CONNECTION

async function loadDashboard() {
  const formatCount = value =>
    new Intl.NumberFormat("en", {
      notation: "compact",
      maximumFractionDigits: 1
    }).format(Number(value || 0));

  const setCardState = (card, title, subtitle, detail = "") => {
    if (!card) return;

    const heading = card.querySelector("h2");
    const paragraph = card.querySelector("p");
    const strong = card.querySelector("strong");

    if (heading) heading.textContent = title;
    if (paragraph) paragraph.textContent = subtitle;
    if (strong) strong.textContent = detail;
  };

  // YOUTUBE DASHBOARD DATA
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/youtube/analytics`,
      { credentials: "include" }
    );

    if (!response.ok) {
      throw new Error(`YouTube API error: ${response.status}`);
    }

    const data = await response.json();

    const youtubeCard = document.querySelector(
      '.card[data-platform="youtube"]'
    );

    if (youtubeCard) {
      const totalViews = Number(data.channel?.totalViews || 0);
      const subscribers = Number(data.channel?.subscribers || 0);

      setCardState(
        youtubeCard,
        formatCount(totalViews),
        "Total channel views",
        `${formatCount(subscribers)} subscribers`
      );
    }

    window.youtubeAnalyticsData = data;

    const rows = [...(data.analytics?.rows || [])]
      .sort((a, b) => String(a[0]).localeCompare(String(b[0])));

    const labels = rows.map(row => {
      const date = new Date(`${row[0]}T00:00:00`);
      return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short"
      });
    });

    const views = rows.map(row => Number(row[1] || 0));
    const canvas = document.getElementById("performanceChart");

    if (canvas && typeof Chart !== "undefined") {
      if (window.performanceChartInstance) {
        window.performanceChartInstance.destroy();
      }

      window.performanceChartInstance = new Chart(canvas, {
        type: "line",
        data: {
          labels,
          datasets: [{
            label: "YouTube views",
            data: views,
            borderColor: "#ff713e",
            backgroundColor: "rgba(255, 113, 62, 0.15)",
            borderWidth: 3,
            fill: true,
            tension: 0.35,
            pointRadius: 3,
            pointBackgroundColor: "#ff713e"
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: {
              beginAtZero: true,
              ticks: { precision: 0, color: "#8da4b8" },
              grid: { color: "rgba(141,164,184,0.15)" }
            },
            x: {
              ticks: { color: "#8da4b8" },
              grid: { display: false }
            }
          },
          plugins: {
            legend: {
              labels: { color: "#ffffff" }
            }
          }
        }
      });
    }
  } catch (error) {
    console.error("YouTube dashboard error:", error);

    const youtubeCard = document.querySelector(
      '.card[data-platform="youtube"]'
    );

    setCardState(
      youtubeCard,
      "--",
      "YouTube unavailable",
      "Check Google login"
    );
  }

  // INSTAGRAM DASHBOARD DATA
  try {
    const [profileResponse, insightsResponse] = await Promise.all([
      fetch(`${API_BASE_URL}/api/instagram/profile`, {
        credentials: "include"
      }),
      fetch(`${API_BASE_URL}/api/instagram/insights`, {
        credentials: "include"
      })
    ]);

    if (!profileResponse.ok) {
      throw new Error(`Instagram profile error: ${profileResponse.status}`);
    }

    const profileData = await profileResponse.json();
    const profile = profileData.profile || {};

    const instagramCard = document.querySelector(
      '.card[data-platform="instagram"]'
    );

    let reach = null;
    let views = null;
    let interactions = null;

    if (insightsResponse.ok) {
      const insightsData = await insightsResponse.json();
      const metrics = insightsData.insights || [];

      const metricValue = name => {
        const metric = metrics.find(item => item.name === name);
        return metric?.total_value?.value ?? null;
      };

      reach = metricValue("reach");
      views = metricValue("views");
      interactions = metricValue("total_interactions");
    } else {
      console.warn(
        "Instagram insights unavailable:",
        insightsResponse.status
      );
    }

    if (instagramCard) {
      const detail = reach === null
        ? "Account connected"
        : `Daily reach: ${formatCount(reach)}`;

      setCardState(
        instagramCard,
        formatCount(profile.followers_count),
        "Instagram followers",
        detail
      );

      let extra = instagramCard.querySelector(".instagram-extra");

      if (!extra) {
        extra = document.createElement("small");
        extra.className = "instagram-extra";
        instagramCard.appendChild(extra);
      }

      const extraParts = [];

      if (views !== null) {
        extraParts.push(`Daily views: ${formatCount(views)}`);
      }

      if (interactions !== null) {
        extraParts.push(`Interactions: ${formatCount(interactions)}`);
      }

      extra.textContent = extraParts.join(" · ");
    }

    window.instagramAnalyticsData = {
      profile: profileData,
      reach,
      views,
      interactions
    };
  } catch (error) {
    console.error("Instagram dashboard error:", error);

    const instagramCard = document.querySelector(
      '.card[data-platform="instagram"]'
    );

    setCardState(
      instagramCard,
      "--",
      "Instagram unavailable",
      "Check account connection"
    );
  }
}

// Load dashboard data
loadDashboard();

// COMMUNITY PAGE FUNCTIONS
function showCommunityPage() {
  openPage("Community");
}

function hideCommunityPage() {
  const communityPage = document.getElementById("communityPage");
  if (communityPage) communityPage.hidden = true;
}

// COMMUNITY FUNCTIONALITY
const communityPage = document.getElementById("communityPage");

if (communityPage) {
  // Existing Community page handlers remain below.
}

// ===============================
// CREATOR'S AI
// ===============================

let aiConversationId = null;

const aiSendBtn = document.getElementById("aiSendBtn");
const aiUserInput = document.getElementById("aiUserInput");
const aiMessages = document.getElementById("aiMessages");
const aiStatus = document.getElementById("aiStatus");

function addAIMessage(message, sender) {
  if (!aiMessages) return;

  const messageElement = document.createElement("div");
  messageElement.className = `ai-message ${sender}`;
  messageElement.textContent = message;
  aiMessages.appendChild(messageElement);
  aiMessages.scrollTop = aiMessages.scrollHeight;
}

async function sendAIMessage() {
  const query = aiUserInput?.value.trim();

  if (!query || aiSendBtn.disabled) return;

  addAIMessage(query, "user");
  aiUserInput.value = "";
  aiSendBtn.disabled = true;

  if (aiStatus) aiStatus.textContent = "Creator's AI is thinking...";

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/ai/chat`,
      {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          query,
          ...(aiConversationId
            ? { conversation_id: aiConversationId }
            : {})
        })
      }
    );

    const data = await response.json();

    if (response.status === 401) {
      addAIMessage(
        "Please log in to continue this service.",
        "bot"
      );
      return;
    }

    if (!response.ok) {
      throw new Error(data.error || "AI service is unavailable.");
    }

    aiConversationId = data.conversation_id || null;
    addAIMessage(data.answer || "I couldn't generate a response.", "bot");

    if (aiStatus) aiStatus.textContent = "";
  } catch (error) {
    addAIMessage(
      error.message || "Something went wrong. Please try again.",
      "bot"
    );

    if (aiStatus) aiStatus.textContent = "Message failed.";
  } finally {
    if (aiSendBtn) aiSendBtn.disabled = false;
  }
}

if (aiSendBtn && aiUserInput) {
  aiSendBtn.addEventListener("click", sendAIMessage);

  aiUserInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendAIMessage();
    }
  });
}

// ===============================
// CREATOR'S SHIELD ACCOUNT MENU
// ===============================

const accountBtn = document.getElementById("accountBtn");
const accountMenu = document.getElementById("accountMenu");
const accountName = document.getElementById("accountName");
const accountEmail = document.getElementById("accountEmail");
const accountLoginBtn = document.getElementById("accountLoginBtn");
const accountLogoutBtn = document.getElementById("accountLogoutBtn");

async function checkAuthStatus() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
      method: "GET",
      credentials: "include"
    });

    if (!response.ok) {
      showLoggedOutState();
      return;
    }

    const data = await response.json();

    if (data.authenticated && data.user) {
      showLoggedInState(data.user);
    } else {
      showLoggedOutState();
    }
  } catch (error) {
    console.error("Account status error:", error);
    showLoggedOutState();
  }
}

function showLoggedInState(user) {
  if (accountBtn) {
    accountBtn.textContent = (user.name || "Account").trim().charAt(0).toUpperCase();
    accountBtn.title = user.name || "Account";
  }

  if (accountName) {
    accountName.textContent = `Logged in as ${user.name || "User"}`;
  }

  if (accountEmail) accountEmail.textContent = user.email || "";
  if (accountLoginBtn) accountLoginBtn.hidden = true;
  if (accountLogoutBtn) accountLogoutBtn.hidden = false;

  const settingsUserName = document.getElementById("settingsUserName");
  const settingsUserEmail = document.getElementById("settingsUserEmail");

  if (settingsUserName) {
    settingsUserName.textContent = user.name || user.displayName || "User";
  }

  if (settingsUserEmail) {
    settingsUserEmail.textContent = user.email || "Not available";
  }
}

function showLoggedOutState() {
  if (accountBtn) {
    accountBtn.textContent = "Login";
    accountBtn.title = "Login";
  }

  if (accountName) accountName.textContent = "You are not logged in";
  if (accountEmail) accountEmail.textContent = "";
  if (accountLoginBtn) accountLoginBtn.hidden = false;
  if (accountLogoutBtn) accountLogoutBtn.hidden = true;

  const settingsUserName = document.getElementById("settingsUserName");
  const settingsUserEmail = document.getElementById("settingsUserEmail");

  if (settingsUserName) settingsUserName.textContent = "Not logged in";
  if (settingsUserEmail) settingsUserEmail.textContent = "Not available";
}

const settingsLogout = document.getElementById("settingsLogout");

if (settingsLogout) {
  settingsLogout.addEventListener("click", () => {
    window.location.href = `${API_BASE_URL}/auth/logout`;
  });
}

function closeAccountMenu() {
  if (!accountMenu || !accountBtn) return;

  accountMenu.classList.remove("open");
  accountBtn.setAttribute("aria-expanded", "false");

  const finishClose = () => {
    if (!accountMenu.classList.contains("open")) {
      accountMenu.hidden = true;
    }

    accountMenu.removeEventListener("transitionend", finishClose);
  };

  accountMenu.addEventListener("transitionend", finishClose);
}

if (accountBtn && accountMenu) {
  accountBtn.addEventListener("click", () => {
    if (!accountMenu.hidden) {
      closeAccountMenu();
      return;
    }

    accountMenu.hidden = false;
    accountMenu.classList.add("open");
    accountBtn.setAttribute("aria-expanded", "true");
  });
}

if (accountLoginBtn) {
  accountLoginBtn.addEventListener("click", () => {
    window.location.href = `${API_BASE_URL}/auth/google`;
  });
}

if (accountLogoutBtn) {
  accountLogoutBtn.addEventListener("click", () => {
    window.location.href = `${API_BASE_URL}/auth/logout`;
  });
}

document.addEventListener("click", event => {
  if (
    accountMenu &&
    accountBtn &&
    !event.target.closest(".account-wrapper") &&
    !accountMenu.hidden
  ) {
    closeAccountMenu();
  }
});

// Check login status when the page loads
checkAuthStatus();

// CREATOR'S SHIELD THEME SETTINGS
const themeSelect = document.getElementById("themeSelect");

function applyTheme(theme) {
  document.body.classList.toggle("light-theme", theme === "light");

  if (themeSelect) {
    themeSelect.value = theme;
  }
}

const savedTheme = localStorage.getItem("creatorShieldTheme") || "dark";
applyTheme(savedTheme);

if (themeSelect) {
  themeSelect.addEventListener("change", () => {
    const selectedTheme = themeSelect.value;

    localStorage.setItem("creatorShieldTheme", selectedTheme);
    applyTheme(selectedTheme);

    showToast(`${selectedTheme} theme applied`);
  });
}

/* ==========================================
   CREATOR'S SHIELD - ANALYTICS JS
   Deployment-safe | Backend-ready
========================================== */

(function () {
  "use strict";

  function initAnalytics() {
    const analytics = document.getElementById("analyticsPage");

    if (!analytics || analytics.dataset.initialized === "true") {
      return;
    }

    const tabs = analytics.querySelectorAll("[data-analytics-tab]");

    const views = {
      overview: analytics.querySelector("#overviewView"),
      content: analytics.querySelector("#contentView"),
      audience: analytics.querySelector("#audienceView")
    };

    const heading = analytics.querySelector("#analyticsHeading");
    const description = analytics.querySelector("#analyticsDescription");

    const platformFilter = analytics.querySelector("#analyticsPlatform");
    const dateFilter = analytics.querySelector("#analyticsDate");

    const headings = {
      overview: [
        "Performance Overview",
        "A complete view of your content performance."
      ],
      content: [
        "Content Performance",
        "Detailed performance of your content across platforms."
      ],
      audience: [
        "Audience Analytics",
        "Understand who follows and watches your content."
      ]
    };

    const analyticsState = {
      platform: platformFilter?.value || "all",
      dateRange: dateFilter?.value || "30"
    };

    function switchTab(tabName) {
      if (!Object.prototype.hasOwnProperty.call(views, tabName)) {
        return;
      }

      const selectedView = views[tabName];

      if (!selectedView) {
        console.warn("Analytics view missing:", tabName);
        return;
      }

      Object.entries(views).forEach(([key, view]) => {
        if (view) view.hidden = key !== tabName;
      });

      tabs.forEach(tab => {
        const active = tab.dataset.analyticsTab === tabName;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
      });

      if (heading) heading.textContent = headings[tabName][0];
      if (description) description.textContent = headings[tabName][1];
    }

    tabs.forEach(tab => {
      tab.addEventListener("click", event => {
        event.preventDefault();
        switchTab(tab.dataset.analyticsTab);
      });
    });

    function handleFilters() {
      analyticsState.platform = platformFilter?.value || "all";
      analyticsState.dateRange = dateFilter?.value || "30";

      analytics.dispatchEvent(
        new CustomEvent("creator-shield:analytics-filter-change", {
          detail: { ...analyticsState }
        })
      );
    }

    platformFilter?.addEventListener("change", handleFilters);
    dateFilter?.addEventListener("change", handleFilters);

    analytics.getAnalyticsFilters = () => ({ ...analyticsState });
    analytics.dataset.initialized = "true";

    switchTab("overview");

    console.log("Creator's Shield Analytics initialized.");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAnalytics, {
      once: true
    });
  } else {
    initAnalytics();
  }
})();
