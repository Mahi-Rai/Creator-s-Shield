const toast = document.getElementById("toast");

let timer;
let selectedVideo = null;
let videoURL = null;
let dashboardData = null;

const API_BASE_URL = "https://creators-shield-backend.onrender.com";

function showToast(message) {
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
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  const analyticsPage = document.getElementById("analyticsPage");
  const aiAssistantPage = document.getElementById("aiAssistantPage");

if (aiAssistantPage) {
  aiAssistantPage.hidden = true;
}
  const communityPage = document.getElementById("communityPage");

if (communityPage) {
  communityPage.hidden = true;
}
  const settingsPage = document.getElementById("settingsPage");
if (settingsPage) settingsPage.hidden = true;
  
if (page === "Community") {
  dashboardSections.forEach(section => {
    if (section) section.hidden = true;
  });

  if (analyticsPage) analyticsPage.hidden = true;

  communityPage.hidden = false;

  document.getElementById("title").textContent = "Community";
  document.getElementById("subtitle").textContent =
    "Manage your team members and permissions";

  return;
}
if (page === "AI Assistant") {
  dashboardSections.forEach(section => {
    if (section) section.hidden = true;
  });

  if (analyticsPage) analyticsPage.hidden = true;
  if (communityPage) communityPage.hidden = true;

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

  if (analyticsPage) analyticsPage.hidden = true;
  if (communityPage) communityPage.hidden = true;
  if (aiAssistantPage) aiAssistantPage.hidden = true;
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

    analyticsPage.hidden = true;

  } else if (page === "Analytics") {

    document.getElementById("title").textContent = "Analytics";
    document.getElementById("subtitle").textContent =
      "Upload and compare your content across platforms";

    dashboardSections.forEach(section => {
      if (section) section.hidden = true;
    });

    analyticsPage.hidden = false;

    showToast("Analytics opened");

  } else {

    showToast(page + " selected");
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

    if (selectedPanel) {
      selectedPanel.hidden = false;
    }
  });
});


// NAVIGATION BUTTONS
document.querySelectorAll("[data-page]").forEach(button => {
   button.addEventListener("click", () => {
     openPage(button.dataset.page);
   });
 });
 document.querySelectorAll("[data-page]").forEach(btn => {
  btn.addEventListener("click", () => {
     const page = btn.dataset.page;

     if (page === "Community") {
       showCommunityPage();
       return;
    }

    hideCommunityPage();
     openPage(page);
  });
 });

// VIDEO UPLOAD
const videoInput = document.getElementById("videoInput");
const uploadScreen = document.getElementById("uploadScreen");
const videoSelected = document.getElementById("videoSelected");
const videoPreview = document.getElementById("videoPreview");
if (videoInput && uploadScreen && videoSelected && videoPreview) {

function handleVideo(file) {

  if (!file) return;

  if (!file.type.startsWith("video/")) {
    showToast("Please select a valid video file");
    return;
  }

  if (videoURL) {
    URL.revokeObjectURL(videoURL);
  }

  selectedVideo = file;
  videoURL = URL.createObjectURL(file);

  videoPreview.src = videoURL;

  document.getElementById("videoName").textContent =
    "File: " + file.name;

  document.getElementById("videoSize").textContent =
    "Size: " + (file.size / (1024 * 1024)).toFixed(2) + " MB";

  uploadScreen.hidden = true;
  videoSelected.hidden = false;

  showToast("Video selected successfully");
}

videoInput.addEventListener("change", event => {
  handleVideo(event.target.files[0]);
});

// CHANGE VIDEO
document.getElementById("changeVideo").addEventListener("click", () => {
  videoInput.click();
});

// DRAG AND DROP
uploadScreen.addEventListener("dragover", event => {
  event.preventDefault();
  uploadScreen.classList.add("drag-active");
});

uploadScreen.addEventListener("dragleave", () => {
  uploadScreen.classList.remove("drag-active");
});

uploadScreen.addEventListener("drop", event => {
  event.preventDefault();
  uploadScreen.classList.remove("drag-active");

  const file = event.dataTransfer.files[0];
  handleVideo(file);
});

// CONTINUE TO PLATFORM COMPARISON
document.getElementById("continueAnalytics").addEventListener("click", () => {

  if (!selectedVideo) {
    showToast("Please select a video first");
    return;
  }

  videoSelected.hidden = true;
  document.getElementById("comparisonPage").hidden = false;

  showToast("Cross-platform comparison opened");
});
}
// SEARCH
document.getElementById("search").addEventListener("input", event => {

  const query = event.target.value.toLowerCase();

  document.querySelectorAll(".card[data-platform]").forEach(card => {
    card.style.display =
      card.dataset.platform.includes(query) ? "" : "none";
  });
});

