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
async function loadUnifiedAnalytics(days = 30) {
  const response = await fetch(
    `${API_BASE_URL}/api/analytics/unified?days=${encodeURIComponent(days)}`,
    { credentials: "include" }
  );

  if (!response.ok) {
    throw new Error(`Unified analytics API error: ${response.status}`);
  }

  const data = await response.json();
  window.unifiedAnalyticsData = data;

  const youtube = data.platforms?.youtube;
  const instagram = data.platforms?.instagram;

  window.youtubeAnalyticsData = youtube?.status === "connected" ? {
    channel: {
      subscribers: youtube.currentAudience?.value ?? null,
      totalViews: youtube.totals?.views ?? null
    },
    totals: youtube.totals || {},
    content: youtube.content || [],
    contentNote: youtube.contentNote || null,
    analytics: {
      rows: (youtube.daily || []).map(item => [
        item.date,
        item.views,
        item.watchMinutes,
        item.subscribersGained,
        item.subscribersLost,
        item.likes,
        item.comments,
        item.shares
      ])
    },
    demographics: youtube.demographics || null
  } : null;

  window.instagramAnalyticsData = instagram?.status === "connected" ? {
    profile: {
      profile: {
        followers_count: instagram.currentAudience?.value ?? null
      }
    },
    views: instagram.totals?.views ?? null,
    reach: instagram.totals?.reach ?? null,
    interactions: instagram.totals?.interactions ?? null,
    accountsEngaged: instagram.totals?.accountsEngaged ?? null,
    daily: instagram.daily || [],
    dailyNote: instagram.dailyNote || null,
    performanceDaily: instagram.performanceDaily || [],
    performanceDailyNote: instagram.performanceDailyNote || null,
    content: instagram.content || [],
    contentNote: instagram.contentNote || null,
    contentLimit: instagram.contentLimit || 50,
    demographics: instagram.demographics || null
  } : null;

  return data;
}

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

  try {
    const data = await loadUnifiedAnalytics(30);
    const youtube = data.platforms?.youtube;
    const instagram = data.platforms?.instagram;

    const youtubeCard = document.querySelector('.card[data-platform="youtube"]');
    if (youtube?.status === "connected") {
      setCardState(
        youtubeCard,
        formatCount(youtube.totals?.views),
        "YouTube views (last 30 days)",
        `${formatCount(youtube.currentAudience?.value)} subscribers`
      );
    } else {
      setCardState(youtubeCard, "--", "YouTube unavailable", "Check Google login");
    }

    const instagramCard = document.querySelector('.card[data-platform="instagram"]');
    if (instagram?.status === "connected") {
      setCardState(
        instagramCard,
        formatCount(instagram.currentAudience?.value),
        "Instagram followers",
        `30-day views: ${formatCount(instagram.totals?.views)}`
      );
      let extra = instagramCard?.querySelector(".instagram-extra");
      if (instagramCard && !extra) {
        extra = document.createElement("small");
        extra.className = "instagram-extra";
        instagramCard.appendChild(extra);
      }
      if (extra) {
        extra.textContent = `30-day reach: ${instagram.totals?.reach ?? "Not available"} · Interactions: ${instagram.totals?.interactions ?? "Not available"}`;
      }
    } else {
      setCardState(instagramCard, "--", "Instagram unavailable", "Check account connection");
    }

    const rows = (youtube?.daily || []).slice().sort((a, b) =>
      String(a.date).localeCompare(String(b.date))
    );
    const canvas = document.getElementById("performanceChart");

    if (canvas && typeof Chart !== "undefined") {
      if (window.performanceChartInstance) window.performanceChartInstance.destroy();
      window.performanceChartInstance = new Chart(canvas, {
        type: "line",
        data: {
          labels: rows.map(row => new Date(`${row.date}T00:00:00`).toLocaleDateString("en-IN", {
            day: "numeric", month: "short"
          })),
          datasets: [{
            label: "YouTube views (last 30 days)",
            data: rows.map(row => Number(row.views || 0)),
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
            y: { beginAtZero: true, ticks: { precision: 0, color: "#8da4b8" }, grid: { color: "rgba(141,164,184,0.15)" } },
            x: { ticks: { color: "#8da4b8" }, grid: { display: false } }
          },
          plugins: { legend: { labels: { color: "#ffffff" } } }
        }
      });
    }

    window.dispatchEvent(new Event("creator-shield:data-updated"));
  } catch (error) {
    console.error("Unified dashboard analytics error:", error);
    setCardState(document.querySelector('.card[data-platform="youtube"]'), "--", "Analytics unavailable", "Check login and try again");
    setCardState(document.querySelector('.card[data-platform="instagram"]'), "--", "Analytics unavailable", "Check account connection");
    window.unifiedAnalyticsData = null;
    window.youtubeAnalyticsData = null;
    window.instagramAnalyticsData = null;
    window.dispatchEvent(new Event("creator-shield:data-updated"));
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
  const communityApi = `${API_BASE_URL}/api/community`;

  const openAddUser = document.getElementById("openAddUser");
  const usersList = document.getElementById("usersList");
  const userEmail = document.getElementById("userEmail");
  const userOtp = document.getElementById("userOtp");
  const sendOtpBtn = document.getElementById("sendOtpBtn");
  const verifyOtpBtn = document.getElementById("verifyOtpBtn");
  const otpArea = document.getElementById("otpArea");
  const verificationStatus = document.getElementById("verificationStatus");
  const gmailNext = document.getElementById("gmailNext");
  const roleNext = document.getElementById("roleNext");
  const permissionNext = document.getElementById("permissionNext");
  const finishAddUser = document.getElementById("finishAddUser");
const editMemberPanel = document.getElementById("editMemberPanel");
const editMemberEmail = document.getElementById("editMemberEmail");
const editMemberRole = document.getElementById("editMemberRole");
const editPermissionInputs = document.querySelectorAll(".editPermission");
const cancelEditMember = document.getElementById("cancelEditMember");
const saveEditMember = document.getElementById("saveEditMember");

let editingMemberId = null;
  let verifiedEmail = "";

  const steps = [1, 2, 3, 4].map(number =>
    document.getElementById(`communityStep${number}`)
  );

  function showCommunityStep(number) {
    steps.forEach((step, index) => {
      if (step) step.hidden = index + 1 !== number;
    });
  }

  async function communityRequest(path, options = {}) {
    const response = await fetch(`${communityApi}${path}`, {
      credentials: "include",
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {})
      }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || `Request failed (${response.status})`);
    }

    return data;
  }

  
