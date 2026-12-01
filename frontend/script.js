const toast = document.getElementById("toast");

let timer;
let selectedVideo = null;
let videoURL = null;
let dashboardData = null;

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
  const communityPage = document.getElementById("communityPage");

if (communityPage) {
  communityPage.hidden = true;
}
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

  try {

    const response = await fetch(
      "http://192.168.160.70:5000/api/dashboard/overview"
    );

    if (!response.ok) {
      throw new Error("Dashboard API error: " + response.status);
    }

    const data = await response.json();

    dashboardData = data;

    console.log("Dashboard data:", dashboardData);

  } catch (error) {

    console.error("Dashboard error:", error);
    showToast("Backend connection failed");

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

// // Community navigation
// document.querySelectorAll("[data-page]").forEach(button => {
//   button.addEventListener("click", () => {
//     if (button.dataset.page === "Community") {
//       showCommunityPage();
//     } else {
//       hideCommunityPage();
//     }
//   });
// });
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
      "http://192.168.160.70:5000/api/community/send-otp",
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
      "http://192.168.160.70:5000/api/community/verify-otp",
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
      "http://192.168.160.70:5000/api/community/users",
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
      "http://192.168.160.70:5000/api/community/users"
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