// DATE FILTER
document.getElementById("period").addEventListener("change", event => {
  showToast(event.target.options[event.target.selectedIndex].text + " selected");
});

// NOTIFICATIONS
document.getElementById("notify").addEventListener("click", () => {
  showToast("You're all caught up!");
});

// BACKEND CONNECTION


async function loadDashboard() {
  const formatCount = (value) =>
    new Intl.NumberFormat("en", {
      notation: "compact",
      maximumFractionDigits: 1
    }).format(Number(value || 0));

  const setCardState = (card, title, subtitle, detail = "") => {
    if (!card) return;
    card.querySelector("h2").textContent = title;
    card.querySelector("p").textContent = subtitle;
    const strong = card.querySelector("strong");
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

      extra.textContent = extraParts.join(" · ") ||
        `${formatCount(profile.media_count)} posts`;
    }

    window.instagramDashboardData = {
      profile,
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
      "Not connected",
      "Instagram unavailable",
      "Check Google login and Meta access"
    );

    const extra = instagramCard?.querySelector(".instagram-extra");
    if (extra) extra.textContent = "";
  }
}
loadDashboard();

/* =================================
   COMMUNITY PAGE NAVIGATION
================================= */

const communityPage = document.getElementById("communityPage");

const communitySections = [
  document.querySelector(".heading"),
  document.querySelector(".stats"),
  document.querySelector(".charts"),
  document.querySelector(".bottom"),
  document.querySelector("main footer")
];

function showCommunityPage() {
  communitySections.forEach(section => {
    if (section) section.hidden = true;
  });

  const analytics = document.getElementById("analyticsPage");
  if (analytics) analytics.hidden = true;

  communityPage.hidden = false;

  document.getElementById("title").textContent = "Community";
  document.getElementById("subtitle").textContent =
    "Manage your team members and permissions";
}

function hideCommunityPage() {
  communityPage.hidden = true;
}

// COMMUNITY NAVIGATION
document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => {
    const page = button.dataset.page;

    if (page === "Community") {
      showCommunityPage();
    }
  });
});

/* =================================
   COMMUNITY STEP FLOW
================================= */

let verifiedCommunityEmail = false;
let communityUsers = [];

function showCommunityStep(stepNumber) {
  for (let i = 1; i <= 4; i++) {
    document.getElementById("communityStep" + i).hidden =
      i !== stepNumber;
  }
}

document.getElementById("openAddUser").addEventListener("click", () => {
  verifiedCommunityEmail = false;

  document.getElementById("userEmail").value = "";
  document.getElementById("userOtp").value = "";
  document.getElementById("otpArea").hidden = true;
  document.getElementById("gmailNext").disabled = true;
  document.getElementById("verificationStatus").textContent = "";

  showCommunityStep(1);
});

// STEP 1: SEND OTP
document.getElementById("sendOtpBtn").addEventListener("click", async () => {
  const email = document.getElementById("userEmail").value.trim();
  const status = document.getElementById("verificationStatus");

  if (!/^[^\s@]+@gmail\.com$/i.test(email)) {
    status.textContent = "Please enter a valid Gmail address.";
    return;
  }

  status.textContent = "Sending OTP...";

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/community/send-otp`,
      {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({email})
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "OTP could not be sent.");
    }

    document.getElementById("otpArea").hidden = false;
    status.textContent = "OTP sent. Please check your Gmail.";
  } catch (error) {
    status.textContent = error.message;
  }
});

// VERIFY OTP
document.getElementById("verifyOtpBtn").addEventListener("click", async () => {
  const email = document.getElementById("userEmail").value.trim();
  const otp = document.getElementById("userOtp").value.trim();
  const status = document.getElementById("verificationStatus");

  if (!otp) {
    status.textContent = "Please enter OTP.";
    return;
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/community/verify-otp`,
      {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({email, otp})
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "OTP verification failed.");
    }

    verifiedCommunityEmail = true;
    status.textContent = "Gmail verified successfully!";
    document.getElementById("gmailNext").disabled = false;

  } catch (error) {
    status.textContent = error.message;
  }
});