function createMemberElement(member) {
  const wrapper = document.createElement("div");
  wrapper.className = "community-member";

  const details = document.createElement("div");

  const name = document.createElement("strong");
  name.textContent = member.name || member.email;

  const email = document.createElement("p");
  email.textContent = member.email;

  const role = document.createElement("small");
  role.textContent = `Role: ${member.role}`;

  details.append(name, email, role);

  const permissions = document.createElement("small");
  permissions.textContent =
    `Permissions: ${(member.permissions || []).join(", ") || "None"}`;

  wrapper.append(details, permissions);

  if (member.role !== "Owner") {
    // EDIT BUTTON
    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";

    editButton.addEventListener("click", () => {
      editingMemberId = member._id;

      editMemberEmail.textContent = member.email;
      editMemberRole.value = member.role;

      editPermissionInputs.forEach(input => {
        input.checked = (member.permissions || []).includes(input.value);
      });

      document.querySelectorAll(".community-step").forEach(step => {
        step.hidden = true;
      });

      editMemberPanel.hidden = false;
    });

    // REMOVE BUTTON
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Remove";

    removeButton.addEventListener("click", async () => {
      if (!confirm(`Remove ${member.email} from Community?`)) return;

      try {
        await communityRequest(`/members/${member._id}`, {
          method: "DELETE"
        });

        showToast("Member removed successfully");
        await loadCommunityMembers();
      } catch (error) {
        showToast(error.message);
      }
    });

    wrapper.append(editButton, removeButton);
  }

  return wrapper;
}


cancelEditMember.addEventListener("click", () => {
  editingMemberId = null;
  editMemberPanel.hidden = true;
  usersList.hidden = false;
});

saveEditMember.addEventListener("click", async () => {
  if (!editingMemberId) return;

  const selectedPermissions = Array.from(editPermissionInputs)
    .filter(input => input.checked)
    .map(input => input.value);

  try {
    await communityRequest(`/members/${editingMemberId}`, {
      method: "PATCH",
      body: JSON.stringify({
        role: editMemberRole.value,
        permissions: selectedPermissions
      })
    });

    showToast("Member updated successfully");

    editingMemberId = null;
    editMemberPanel.hidden = true;
    usersList.hidden = false;

    await loadCommunityMembers();
  } catch (error) {
    showToast(error.message);
  }
});

  async function loadCommunityMembers() {
    if (!usersList) return;

    usersList.textContent = "Loading members...";

    try {
      const data = await communityRequest("/members");

      usersList.innerHTML = "";

      if (!data.members || data.members.length === 0) {
        usersList.textContent = "No users added yet.";
        return;
      }

      data.members.forEach(member => {
        usersList.appendChild(createMemberElement(member));
      });
    } catch (error) {
      usersList.textContent = error.message;
    }
  }

  openAddUser?.addEventListener("click", () => {
    verifiedEmail = "";

    if (userEmail) userEmail.value = "";
    if (userOtp) userOtp.value = "";
    if (otpArea) otpArea.hidden = true;
    if (gmailNext) gmailNext.disabled = true;
    if (verificationStatus) verificationStatus.textContent = "";

    showCommunityStep(1);
  });

  sendOtpBtn?.addEventListener("click", async () => {
    const email = userEmail?.value.trim().toLowerCase();

    if (!email) {
      showToast("Enter a Gmail address first");
      return;
    }

    sendOtpBtn.disabled = true;
    sendOtpBtn.textContent = "Sending...";

    try {
      const data = await communityRequest("/send-otp", {
        method: "POST",
        body: JSON.stringify({ email })
      });

      if (otpArea) otpArea.hidden = false;
      if (verificationStatus) {
        verificationStatus.textContent = data.message || "OTP sent.";
      }

      showToast("Verification code sent");
    } catch (error) {
      showToast(error.message);
      if (verificationStatus) verificationStatus.textContent = error.message;
    } finally {
      sendOtpBtn.disabled = false;
      sendOtpBtn.textContent = "Send OTP";
    }
  });

  verifyOtpBtn?.addEventListener("click", async () => {
    const email = userEmail?.value.trim().toLowerCase();
    const otp = userOtp?.value.trim();

    if (!email || !otp) {
      showToast("Enter your email and OTP");
      return;
    }

    verifyOtpBtn.disabled = true;
    verifyOtpBtn.textContent = "Verifying...";

    try {
      const data = await communityRequest("/verify-otp", {
        method: "POST",
        body: JSON.stringify({ email, otp })
      });

      verifiedEmail = email;

      if (verificationStatus) {
        verificationStatus.textContent = data.message || "Email verified.";
      }

      if (gmailNext) gmailNext.disabled = false;

      showToast("Email verified successfully");
    } catch (error) {
      showToast(error.message);
      if (verificationStatus) verificationStatus.textContent = error.message;
    } finally {
      verifyOtpBtn.disabled = false;
      verifyOtpBtn.textContent = "Verify OTP";
    }
  });

  gmailNext?.addEventListener("click", () => {
    if (!verifiedEmail) {
      showToast("Verify the email first");
      return;
    }

    showCommunityStep(2);
  });

  roleNext?.addEventListener("click", () => {
    const selectedRole = document.querySelector(
      'input[name="userRole"]:checked'
    );

    if (!selectedRole) {
      showToast("Select a role");
      return;
    }

    showCommunityStep(3);
  });

  permissionNext?.addEventListener("click", () => {
    const selectedRole = document.querySelector(
      'input[name="userRole"]:checked'
    );

    const selectedPermissions = [
      ...document.querySelectorAll(
        "#communityStep3 input[type='checkbox']:checked"
      )
    ].map(input => input.value);

    const reviewEmail = document.getElementById("reviewEmail");
    const reviewRole = document.getElementById("reviewRole");
    const reviewPermissions = document.getElementById("reviewPermissions");

    if (reviewEmail) reviewEmail.textContent = verifiedEmail;
    if (reviewRole) reviewRole.textContent = selectedRole?.value || "Viewer";

    if (reviewPermissions) {
      reviewPermissions.innerHTML = "";

      selectedPermissions.forEach(permission => {
        const item = document.createElement("li");
        item.textContent = permission;
        reviewPermissions.appendChild(item);
      });
    }

    showCommunityStep(4);
  });

  document.querySelectorAll(".backStep").forEach(button => {
    button.addEventListener("click", () => {
      showCommunityStep(Number(button.dataset.back));
    });
  });

  finishAddUser?.addEventListener("click", async () => {
    const selectedRole = document.querySelector(
      'input[name="userRole"]:checked'
    );

    const permissions = [
      ...document.querySelectorAll(
        "#communityStep3 input[type='checkbox']:checked"
      )
    ].map(input => input.value);

    if (!verifiedEmail || !selectedRole) {
      showToast("Complete the verification and role selection first");
      return;
    }

    finishAddUser.disabled = true;
    finishAddUser.textContent = "Adding...";

    try {
      await communityRequest("/members", {
        method: "POST",
        body: JSON.stringify({
          email: verifiedEmail,
          role: selectedRole.value,
          permissions
        })
      });

      showToast("Community member added successfully");

      steps.forEach(step => {
        if (step) step.hidden = true;
      });

      verifiedEmail = "";
      await loadCommunityMembers();
    } catch (error) {
      showToast(error.message);
    } finally {
      finishAddUser.disabled = false;
      finishAddUser.textContent = "Add User";
    }
  });

  loadCommunityMembers();
}

