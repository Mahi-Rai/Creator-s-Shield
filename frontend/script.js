
// // const toast = document.getElementById("toast");

// // let timer;
// // let dashboardData = null;

// // // TOAST MESSAGE
// // function showToast(message) {
// //   toast.textContent = message;
// //   toast.classList.add("show");

// //   clearTimeout(timer);

// //   timer = setTimeout(() => {
// //     toast.classList.remove("show");
// //   }, 2500);
// // }

// // // PAGE DETAILS
// // const subtitles = {
// //   Dashboard: "Your content performance across platforms",
// //   Analytics: "Compare views and audience growth",
// //   Community: "Manage your creator community",
// //   Protection: "Monitor your content protection",
// //   Verification: "Check your media authenticity",
// //   Settings: "Manage your workspace settings"
// // };

// // // PAGE NAVIGATION
// // function openPage(page) {
// //   if (!subtitles[page]) return;

// //   document.querySelectorAll("nav button").forEach(item => {
// //     item.classList.toggle(
// //       "active",
// //       item.dataset.page === page
// //     );
// //   });

// //   document.getElementById("title").textContent =
// //     page === "Dashboard" ? "Overview" : page;

// //   document.getElementById("subtitle").textContent =
// //     subtitles[page];

// //   showToast(page + " selected");
// // }

// // // SIDEBAR AND QUICK ACTIONS
// // document.querySelectorAll("[data-page]").forEach(button => {
// //   button.addEventListener("click", () => {
// //     openPage(button.dataset.page);
// //   });
// // });

// // // PLATFORM CARDS
// // const platformNames = {
// //   youtube: "YouTube",
// //   instagram: "Instagram",
// //   x: "X",
// //   facebook: "Facebook"
// // };

// // document.querySelectorAll(".card[data-platform]").forEach(card => {
// //   const openPlatform = () => {
// //     const platform = card.dataset.platform;
// //     showToast(
// //       (platformNames[platform] || platform) + " analytics selected"
// //     );
// //   };

// //   card.addEventListener("click", openPlatform);

// //   card.addEventListener("keydown", event => {
// //     if (event.key === "Enter" || event.key === " ") {
// //       event.preventDefault();
// //       openPlatform();
// //     }
// //   });
// // });

// // // PERFORMANCE AND SENTIMENT PANELS
// // document.querySelectorAll(".panel[data-action]").forEach(panel => {
// //   const openAction = () => {
// //     const action = panel.dataset.action;

// //     if (action === "analytics") {
// //       openPage("Analytics");
// //     } else if (action === "sentiment") {
// //       openPage("Analytics");
// //       showToast("Audience sentiment selected");
// //     }
// //   };

// //   panel.addEventListener("click", openAction);

// //   panel.addEventListener("keydown", event => {
// //     if (event.key === "Enter" || event.key === " ") {
// //       event.preventDefault();
// //       openAction();
// //     }
// //   });
// // });

// // // RECENT ACTIVITY
// // document.querySelectorAll(".activity-item").forEach(item => {
// //   const openActivity = () => {
// //     const text = item.textContent.toLowerCase();

// //     if (text.includes("analytics")) {
// //       openPage("Analytics");
// //     } else {
// //       openPage("Protection");
// //     }
// //   };

// //   item.addEventListener("click", openActivity);

// //   item.addEventListener("keydown", event => {
// //     if (event.key === "Enter" || event.key === " ") {
// //       event.preventDefault();
// //       openActivity();
// //     }
// //   });
// // });

// // // SEARCH
// // document.getElementById("search").addEventListener("input", event => {
// //   const query = event.target.value.toLowerCase().trim();

// //   document.querySelectorAll(".card[data-platform]").forEach(card => {
// //     const platform = card.dataset.platform;
// //     const matches =
// //       platform.includes(query) ||
// //       (platformNames[platform] || "").toLowerCase().includes(query);

// //     card.style.display = matches ? "" : "none";
// //   });
// // });

// // // DATE FILTER
// // document.getElementById("period").addEventListener("change", event => {
// //   const labels = {
// //     today: "Today",
// //     "7days": "Last 7 Days",
// //     "20days": "Last 20 Days",
// //     "30days": "Last 30 Days",
// //     year: "This Year"
// //   };

// //   const selected = event.target.value;

// //   showToast(
// //     (labels[selected] || selected) +
// //     " selected. Waiting for filtered analytics data."
// //   );
// // });

// // // NOTIFICATIONS
// // document.getElementById("notify").addEventListener("click", () => {
// //   showToast("You're all caught up!");
// // });

// // // BACKEND API
// // async function loadDashboard() {
// //   try {
// //     const response = await fetch(
// //       "http://192.168.160.70:5000/api/dashboard/overview"
// //     );

// //     if (!response.ok) {
// //       throw new Error(
// //         "Dashboard API error: " + response.status
// //       );
// //     }

// //     const data = await response.json();

// //     dashboardData = data;

// //     console.log("Dashboard data received:", dashboardData);

// //     showToast("Backend connected successfully");

// //     return data;

// //   } catch (error) {
// //     console.error("Dashboard error:", error);

// //     showToast("Backend connection failed");

// //     return null;
// //   }
// // }

// // // INITIALIZE DASHBOARD
// // loadDashboard();

// const toast = document.getElementById("toast");

// let timer;
// let selectedVideoURL = null;
// let selectedVideoFile = null;
// let dashboardData = null;