// NEXT: GMAIL TO ROLE
document.getElementById("gmailNext").addEventListener("click", () => {
  if (!verifiedCommunityEmail) return;
  showCommunityStep(2);
});

// STEP 2: ROLE TO PERMISSIONS
document.getElementById("roleNext").addEventListener("click", () => {
  showCommunityStep(3);
});

// BACK BUTTONS
document.querySelectorAll(".backStep").forEach(button => {
  button.addEventListener("click", () => {
    const previousStep = Number(button.dataset.back);
    showCommunityStep(previousStep);
  });
});

// STEP 3: PERMISSIONS TO REVIEW
document.getElementById("permissionNext").addEventListener("click", () => {
  const email = document.getElementById("userEmail").value.trim();
  const role = document.querySelector(
    'input[name="userRole"]:checked'
  ).value;

  const permissions = [
    ...document.querySelectorAll(
      '#communityStep3 input[type="checkbox"]:checked'
    )
  ].map(input => input.value);

  document.getElementById("reviewEmail").textContent = email;
  document.getElementById("reviewRole").textContent = role;

  const reviewList = document.getElementById("reviewPermissions");
  reviewList.replaceChildren();

  permissions.forEach(permission => {
    const li = document.createElement("li");
    li.textContent = permission.charAt(0).toUpperCase() +
      permission.slice(1);
    reviewList.appendChild(li);
  });

  showCommunityStep(4);
});

// FINAL: ADD USER
document.getElementById("finishAddUser").addEventListener("click", async () => {
  if (!verifiedCommunityEmail) {
    alert("Please verify Gmail first.");
    return;
  }

  const email = document.getElementById("userEmail").value.trim();
  const role = document.querySelector(
    'input[name="userRole"]:checked'
  ).value;

  const permissions = [
    ...document.querySelectorAll(
      '#communityStep3 input[type="checkbox"]:checked'
    )
  ].map(input => input.value);

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/community/users`,
      {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({email, role, permissions})
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "User could not be added.");
    }

    alert("User added successfully!");
    verifiedCommunityEmail = false;

    communityPage.querySelectorAll(".community-step").forEach(step => {
      step.hidden = true;
    });

    document.getElementById("usersList").innerHTML = "";
    loadCommunityUsers();

  } catch (error) {
    alert(error.message);
  }
});

// LOAD TEAM MEMBERS
async function loadCommunityUsers() {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/community/users`
    );

    if (!response.ok) throw new Error("Could not load users.");

    const users = await response.json();
    const list = document.getElementById("usersList");
    list.replaceChildren();

    if (!users.length) {
      list.textContent = "No users added yet.";
      return;
    }

    users.forEach(user => {
      const row = document.createElement("div");
      row.className = "community-user-row";

      const email = document.createElement("span");
      email.textContent = user.email;

      const role = document.createElement("span");
      role.textContent = user.role;

      const status = document.createElement("span");
      status.textContent = user.status || "Active";

      row.append(email, role, status);
      list.appendChild(row);
    });
  } catch (error) {
    console.error("Community:", error);
  }
}

loadCommunityUsers();
// ==========================================
// CREATOR'S AI CHAT FUNCTION
// ==========================================

let aiConversationId = null;

const aiSendBtn = document.getElementById("aiSendBtn");
const aiUserInput = document.getElementById("aiUserInput");
const aiMessages = document.getElementById("aiMessages");
const aiStatus = document.getElementById("aiStatus");

function addAIMessage(message, sender) {
  const messageElement = document.createElement("div");
  messageElement.className = `ai-message ${sender}`;
  messageElement.textContent = message;
  aiMessages.appendChild(messageElement);
  aiMessages.scrollTop = aiMessages.scrollHeight;
}

async function sendAIMessage() {
  const query = aiUserInput.value.trim();

  if (!query || aiSendBtn.disabled) return;

  addAIMessage(query, "user");
  aiUserInput.value = "";
  aiSendBtn.disabled = true;
  aiStatus.textContent = "Creator's AI is thinking...";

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

    aiStatus.textContent = "";

  } catch (error) {
    addAIMessage(error.message || "Something went wrong. Please try again.", "bot");
    aiStatus.textContent = "Message failed.";
  } finally {
    aiSendBtn.disabled = false;
  }
}