// CREATOR'S AI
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

  if (!query || !aiSendBtn || aiSendBtn.disabled) return;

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

// CREATOR'S SHIELD ACCOUNT MENU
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
    const returnTo = encodeURIComponent(window.location.origin);
    window.location.href = `${API_BASE_URL}/auth/logout?returnTo=${returnTo}`;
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
    const returnTo = encodeURIComponent(window.location.origin);
    window.location.href = `${API_BASE_URL}/auth/google?returnTo=${returnTo}`;
  });
}

if (accountLogoutBtn) {
  accountLogoutBtn.addEventListener("click", () => {
    const returnTo = encodeURIComponent(window.location.origin);
    window.location.href = `${API_BASE_URL}/auth/logout?returnTo=${returnTo}`;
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


async function refreshInstagramConnectionStatus() {
  const status = document.getElementById("instagramConnectionStatus");
  const button = document.getElementById("instagramConnectBtn");
  if (!status || !button) return;
  try {
    const response = await fetch(`${API_BASE_URL}/api/instagram/status`, { credentials: "include" });
    if (!response.ok) throw new Error("Login required");
    const data = await response.json();
    status.textContent = data.connected
      ? `Connected ${data.username ? "as @" + data.username : ""}`
      : "Not connected";
    button.textContent = data.connected ? "Reconnect Instagram" : "Connect Instagram";
  } catch {
    status.textContent = "Log in with Google first";
    button.textContent = "Connect Instagram";
  }
}
const instagramConnectBtn = document.getElementById("instagramConnectBtn");
if (instagramConnectBtn) {
  instagramConnectBtn.addEventListener("click", () => {
    window.location.href = `${API_BASE_URL}/auth/instagram`;
  });
}

// Check login status when the page loads
checkAuthStatus();
refreshInstagramConnectionStatus();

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
   CREATOR'S SHIELD - ANALYTICS
   Uses data returned by existing APIs.
========================================== */

(function () {
  "use strict";

  const analyticsPage = document.getElementById("analyticsPage");
  if (!analyticsPage) return;

  const views = {
    overview: document.getElementById("overviewView"),
    content: document.getElementById("contentView"),
    audience: document.getElementById("audienceView")
  };

  const heading = document.getElementById("analyticsHeading");
  const description = document.getElementById("analyticsDescription");
  const platformFilter = document.getElementById("analyticsPlatform");
  const dateFilter = document.getElementById("analyticsDate");

  const tabCopy = {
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

  function selectedPlatform() {
    return platformFilter?.value || "all";
  }

  function selectedDays() {
    return Number(dateFilter?.value || 30);
  }

  function numberOrNull(value) {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function displayNumber(value) {
    if (value === null || value === undefined) return "Not available";
    return Number(value).toLocaleString("en-IN");
  }

  function setText(selector, value) {
    analyticsPage.querySelectorAll(selector).forEach(element => {
      element.textContent = value;
    });
  }

  function youtubeData() {
    return window.youtubeAnalyticsData || null;
  }

  function instagramData() {
    return window.instagramAnalyticsData || null;
  }

  function youtubeViews() {
    return numberOrNull(youtubeData()?.channel?.totalViews);
  }

  function youtubeSubscribers() {
    return numberOrNull(youtubeData()?.channel?.subscribers);
  }

  function instagramFollowers() {
    return numberOrNull(instagramData()?.profile?.profile?.followers_count);
  }

  function instagramViews() {
    return numberOrNull(instagramData()?.views);
  }

  function instagramReach() {
    return numberOrNull(instagramData()?.reach);
  }

  function instagramInteractions() {
    return numberOrNull(instagramData()?.interactions);
  }

  function metricFor(platform, metric) {
    if (platform === "youtube") {
      const totals = youtubeData()?.totals || {};
      if (metric === "views") return youtubeViews();
      if (metric === "followers") return youtubeSubscribers();
      if (metric === "likes") return numberOrNull(totals.likes);
      if (metric === "comments") return numberOrNull(totals.comments);
      if (metric === "shares") return numberOrNull(totals.shares);
      if (metric === "engagement") {
        return ["likes", "comments", "shares"].every(key => numberOrNull(totals[key]) !== null)
          ? Number(totals.likes) + Number(totals.comments) + Number(totals.shares)
          : null;
      }
      return null;
    }

    if (platform === "instagram") {
      if (metric === "views") return instagramViews();
      if (metric === "followers") return instagramFollowers();
      if (metric === "reach" || metric === "likes") return instagramReach();
      if (metric === "engagement" || metric === "interactions") return instagramInteractions();
      if (metric === "accountsEngaged" || metric === "comments") return numberOrNull(instagramData()?.accountsEngaged);
      if (metric === "shares") {
        const reach = instagramReach();
        const interactions = instagramInteractions();
        return reach !== null && reach > 0 && interactions !== null
          ? Number((interactions / reach * 100).toFixed(2))
          : null;
      }
      return null;
    }

    if (platform === "facebook" || platform === "x") return null;

    // Platform metrics have different definitions and must not be added together.
    return null;
  }

  function renderMetricCards() {
    const platform = selectedPlatform();
    const audienceLabel = platform === "youtube"
      ? "Total Subscribers"
      : platform === "instagram"
        ? "Total Followers"
        : "Subscribers / Followers";
    setText("#audienceCountLabel", audienceLabel);

    const overviewLabels = platform === "instagram"
      ? { likes: "Reach", comments: "Accounts Engaged", shares: "Engagement Rate" }
      : { likes: "Likes", comments: "Comments", shares: "Shares" };
    Object.entries(overviewLabels).forEach(([metric, label]) => {
      const span = analyticsPage.querySelector(`[data-metric="${metric}"]`)?.closest(".analytics-card")?.querySelector("span");
      if (span) span.textContent = label;
    });

    ["views", "engagement", "followers", "likes", "comments", "shares"].forEach(metric => {
      const value = metricFor(platform, metric);
      const isCrossPlatformMetric = platform === "all" &&
        ["views", "engagement", "followers"].includes(metric);

      setText(
        `[data-metric="${metric}"]`,
        isCrossPlatformMetric
          ? "Compare below"
          : platform === "instagram" && metric === "shares"
            ? (value === null ? "Not available" : `${displayNumber(value)}%`)
            : displayNumber(value)
      );

      const change = analyticsPage.querySelector(`[data-change="${metric}"]`);
      if (change) {
        if (isCrossPlatformMetric) {
          change.textContent = "YouTube and Instagram shown separately";
        } else if (platform === "instagram" && metric === "likes") {
          change.textContent = "Accounts reached in selected period";
        } else if (platform === "instagram" && metric === "comments") {
          change.textContent = "Unique accounts engaged in selected period";
        } else if (platform === "instagram" && metric === "shares") {
          change.textContent = "Interactions ÷ reach · calculated rate";
        } else {
          change.textContent = value === null
            ? "Not available from connected API"
            : "Connected platform data";
        }
      }
    });

    const breakdownLabels = platform === "instagram"
      ? { likes: "Reach", comments: "Accounts Engaged", shares: "Engagement Rate" }
      : { likes: "Likes", comments: "Comments", shares: "Shares" };
    const breakdownHeading = document.querySelector("#engagementBreakdown")?.closest(".analytics-panel");
    if (breakdownHeading) {
      const title = breakdownHeading.querySelector("h3");
      const note = breakdownHeading.querySelector("p");
      if (title) title.textContent = platform === "instagram" ? "Instagram Reach & Engagement" : "Engagement Breakdown";
      if (note) note.textContent = platform === "instagram"
        ? "Meta-reported account metrics; engagement rate is calculated."
        : "Audience interaction summary";
    }
    ["likes", "comments", "shares"].forEach(metric => {
      const value = platform === "all"
        ? null
        : metricFor(platform, metric);
      const item = analyticsPage.querySelector(`[data-breakdown="${metric}"]`);
      if (item) {
        const label = item.parentElement?.querySelector("span");
        if (label) label.textContent = breakdownLabels[metric];
        item.textContent = platform === "all" ? "See comparison" :
          (platform === "instagram" && metric === "shares"
            ? (value === null ? "Not available" : `${displayNumber(value)}%`)
            : displayNumber(value));
      }
    });

    analyticsPage.querySelectorAll("[data-extra-platform]").forEach(card => {
      card.hidden = platform !== card.dataset.extraPlatform;
    });
    const youtubeTotals = youtubeData()?.totals || {};
    setText(
      '[data-extra-metric="watchHours"]',
      youtubeData() ? (Number(youtubeTotals.watchMinutes || 0) / 60).toLocaleString("en-IN", { maximumFractionDigits: 1 }) : "Not available"
    );
    setText('[data-extra-metric="subscribersGained"]', displayNumber(numberOrNull(youtubeTotals.subscribersGained)));
    setText('[data-extra-metric="subscribersLost"]', displayNumber(numberOrNull(youtubeTotals.subscribersLost)));

    const engagementNote = analyticsPage.querySelector('[data-change="engagement"]');
    if (engagementNote && platform === "youtube") {
      engagementNote.textContent = "Likes + comments + shares in selected period";
    }
  }

  function renderCrossPlatformComparison() {
    const panel = document.getElementById("crossPlatformComparison");
    if (panel) panel.hidden = selectedPlatform() !== "all";
    const body = document.getElementById("crossPlatformComparisonTable");
    if (!body) return;

    const platforms = [
      ["YouTube", window.unifiedAnalyticsData?.platforms?.youtube],
      ["Instagram", window.unifiedAnalyticsData?.platforms?.instagram],
      ["Facebook", null],
      ["X", null]
    ];
    const read = (platform, getter) => {
      if (!platform || platform.status !== "connected") return "Not connected";
      const result = getter(platform);
      return result === null || result === undefined ? "Not available" : displayNumber(result);
    };
    const youtubeInteractions = item => {
      const t = item.totals || {};
      const values = ["likes", "comments", "shares"].map(key => numberOrNull(t[key]));
      return values.every(value => value !== null) ? values.reduce((sum, value) => sum + value, 0) : null;
    };
    const rows = [
      ["Views · selected period", item => numberOrNull(item.totals?.views), item => numberOrNull(item.totals?.views), null, null,
        "Views are platform-defined; compare directionally, not as perfectly identical measurements."],
      ["Current audience", item => numberOrNull(item.currentAudience?.value), item => numberOrNull(item.currentAudience?.value), null, null,
        "YouTube subscribers and Instagram followers are current audience counts, not period growth."],
      ["Interactions · selected period", youtubeInteractions, item => numberOrNull(item.totals?.interactions), null, null,
        "YouTube = likes + comments + shares. Instagram = Meta-reported total interactions; definitions may differ."],
      ["Reach · selected period", () => null, item => numberOrNull(item.totals?.reach), null, null,
        "Instagram reach is reported by Meta. Reach is not returned by this YouTube integration."],
      ["Accounts engaged · selected period", () => null, item => numberOrNull(item.totals?.accountsEngaged), null, null,
        "Instagram unique accounts engaged; not directly equivalent to YouTube interactions."],
      ["Watch time · hours", item => {
        const minutes = numberOrNull(item.totals?.watchMinutes);
        return minutes === null ? null : minutes / 60;
      }, () => null, null, null,
        "YouTube watch time is reported in hours here; the current Instagram account insights response has no equivalent."],
      ["Subscribers gained · selected period", item => numberOrNull(item.totals?.subscribersGained), () => null, null, null,
        "YouTube subscriber gains. Instagram follows gained are not currently included in this integration."]
    ];
    body.innerHTML = "";
    rows.forEach(([label, yt, ig, fb, x, note]) => {
      const tr = document.createElement("tr");
      const cells = [
        label,
        read(platforms[0][1], yt),
        read(platforms[1][1], ig),
        fb === null ? "Not connected" : read(platforms[2][1], fb),
        x === null ? "Not connected" : read(platforms[3][1], x),
        note
      ];
      cells.forEach(value => {
        const td = document.createElement("td");
        td.textContent = value;
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
  }

  function renderPlatformStatus() {
    const statuses = {
      youtube: youtubeData() ? "Connected" : "Unavailable",
      instagram: instagramData() ? "Connected" : "Unavailable",
      facebook: "Not Connected",
      x: "Not Connected"
    };

    Object.entries(statuses).forEach(([platform, status]) => {
      setText(`[data-platform-status="${platform}"]`, status);

      const element = analyticsPage.querySelector(
        `[data-platform-status="${platform}"]`
      );

      if (element) {
        element.classList.toggle("status-connected", status === "Connected");
        element.classList.toggle("status-pending", status !== "Connected");
      }
    });
  }

  function filteredYouTubeRows() {
    const rows = [...(youtubeData()?.analytics?.rows || [])]
      .filter(row => Array.isArray(row) && row.length >= 2)
      .sort((a, b) => String(a[0]).localeCompare(String(b[0])));

    const days = selectedDays();

    if (!rows.length || !Number.isFinite(days) || days >= 365) {
      return rows;
    }

    const latestDate = new Date(`${rows[rows.length - 1][0]}T00:00:00`);

    if (Number.isNaN(latestDate.getTime())) return rows;

    const cutoff = new Date(latestDate);
    cutoff.setDate(cutoff.getDate() - days + 1);

    return rows.filter(row => {
      const date = new Date(`${row[0]}T00:00:00`);
      return !Number.isNaN(date.getTime()) &&
        date >= cutoff &&
        date <= latestDate;
    });
  }

  function renderPerformanceChart() {
    const container = document.getElementById("analyticsPerformanceChart");
    if (!container) return;

    if (window.creatorShieldPerformanceChart) {
      window.creatorShieldPerformanceChart.destroy();
      window.creatorShieldPerformanceChart = null;
    }

    container.innerHTML = "";

    const platform = selectedPlatform();

    if (platform === "all") {
      const youtubeRows = filteredYouTubeRows();
      const instagramRows = (instagramData()?.performanceDaily || [])
        .slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
      const youtubeMap = new Map(youtubeRows.map(row => [String(row[0]), Number(row[1]) || 0]));
      const instagramMap = new Map(instagramRows.map(point => [String(point.date), Number(point.views) || 0]));
      const dates = [...new Set([...youtubeMap.keys(), ...instagramMap.keys()])].sort();
      if (!dates.length) {
        container.textContent = "No comparable daily views history is available. YouTube and Instagram account totals remain available in the comparison table above.";
        return;
      }
      if (typeof Chart === "undefined") {
        container.textContent = "Chart library is not available.";
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.id = "analyticsPerformanceCanvas";
      container.appendChild(canvas);
      window.creatorShieldPerformanceChart = new Chart(canvas, {
        type: "line",
        data: {
          labels: dates.map(date => new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })),
          datasets: [{
            label: "YouTube views",
            data: dates.map(date => youtubeMap.has(date) ? youtubeMap.get(date) : null),
            borderColor: "#ff713e", backgroundColor: "rgba(255,113,62,0.12)",
            borderWidth: 2, tension: 0.3, spanGaps: false
          }, {
            label: "Instagram views",
            data: dates.map(date => instagramMap.has(date) ? instagramMap.get(date) : null),
            borderColor: "#8b7cf6", backgroundColor: "rgba(139,124,246,0.12)",
            borderWidth: 2, tension: 0.3, spanGaps: false
          }]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { labels: { color: "#dbeafe" } } },
          scales: {
            y: { beginAtZero: true, ticks: { precision: 0 } },
            x: { ticks: { maxTicksLimit: 10 } }
          }
        }
      });
      return;
    }

    if (platform === "instagram") {
      const history = instagramData()?.performanceDaily || [];
      if (!history.length) {
        container.textContent = instagramData()?.performanceDailyNote ||
          "Daily Instagram views are not available for this period.";
        return;
      }
      if (typeof Chart === "undefined") {
        container.textContent = "Chart library is not available.";
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.id = "analyticsPerformanceCanvas";
      container.appendChild(canvas);
      window.creatorShieldPerformanceChart = new Chart(canvas, {
        type: "line",
        data: {
          labels: history.map(point => new Date(`${point.date}T00:00:00`).toLocaleDateString("en-IN", {
            day: "numeric", month: "short"
          })),
          datasets: [{
            label: "Instagram views",
            data: history.map(point => Number(point.views || 0)),
            borderColor: "#8b7cf6",
            backgroundColor: "rgba(139, 124, 246, 0.16)",
            borderWidth: 3,
            fill: true,
            tension: 0.3,
            pointRadius: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
        }
      });
      return;
    }

    if (platform === "facebook" || platform === "x") {
      container.textContent =
        "Connect this platform to view performance data.";
      return;
    }

    let rows = filteredYouTubeRows();
    let zeroActivity = false;

    // A connected channel can legitimately return no daily rows when it has
    // recorded no views in the selected reporting window. Render that as a
    // flat zero line instead of an empty chart.
    if (!rows.length && youtubeData()) {
      const period = window.unifiedAnalyticsData?.period;
      const start = period?.startDate ? new Date(`${period.startDate}T00:00:00Z`) : null;
      const end = period?.endDate ? new Date(`${period.endDate}T00:00:00Z`) : null;

      if (start && end && !Number.isNaN(start.getTime()) &&
          !Number.isNaN(end.getTime()) && end >= start) {
        rows = [];
        const cursor = new Date(start);
        while (cursor <= end && rows.length < 366) {
          rows.push([cursor.toISOString().slice(0, 10), 0]);
          cursor.setUTCDate(cursor.getUTCDate() + 1);
        }
        zeroActivity = rows.length > 0;
      }
    }

    if (!rows.length) {
      container.textContent =
        "No historical YouTube performance data available for this period.";
      return;
    }

    if (typeof Chart === "undefined") {
      container.textContent = "Chart library is not available.";
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.id = "analyticsPerformanceCanvas";
    container.appendChild(canvas);

    const labels = rows.map(row => {
      const date = new Date(`${row[0]}T00:00:00`);

      return Number.isNaN(date.getTime())
        ? String(row[0])
        : date.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short"
          });
    });

    const values = rows.map(row => Number(row[1]) || 0);

    window.creatorShieldPerformanceChart = new Chart(canvas, {
      type: "line",
      data: {
        labels,
        datasets: [{
          label: zeroActivity ? "YouTube views (no activity reported)" : "YouTube views",
          data: values,
          borderColor: "#ff713e",
          backgroundColor: "rgba(255, 113, 62, 0.15)",
          borderWidth: 3,
          fill: true,
          tension: 0.35,
          pointRadius: 2,
          pointBackgroundColor: "#ff713e"
        }, {
          label: "Likes + comments + shares",
          data: rows.map(row => Number(row[5] || 0) + Number(row[6] || 0) + Number(row[7] || 0)),
          borderColor: "#36c5f0",
          backgroundColor: "rgba(54, 197, 240, 0.08)",
          borderWidth: 2,
          fill: false,
          tension: 0.3,
          pointRadius: 1,
          yAxisID: "engagement"
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            position: "left",
            ticks: { precision: 0 }
          },
          engagement: {
            beginAtZero: true,
            position: "right",
            grid: { drawOnChartArea: false },
            ticks: { precision: 0 }
          },
          x: { ticks: { maxTicksLimit: 10 } }
        }
      }
    });
  }

  function renderTopContentUnavailable() {
    const topContentTable = document.getElementById("topContentTable");
    const rankingTable = document.getElementById("contentRankingTable");

    if (topContentTable) {
      const videos = youtubeData()?.content || [];
      const platform = selectedPlatform();
      topContentTable.innerHTML = "";

      if (platform !== "youtube") {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 5;
        cell.textContent = platform === "instagram"
          ? "Instagram media-level ranking is not included in this overview phase."
          : "Select YouTube to view YouTube's top content. Cross-platform content ranking will be handled in the All Platforms phase.";
        row.appendChild(cell);
        topContentTable.appendChild(row);
      } else if (videos.length) {
        videos.slice(0, 5).forEach(video => {
          const row = document.createElement("tr");
          const titleCell = document.createElement("td");
          const link = document.createElement("a");
          link.href = video.url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = video.title || "YouTube video";
          titleCell.appendChild(link);

          const platformCell = document.createElement("td");
          platformCell.textContent = "YouTube";
          const viewsCell = document.createElement("td");
          viewsCell.textContent = displayNumber(video.views);
          const likesCell = document.createElement("td");
          likesCell.textContent = displayNumber(video.likes);
          const engagementCell = document.createElement("td");
          engagementCell.textContent = displayNumber(
            Number(video.likes || 0) + Number(video.comments || 0) + Number(video.shares || 0)
          );
          row.append(titleCell, platformCell, viewsCell, likesCell, engagementCell);
          topContentTable.appendChild(row);
        });
      } else {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 5;
        cell.textContent = youtubeData()?.contentNote ||
          "No YouTube video-level analytics were returned for this period.";
        row.appendChild(cell);
        topContentTable.appendChild(row);
      }
    }

    if (rankingTable) {
      rankingTable.  function renderContentView() {
    const platform = selectedPlatform();
    const youtubeItems = (youtubeData()?.content || []).map(item => ({
      ...item, platform: "YouTube", type: "Video",
      title: item.title || "YouTube video",
      link: item.url || null
    }));
    const instagramItems = (instagramData()?.content || []).map(item => ({
      ...item, platform: "Instagram",
      type: String(item.type || item.mediaType || "OTHER").toUpperCase(),
      link: item.permalink || null
    }));
    let items = platform === "youtube" ? youtubeItems
      : platform === "instagram" ? instagramItems
      : [...youtubeItems, ...instagramItems];

    const postsValue = items.length;
    const viewsValue = platform === "youtube"
      ? youtubeItems.reduce((sum, item) => sum + Number(item.views || 0), 0)
      : null;
    const engagementValue = platform === "youtube"
      ? youtubeItems.reduce((sum, item) => sum + Number(item.likes || 0) + Number(item.comments || 0) + Number(item.shares || 0), 0)
      : platform === "instagram"
        ? instagramItems.reduce((sum, item) => sum + Number(item.likes || 0) + Number(item.comments || 0), 0)
        : null;
    const bestItem = platform === "instagram"
      ? instagramItems.slice().sort((a, b) => (Number(b.likes || 0) + Number(b.comments || 0)) - (Number(a.likes || 0) + Number(a.comments || 0)))[0]
      : youtubeItems.slice().sort((a, b) => Number(b.views || 0) - Number(a.views || 0))[0];

    setText('[data-content-metric="posts"]', displayNumber(postsValue));
    setText('[data-content-metric="views"]', viewsValue === null ? "Not available" : displayNumber(viewsValue));
    setText('[data-content-metric="engagement"]', engagementValue === null ? "Not comparable" : displayNumber(engagementValue));
    setText('[data-content-metric="bestContent"]', bestItem ? (bestItem.title || "Available") : "Not available");

    const metricNotes = {
      posts: platform === "all" ? "Items returned by connected APIs; not lifetime totals." : "Items returned by the platform API; not lifetime totals.",
      views: platform === "instagram" ? "Media-level views are not included in the current Instagram response." : platform === "all" ? "YouTube video views only; Instagram media views are unavailable." : "Views across the returned top YouTube videos.",
      engagement: platform === "instagram" ? "Likes + comments across returned Instagram media." : platform === "youtube" ? "Likes + comments + shares across returned YouTube videos." : "Platform definitions differ; use the table for separate metrics.",
      bestContent: platform === "instagram" ? "Highest likes + comments among returned media." : "Highest views among returned YouTube videos."
    };
    Object.entries(metricNotes).forEach(([key, note]) => {
      const value = analyticsPage.querySelector('[data-content-metric="' + key + '"]');
      const small = value?.closest(".analytics-card")?.querySelector("small");
      if (small) small.textContent = note;
    });

    const typeCounts = { videos: 0, reels: 0, images: 0 };
    items.forEach(item => {
      const type = String(item.type || item.mediaType || "").toUpperCase();
      if (item.platform === "YouTube") typeCounts.videos += 1;
      else if (type.includes("REEL")) typeCounts.reels += 1;
      else if (type.includes("VIDEO")) typeCounts.videos += 1;
      else if (type.includes("IMAGE") || type.includes("CAROUSEL")) typeCounts.images += 1;
    });
    const typeBox = document.getElementById("contentTypeBreakdown");
    if (typeBox) {
      const values = [typeCounts.videos, typeCounts.reels, typeCounts.images];
      typeBox.querySelectorAll("b").forEach((node, index) => {
        node.textContent = displayNumber(values[index] || 0);
      });
    }

    const ranking = document.getElementById("contentRankingTable");
    if (ranking) {
      ranking.innerHTML = "";
      items.sort((a, b) => {
        const scoreA = a.platform === "YouTube" ? Number(a.views || 0) : Number(a.likes || 0) + Number(a.comments || 0);
        const scoreB = b.platform === "YouTube" ? Number(b.views || 0) : Number(b.likes || 0) + Number(b.comments || 0);
        return scoreB - scoreA;
      });
      if (!items.length) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 6;
        cell.textContent = youtubeData()?.contentNote || instagramData()?.contentNote || "No content-level data was returned for this selection.";
        row.appendChild(cell);
        ranking.appendChild(row);
      } else {
        items.forEach(item => {
          const row = document.createElement("tr");
          const titleCell = document.createElement("td");
          if (item.link) {
            const link = document.createElement("a");
            link.href = item.link;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = item.title || "Untitled content";
            titleCell.appendChild(link);
          } else titleCell.textContent = item.title || "Untitled content";
          [titleCell, item.platform,
            item.views === null || item.views === undefined ? "Not available" : displayNumber(item.views),
            item.likes === null || item.likes === undefined ? "Not available" : displayNumber(item.likes),
            item.comments === null || item.comments === undefined ? "Not available" : displayNumber(item.comments),
            item.shares === null || item.shares === undefined ? "Not available" : displayNumber(item.shares)
          ].forEach(value => {
            const cell = value instanceof HTMLElement ? value : document.createElement("td");
            if (!(value instanceof HTMLElement)) cell.textContent = value;
            row.appendChild(cell);
          });
          ranking.appendChild(row);
        });
      }
    }

    setText("#audienceRetention", "Not available");
    const retentionProgress = document.getElementById("retentionProgress");
    if (retentionProgress) retentionProgress.style.width = "0%";
    const retentionText = document.querySelector("#audienceRetention")?.closest(".analytics-panel")?.querySelector("p");
    if (retentionText) retentionText.textContent = "Audience retention is not provided by the current connected API response.";
  }
nProgress");

    if (retentionProgress) {
      retentionProgress.style.width = "0%";
    }

    renderTopContentUnavailable();
  }

  function renderAudienceView() {
    const platform = selectedPlatform();
    setText(
      "#audienceCountLabel",
      platform === "youtube"
        ? "Total Subscribers"
        : platform === "instagram"
          ? "Total Followers"
          : "Subscribers / Followers"
    );

    const growthDescription = document.querySelector("#audienceGrowthChart")?.parentElement?.querySelector("p");
    if (growthDescription) {
      growthDescription.textContent = platform === "youtube"
        ? "Daily subscriber history during the selected period."
        : "Daily Instagram follower count during the selected period.";
    }

    ["followers", "reach", "views", "accountsEngaged", "interactions"].forEach(metric => {
      setText(
        `[data-audience-metric="${metric}"]`,
        displayNumber(metricFor(platform, metric))
      );
    });

    const audienceChart = document.getElementById("audienceGrowthChart");

    if (audienceChart) {
      const instagramHistory = platform === "instagram"
        ? (instagramData()?.daily || [])
        : [];
      const hasHistory = instagramHistory.length > 0;
      const followerValues = instagramHistory
        .map(point => Number(point.followers))
        .filter(value => Number.isFinite(value));
      const summaryAvailable = platform === "instagram" && followerValues.length > 0;

      setText("#followerStartValue", summaryAvailable ? displayNumber(followerValues[0]) : "—");
      setText("#followerPeakValue", summaryAvailable ? displayNumber(Math.max(...followerValues)) : "—");
      if (summaryAvailable) {
        const netChange = followerValues[followerValues.length - 1] - followerValues[0];
        setText("#followerNetChange", netChange > 0 ? `+${displayNumber(netChange)}` : displayNumber(netChange));
      } else {
        setText("#followerNetChange", "—");
      }

      if (window.creatorShieldAudienceGrowthChart) {
        window.creatorShieldAudienceGrowthChart.destroy();
        window.creatorShieldAudienceGrowthChart = null;
      }

      if (hasHistory && typeof Chart !== "undefined") {
        audienceChart.innerHTML = '<canvas id="audienceGrowthCanvas" aria-label="Instagram follower count by day"></canvas>';
        const canvas = document.getElementById("audienceGrowthCanvas");
        window.creatorShieldAudienceGrowthChart = new Chart(canvas, {
          type: "line",
          data: {
            labels: instagramHistory.map(point => point.date),
            datasets: [{
              label: "Followers",
              data: instagramHistory.map(point => point.followers),
              borderColor: "#8b7cf6",
              backgroundColor: "rgba(139, 124, 246, 0.16)",
              borderWidth: 2,
              pointRadius: 2,
              pointHoverRadius: 5,
              fill: true,
              tension: 0.3
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { labels: { color: "#dbeafe" } }
            },
            scales: {
              x: { ticks: { color: "#9fb2c8" }, grid: { color: "rgba(159,178,200,0.08)" } },
              y: { beginAtZero: false, ticks: { color: "#9fb2c8" }, grid: { color: "rgba(159,178,200,0.08)" } }
            }
          }
        });
      } else {
        audienceChart.textContent = platform === "instagram"
          ? (instagramData()?.dailyNote || "Daily follower history is not available from Meta for this account and period.")
          : "Historical follower growth is not available for this platform.";
      }
    }

    const demographicTargets = {
      age: "audienceAgeList",
      gender: "audienceGenderList",
      country: "audienceCountryList",
      city: "audienceCityList"
    };
    Object.entries(demographicTargets).forEach(([key, elementId]) => {
      const element = document.getElementById(elementId);
      if (!element) return;
      const demographic = platform === "instagram"
        ? instagramData()?.demographics?.[key]
        : platform === "youtube" ? youtubeData()?.demographics?.[key] : null;
      if (demographic?.available && Array.isArray(demographic.results) && demographic.results.length) {
        const maxValue = Math.max(...demographic.results.map(item => Number(item.value) || 0), 1);
        element.innerHTML = demographic.results.slice(0, 8).map(item => {
          const label = String(item.label).replace(/[&<>"']/g, char => ({
            "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
          })[char]);
          const value = Number(item.value);
          const width = Math.max(0, Math.min(100, value / maxValue * 100));
          const suffix = demographic.unit === "percentage" ? "%" : "";
          return `<div class="audience-demographic-row"><div class="audience-demographic-meta"><span>${label}</span><strong>${displayNumber(value)}${suffix}</strong></div><div class="audience-demographic-track"><span style="width:${width}%"></span></div></div>`;
        }).join("");
      } else {
        element.textContent = demographic?.note || (platform === "youtube"
          ? "YouTube has not provided this audience breakdown for the selected period."
          : platform === "instagram"
            ? "Meta has not provided this audience breakdown. Check account eligibility and Instagram insights permissions."
            : "Select YouTube or Instagram to view audience demographics.");
      }
    });

    [
      "ageDistribution",
      "genderDistribution",
      "countryDistribution",
      "cityDistribution"
    ].forEach(id => {
      const element = document.getElementById(id);

      if (element) {
        element.querySelectorAll("b").forEach(value => {
          value.textContent = "Not available";
        });
      }
    });
  }

  function renderAll() {
    renderMetricCards();
    renderCrossPlatformComparison();
    renderPlatformStatus();
    renderPerformanceChart();
    renderContentView();
    renderAudienceView();
  }

  function switchTab(tabName) {
    if (!Object.prototype.hasOwnProperty.call(views, tabName)) return;

    Object.entries(views).forEach(([name, view]) => {
      if (view) view.hidden = name !== tabName;
    });

    analyticsPage.querySelectorAll("[data-analytics-tab]").forEach(tab => {
      const active = tab.dataset.analyticsTab === tabName;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    if (heading) heading.textContent = tabCopy[tabName][0];
    if (description) description.textContent = tabCopy[tabName][1];
  }

  analyticsPage.querySelectorAll("[data-analytics-tab]").forEach(tab => {
    tab.addEventListener("click", event => {
      event.preventDefault();
      switchTab(tab.dataset.analyticsTab);
    });
  });

  platformFilter?.addEventListener("change", renderAll);
  dateFilter?.addEventListener("change", async () => {
    try {
      await loadUnifiedAnalytics(selectedDays());
      renderAll();
    } catch (error) {
      console.error("Could not refresh analytics period:", error);
      showToast("Could not update analytics period");
    }
  });

  window.addEventListener("creator-shield:data-updated", renderAll);

  switchTab("overview");
  renderAll();
})();
