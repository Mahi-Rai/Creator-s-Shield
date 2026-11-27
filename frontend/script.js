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
  "http://localhost:5000/api/dashboard/overview",
  {
    credentials: "include"
  }
);

    if (!response.ok) {
      throw new Error("Dashboard API error: " + response.status);
    }

    const data = await response.json();

    dashboardData = data;

    console.log("Dashboard data:", dashboardData);
    // Update platform cards with backend data
data.platforms.forEach(platform => {
  const card = document.querySelector(
    `.card[data-platform="${platform.name.toLowerCase()}"]`
  );

  if (!card) return;

  const heading = card.querySelector("h2");
  const growth = card.querySelector("strong");

  if (heading) {
    heading.textContent = new Intl.NumberFormat("en", {
      notation: "compact",
      maximumFractionDigits: 1
    }).format(platform.views);
  }

  if (growth) {
    growth.textContent = `↑ ${platform.growth}%`;
  }
});
const youtube = data.platforms.find(
  platform => platform.name === "YouTube"
);

if (youtube) {
  document.getElementById("youtube-subscribers").textContent =
    youtube.subscribers.toLocaleString();

  document.getElementById("youtube-videos").textContent =
    youtube.totalVideos.toLocaleString();
}

  } catch (error) {

    console.error("Dashboard error:", error);
    showToast("Backend connection failed");

  }
}

loadDashboard();