if (aiSendBtn && aiUserInput) {
  aiSendBtn.addEventListener("click", sendAIMessage);

  aiUserInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendAIMessage();
    }
  });
}
// ===============================
// Creator's Shield Account Menu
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
  accountBtn.textContent = (user.name || "Account").trim().charAt(0).toUpperCase();
  accountBtn.title = user.name || "Account";

  accountName.textContent = `Logged in as ${user.name || "User"}`;
  accountEmail.textContent = user.email || "";

  accountLoginBtn.hidden = true;
  accountLogoutBtn.hidden = false;
  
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
  accountBtn.textContent = "Login";
  accountBtn.title = "Login";

  accountName.textContent = "You are not logged in";
  accountEmail.textContent = "";

  accountLoginBtn.hidden = false;
  accountLogoutBtn.hidden = true;
  
const settingsUserName = document.getElementById("settingsUserName");
const settingsUserEmail = document.getElementById("settingsUserEmail");

if (settingsUserName) {
  settingsUserName.textContent = "Not logged in";
}

if (settingsUserEmail) {
  settingsUserEmail.textContent = "Not available";
}

}

const settingsLogout = document.getElementById("settingsLogout");

if (settingsLogout) {
  settingsLogout.addEventListener("click", () => {
    window.location.href = `${API_BASE_URL}/auth/logout`;
  });
}


function closeAccountMenu() {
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

accountBtn.addEventListener("click", () => {
  if (!accountMenu.hidden) {
    closeAccountMenu();
    return;
  }

  accountMenu.hidden = false;

accountMenu.classList.add("open");
  accountBtn.setAttribute("aria-expanded", "true");
});

accountLoginBtn.addEventListener("click", () => {
  window.location.href = `${API_BASE_URL}/auth/google`;
});

accountLogoutBtn.addEventListener("click", () => {
  window.location.href = `${API_BASE_URL}/auth/logout`;
});

document.addEventListener("click", (event) => {
  if (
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

// Restore previously selected theme
const savedTheme = localStorage.getItem("creatorShieldTheme") || "dark";
applyTheme(savedTheme);

// Save and apply new theme
if (themeSelect) {
  themeSelect.addEventListener("change", () => {
    const selectedTheme = themeSelect.value;

    localStorage.setItem("creatorShieldTheme", selectedTheme);
    applyTheme(selectedTheme);

    if (typeof showToast === "function") {
      showToast(`${selectedTheme} theme applied`);
    }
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

    const platformFilter =
      analytics.querySelector("#analyticsPlatform");

    const dateFilter =
      analytics.querySelector("#analyticsDate");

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

    // Shared Analytics filter state.
    // This will be reusable when backend APIs are connected.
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
        if (view) {
          view.hidden = key !== tabName;
        }
      });

      tabs.forEach(tab => {
        const active = tab.dataset.analyticsTab === tabName;

        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
      });

      if (heading) {
        heading.textContent = headings[tabName][0];
      }

      if (description) {
        description.textContent = headings[tabName][1];
      }
    }

    // Tab switching
    tabs.forEach(tab => {
      tab.addEventListener("click", event => {
        event.preventDefault();
        switchTab(tab.dataset.analyticsTab);
      });
    });

    // Filter changes
    function handleFilters() {
      analyticsState.platform = platformFilter?.value || "all";
      analyticsState.dateRange = dateFilter?.value || "30";

      // Notify future Analytics API integration.
      analytics.dispatchEvent(
        new CustomEvent("creator-shield:analytics-filter-change", {
          detail: { ...analyticsState }
        })
      );
    }

    platformFilter?.addEventListener("change", handleFilters);
    dateFilter?.addEventListener("change", handleFilters);

    // Expose read-only access to current filter selections.
    analytics.getAnalyticsFilters = () => ({ ...analyticsState });

    // Mark initialization to prevent duplicate event listeners.
    analytics.dataset.initialized = "true";

    // Default tab
    switchTab("overview");

    console.log("Creator's Shield Analytics initialized.");
  }

  // Initialize after HTML is available.
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAnalytics, {
      once: true
    });
  } else {
    initAnalytics();
  }

})();