// function showToast(message) {
//   toast.textContent = message;
//   toast.classList.add("show");

//   clearTimeout(timer);

//   timer = setTimeout(() => {
//     toast.classList.remove("show");
//   }, 2500);
// }

// // PAGE DETAILS
// const subtitles = {
//   Dashboard: "Your content performance across platforms",
//   Analytics: "Upload video and compare platform performance",
//   Community: "Manage your creator community",
//   Protection: "Monitor your content protection",
//   Verification: "Check your media authenticity",
//   Settings: "Manage your workspace settings"
// };

// // DASHBOARD SECTIONS
// const dashboardSections = [
//   document.querySelector(".heading"),
//   document.querySelector(".stats"),
//   document.querySelector(".charts"),
//   document.querySelector(".bottom"),
//   document.querySelector("footer")
// ];

// // PAGE NAVIGATION
// function openPage(page) {
//   if (!subtitles[page]) return;

//   document.querySelectorAll("nav button").forEach(button => {
//     button.classList.toggle(
//       "active",
//       button.dataset.page === page
//     );
//   });

//   document.getElementById("title").textContent =
//     page === "Dashboard" ? "Overview" : page;

//   document.getElementById("subtitle").textContent =
//     subtitles[page];

//   const analyticsPage = document.getElementById("analyticsPage");

//   dashboardSections.forEach(section => {
//     if (section) {
//       section.hidden = page !== "Dashboard";
//     }
//   });

//   analyticsPage.hidden = page !== "Analytics";

//   if (page === "Analytics") {
//     document.getElementById("uploadScreen").hidden = false;
//     document.getElementById("selectedVideo").hidden = true;
//     document.getElementById("platformComparison").hidden = true;
//   }

//   if (page !== "Dashboard" && page !== "Analytics") {
//     showToast(page + " selected");
//   }
// }

// // NAVIGATION BUTTONS
// document.querySelectorAll("[data-page]").forEach(button => {
//   button.addEventListener("click", () => {
//     openPage(button.dataset.page);
//   });
// });

// // PLATFORM CARDS
// const platformNames = {
//   youtube: "YouTube",
//   instagram: "Instagram",
//   facebook: "Facebook",
//   x: "X"
// };

// document.querySelectorAll(".card[data-platform]").forEach(card => {
//   function openPlatform() {
//     showToast(
//       platformNames[card.dataset.platform] + " selected"
//     );
//   }

//   card.addEventListener("click", openPlatform);

//   card.addEventListener("keydown", event => {
//     if (event.key === "Enter" || event.key === " ") {
//       event.preventDefault();
//       openPlatform();
//     }
//   });
// });

// // SEARCH
// document.getElementById("search").addEventListener("input", event => {
//   const query = event.target.value.toLowerCase().trim();

//   document.querySelectorAll(".card[data-platform]").forEach(card => {
//     const platform = card.dataset.platform;

//     card.style.display =
//       !query || platformNames[platform].toLowerCase().includes(query)
//         ? ""
//         : "none";
//   });
// });

// // DATE FILTER
// document.getElementById("period").addEventListener("change", event => {
//   showToast(event.target.options[event.target.selectedIndex].text + " selected");
// });

// // NOTIFICATIONS
// document.getElementById("notify").addEventListener("click", () => {
//   showToast("You're all caught up!");
// });

// // VIDEO FILE SELECTION
// const videoInput = document.getElementById("videoInput");

// videoInput.addEventListener("change", event => {
//   const file = event.target.files[0];

//   if (!file) return;

//   if (!file.type.startsWith("video/")) {
//     showToast("Please select a valid video file");
//     videoInput.value = "";
//     return;
//   }

//   if (selectedVideoURL) {
//     URL.revokeObjectURL(selectedVideoURL);
//   }

//   selectedVideoFile = file;
//   selectedVideoURL = URL.createObjectURL(file);

//   document.getElementById("videoPreview").src = selectedVideoURL;
//   document.getElementById("videoName").textContent =
//     "File: " + file.name;

//   document.getElementById("videoSize").textContent =
//     "Size: " + (file.size / (1024 * 1024)).toFixed(2) + " MB";

//   document.getElementById("uploadScreen").hidden = true;
//   document.getElementById("selectedVideo").hidden = false;

//   showToast("Video selected successfully");
// });

// // CHOOSE ANOTHER VIDEO
// document.getElementById("changeVideo").addEventListener("click", () => {
//   videoInput.click();
// });

// // CONTINUE TO COMPARISON
// document.getElementById("analyzeVideo").addEventListener("click", () => {
//   if (!selectedVideoFile) {
//     showToast("Please select a video first");
//     return;
//   }

//   document.getElementById("selectedVideo").hidden = true;
//   document.getElementById("platformComparison").hidden = false;

//   showToast("Video ready for cross-platform analysis");
// });

// // BACKEND CONNECTION - EXISTING API PRESERVED
// async function loadDashboard() {
//   try {
//     const response = await fetch(
//       "http://192.168.160.70:5000/api/dashboard/overview"
//     );

//     if (!response.ok) {
//       throw new Error("Dashboard API error: " + response.status);
//     }

//     const data = await response.json();

//     dashboardData = data;

//     console.log("Dashboard data:", dashboardData);

//   } catch (error) {
//     console.error("Dashboard error:", error);
//     showToast("Backend connection failed");
//   }
// }

// loadDashboard();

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
