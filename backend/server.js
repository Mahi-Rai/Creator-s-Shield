
// Load the libraries used by the backend: Express for HTTP routes, CORS for frontend access,
// Passport for login, Google APIs for YouTube data, and supporting database/security tools.
const express = require("express");
const cors = require("cors");
const session = require("express-session");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const { google } = require("googleapis");

// Read deployment secrets and configuration from environment variables (not hard-coded in source).
require("dotenv").config();
const mongoose = require("mongoose");
const crypto = require("crypto");
const communityRoutes = require("./community");

// Create the Express application that receives frontend requests and serves API responses.
const app = express();

// Allow browser requests only from the listed frontend origins; credentials are needed for session cookies.
const FRONTEND_ORIGINS = [
  "http://localhost:5500",
  "https://mansaxena01.github.io",
  "https://creator-s-shield.onrender.com"
];

// Default destination used after authentication when no approved return URL is supplied.
const FRONTEND_RETURN_URL = "https://mansaxena01.github.io/Creator-s-Shield/";

app.use(cors({
  origin: FRONTEND_ORIGINS,
  credentials: true
}));

// Parse incoming JSON request bodies and configure Express to work behind the hosting proxy.
app.use(express.json());
app.set("trust proxy", 1);

// Configure server-side login sessions. Cookie settings support secure cross-site requests
// between the hosted frontend and backend.
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// Enable Passport authentication and restore the logged-in user from the session on each request.
app.use(passport.initialize());
app.use(passport.session());
app.use("/api/community", communityRoutes);

// Store the authenticated user information in the session so login persists between requests.
passport.serializeUser((user, done) => {
  done(null, user);
});

passport.deserializeUser((user, done) => {
  done(null, user);
});

// Configure Google OAuth: request the user's profile and YouTube permissions, then keep the
// returned tokens and basic profile details in the authenticated session.
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL
    },
    (accessToken, refreshToken, profile, done) => {
      const user = {
        id: profile.id,
        name: profile.displayName,
        email: profile.emails?.[0]?.value,
        youtubeAccessToken: accessToken,
        youtubeRefreshToken: refreshToken
      };

      return done(null, user);
    }
  )
);

// Basic health-check route. Opening the backend root URL confirms that the server is responding.
app.get("/", (req, res) => {
  res.send("Creators Shield Backend is running!");
});

// Dashboard overview endpoint: combines YouTube channel statistics with the currently
// hard-coded sample figures for the other platforms to build the overview response.
// Dashboard Overview API
app.get("/api/dashboard/overview", async (req, res) => {
  try {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      return res.status(401).json({
        error: "Please login with Google first"
      });
    }

    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_CALLBACK_URL
    );

    oauth2Client.setCredentials({
      access_token: req.user.youtubeAccessToken,
      refresh_token: req.user.youtubeRefreshToken
    });

    const youtube = google.youtube({
      version: "v3",
      auth: oauth2Client
    });

    const channelResponse = await youtube.channels.list({
      part: ["statistics"],
      mine: true
    });

    const channel = channelResponse.data.items?.[0];

    if (!channel) {
      return res.status(404).json({
        error: "YouTube channel not found"
      });
    }

    const youtubeViews = Number(channel.statistics.viewCount || 0);

    const dashboardData = {
      totalViews: youtubeViews + 12400 + 5100 + 3900,
      platforms: [
        {
          name: "Instagram",
          views: 12400,
          growth: 18
        },
        {
          name: "YouTube",
          views: youtubeViews,
          growth: 0,
          subscribers: Number(channel.statistics.subscriberCount || 0),
          totalVideos: Number(channel.statistics.videoCount || 0)
        },
        {
          name: "X",
          views: 5100,
          growth: 16
        },
        {
          name: "Facebook",
          views: 3900,
          growth: 9
        }
      ]
    };

    res.json(dashboardData);
  } catch (error) {
    console.error("Dashboard API Error:", error);
    res.status(500).json({
      error: "Dashboard data could not be loaded",
      details: error.message
    });
  }
});

// Performance trend endpoint: currently returns sample chart values for the dashboard;
// these arrays are predefined in this route rather than fetched from platform APIs.
// Dashboard Performance Trend API
app.get("/api/dashboard/performance", (req, res) => {
  const performanceData = {
    labels: ["Sep 1", "Sep 8", "Sep 15", "Sep 22", "Sep 30"],
    platforms: [
      {
        name: "Instagram",
        data: [10000, 15000, 20000, 25000, 28000]
      },
      {
        name: "YouTube",
        data: [6000, 10000, 14000, 17000, 21000]
      },
      {
        name: "Facebook",
        data: [2000, 4000, 7000, 11000, 15000]
      }
    ]
  };

  res.json(performanceData);
});

// Start Google OAuth login. Validate the requested return URL, save it in the session,
// and request profile plus read-only YouTube permissions from Google.
app.get("/auth/google", (req, res, next) => {
  const requestedReturnTo = req.query.returnTo;
  req.session.authReturnTo =
    requestedReturnTo === FRONTEND_RETURN_URL ||
    requestedReturnTo === "http://localhost:5500/"
      ? requestedReturnTo
      : FRONTEND_RETURN_URL;
  req.session.save(error => {
    if (error) return next(error);
    passport.authenticate("google", {
      scope: [
        "profile",
        "email",
        "https://www.googleapis.com/auth/youtube.readonly",
        "https://www.googleapis.com/auth/yt-analytics.readonly"
      ],
      prompt: "select_account"
    })(req, res, next);
  });
});

// Google redirects here after consent. Passport validates the response and the user is
// returned to the previously approved frontend URL.
app.get(
  "/auth/google/callback",
  passport.authenticate("google", {
    failureRedirect: "/auth/login-failed"
  }),
  (req, res) => {
    const returnTo = req.session.authReturnTo || FRONTEND_RETURN_URL
    delete req.session.authReturnTo;
    res.redirect(returnTo);
  }
);

// YouTube analytics endpoint: checks the signed-in session, retrieves the user's channel,
// requests daily performance metrics for an allowed date range, and returns channel details.
app.get("/api/youtube/analytics", async (req, res) => {
  try {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      return res.status(401).json({
        error: "Please login with Google first"
      });
    }

    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_CALLBACK_URL
    );

    oauth2Client.setCredentials({
      access_token: req.user.youtubeAccessToken,
      refresh_token: req.user.youtubeRefreshToken
    });

    const youtube = google.youtube({
      version: "v3",
      auth: oauth2Client
    });

    const channelResponse = await youtube.channels.list({
      part: ["snippet", "statistics", "contentDetails"],
      mine: true
    });

    const channel = channelResponse.data.items?.[0];

    if (!channel) {
      return res.status(404).json({
        error: "YouTube channel not found"
      });
    }

    const analytics = google.youtubeAnalytics({
      version: "v2",
      auth: oauth2Client
    });

    // Fetch a supported reporting window for analytics date filters.
    const allowedRanges = [7, 30, 90, 365];
    const requestedDays = Number.parseInt(req.query.days, 10);
    const days = allowedRanges.includes(requestedDays) ? requestedDays : 365;

    const endDate = new Date();
    endDate.setDate(endDate.getDate() - 2);

    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - (days - 1));

    const formatDate = (date) =>
      date.toISOString().split("T")[0];

    const report = await analytics.reports.query({
      ids: "channel==MINE",
      startDate: formatDate(startDate),
      endDate: formatDate(endDate),
      dimensions: "day",
      metrics: "views,estimatedMinutesWatched,subscribersGained,subscribersLost",
      sort: "day"
    });

    res.json({
      channel: {
        name: channel.snippet.title,
        thumbnail: channel.snippet.thumbnails?.default?.url,
        subscribers: channel.statistics.subscriberCount,
        totalViews: channel.statistics.viewCount,
        totalVideos: channel.statistics.videoCount
      },
      analytics: report.data
    });
  } catch (error) {
    console.error("YouTube Analytics API Error:", error);
    res.status(500).json({
      error: "YouTube Analytics API failed",
      details: error.message
    });
  }
});

// Return whether a Google session is active and, if so, the basic details of the signed-in user.
// The frontend uses this endpoint to decide whether login is required.
app.get("/api/auth/me", (req, res) => {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(401).json({
      authenticated: false
    });
  }

  res.json({
    authenticated: true,
    user: {
      id: req.user.id,
      name: req.user.name,
      email: req.user.email
    }
  });
});

// Sign the user out of Passport, destroy the session cookie data, and return to the frontend.
app.get("/auth/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) {
      return next(err);
    }

    const returnTo =
      req.query.returnTo === FRONTEND_RETURN_URL ||
      req.query.returnTo === "http://localhost:5500/"
        ? req.query.returnTo
        : FRONTEND_RETURN_URL;
    req.session.destroy(() => {
      res.redirect(returnTo);
    });
  });
});

// Destination used by Passport when Google authentication does not succeed.
app.get("/auth/login-failed", (req, res) => {
  res.status(401).send("Google login failed");
});

// Creator's AI endpoint: accepts a message from an authenticated user, validates the input,
// forwards it to the Dify chatbot service, and returns the AI answer and conversation identifiers.
// The Dify secret stays on the backend and is never sent to the browser.
// CREATOR'S AI - DIFY CHATBOT API
app.post("/api/ai/chat", async (req, res) => {
  try {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      return res.status(401).json({
        error: "Please log in to continue this service."
      });
    }

    const { query, conversation_id } = req.body || {};

    if (typeof query !== "string" || !query.trim()) {
      return res.status(400).json({
        error: "Please enter a message."
      });
    }

    if (query.length > 10000) {
      return res.status(400).json({
        error: "Message is too long. Maximum 10,000 characters."
      });
    }

    if (
      conversation_id !== undefined &&
      (typeof conversation_id !== "string" ||
        conversation_id.length > 200)
    ) {
      return res.status(400).json({
        error: "Invalid conversation ID."
      });
    }

    if (!process.env.DIFY_API_KEY || !process.env.DIFY_API_URL) {
      return res.status(500).json({
        error: "AI service is not configured."
      });
    }

    const difyResponse = await fetch(
      `${process.env.DIFY_API_URL.replace(/\/+$/, "")}/chat-messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.DIFY_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          inputs: {},
          query: query.trim(),
          response_mode: "blocking",
          user: String(req.user.id),
          ...(conversation_id ? { conversation_id } : {})
        }),
        signal: AbortSignal.timeout(60000)
      }
    );

    const data = await difyResponse.json();

    if (!difyResponse.ok) {
      console.error("Dify API error:", difyResponse.status);
      return res.status(502).json({
        error: "AI service is temporarily unavailable."
      });
    }

    return res.json({
      answer: data.answer,
      conversation_id: data.conversation_id,
      message_id: data.message_id
    });

  } catch (error) {
    console.error("Creator AI Error:", error.message);

    return res.status(500).json({
      error: "Unable to process your message right now."
    });
  }
});

// Instagram connection model and helper functions: store connected account details,
// encrypt/decrypt its access token, and centralize login, permission, and Meta API handling.
// INSTAGRAM API HELPERS

// MongoDB schema for the Instagram connection belonging to a Google-authenticated user.
// The access token is stored encrypted; account metadata supports connection/status features.
const instagramConnectionSchema = new mongoose.Schema({
  googleUserId: { type: String, required: true, unique: true, index: true },
  accessToken: { type: String, required: true },
  accounts: { type: Array, default: [] },
  selectedAccountId: { type: String, required: true },
  username: { type: String, default: null },
  connectedAt: { type: Date, default: Date.now }
}, { timestamps: true });
const InstagramConnection = mongoose.models.InstagramConnection ||
  mongoose.model("InstagramConnection", instagramConnectionSchema);

// Read and validate the 256-bit encryption key used to protect saved Instagram access tokens.
function instagramEncryptionKey() {
  const value = process.env.INSTAGRAM_TOKEN_ENCRYPTION_KEY || "";
  if (!/^[a-f0-9]{64}$/i.test(value)) {
    throw new Error("INSTAGRAM_TOKEN_ENCRYPTION_KEY must be a 64-character hex key");
  }
  return Buffer.from(value, "hex");
}
// Encrypt an Instagram access token with AES-256-GCM and store the IV, authentication tag,
// and encrypted data together so the token can later be safely decrypted.
function encryptInstagramToken(token) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", instagramEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return [iv.toString("hex"), cipher.getAuthTag().toString("hex"), encrypted.toString("hex")].join(":");
}
// Reverse the token-encryption process when the backend needs to call Meta on the user's behalf.
function decryptInstagramToken(payload) {
  const [ivHex, tagHex, dataHex] = String(payload || "").split(":");
  const decipher = crypto.createDecipheriv("aes-256-gcm", instagramEncryptionKey(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]).toString("utf8");
}
// Load the current Google user's saved Instagram connection and return its decrypted token
// plus the selected account details. Throws an error if no connection exists.
async function getUserInstagramConnection(req) {
  const connection = await InstagramConnection.findOne({ googleUserId: String(req.user.id) }).lean();
  if (!connection) throw new Error("Instagram is not connected. Connect your Instagram account in Settings.");
  return {
    token: decryptInstagramToken(connection.accessToken),
    account: { id: connection.selectedAccountId, username: connection.username },
    accounts: connection.accounts || []
  };
}

const META_GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v27.0";

// Reusable authentication guard: stop the request with HTTP 401 unless Google login is active.
function requireGoogleLogin(req, res) {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    res.status(401).json({
      error: "Please log in with Google first"
    });
    return false;
  }
  return true;
}

// Additional guard for the legacy Instagram endpoints: check the configured allowed email
// and confirm that the required Meta access token exists before calling the API.
function requireInstagramAccess(req, res) {
  const allowedEmail = process.env.INSTAGRAM_ALLOWED_EMAIL;

  if (!allowedEmail) {
    res.status(503).json({
      error: "Instagram access is not configured"
    });
    return false;
  }

  if (
    !req.user?.email ||
    req.user.email.toLowerCase() !== allowedEmail.toLowerCase()
  ) {
    res.status(403).json({
      error: "This Google account is not authorized for Instagram access"
    });
    return false;
  }

  if (!process.env.INSTAGRAM_ACCESS_TOKEN) {
    res.status(503).json({
      error: "Instagram access token is not configured"
    });
    return false;
  }

  return true;
}

// Shared helper for Meta Graph API GET requests. It builds query parameters, sends the token
// securely in the Authorization header, and turns Meta error responses into JavaScript errors.
async function metaGet(path, token, params = {}) {
  const url = new URL(
    `https://graph.facebook.com/${META_GRAPH_VERSION}/${path}`
  );

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`
    },
    signal: AbortSignal.timeout(20000)
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(
      data.error?.message || "Meta API request failed"
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

// Ask Meta for the Instagram professional account assigned to the connected Meta identity.
async function getInstagramAccount(token) {
  const data = await metaGet(
    "me/assigned_instagram_accounts",
    token,
    { fields: "id,username" }
  );

  if (!data.data || data.data.length === 0) {
    throw new Error("No assigned Instagram professional account found");
  }

  return data.data[0];
}

// Send a consistent JSON error response for Instagram/Meta API failures.
function sendInstagramError(res, error) {
  console.error("Instagram API error:", error.message);

  res.status(error.status || 500).json({
    error: error.message || "Instagram request failed"
  });
}

// ==========================================
// INSTAGRAM ACCOUNT API
// ==========================================

// Unified cross-platform analytics endpoint: returns YouTube and Instagram metrics in one
// consistent response, while retaining each platform's metric definitions and availability.
// Unified cross-platform analytics endpoint.
// Keeps period metrics separate from current audience size and reports
// platform-specific definitions instead of pretending every metric is identical.
app.get("/api/analytics/unified", async (req, res) => {
  if (!requireGoogleLogin(req, res)) return;

  const allowedRanges = [7, 30, 90, 365];
  const requestedDays = Number.parseInt(req.query.days, 10);
  const days = allowedRanges.includes(requestedDays) ? requestedDays : 30;

  // Use the same UTC reporting window for both platform requests.
  const endDate = new Date();
  endDate.setUTCDate(endDate.getUTCDate() - 2);
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - (days - 1));

  const formatDate = date => date.toISOString().slice(0, 10);
  const period = {
    days,
    startDate: formatDate(startDate),
    endDate: formatDate(endDate)
  };

  const result = {
    period,
    metricDefinitions: {
      views: "Platform-reported content views during the selected period. Definitions can differ by platform; compare side by side, not as an identical measure.",
      reach: "Accounts reached. Daily unique reach values are not summed because the same account may be reached on multiple days.",
      interactions: "Platform-reported interactions. Included interaction types can differ by platform.",
      audience: "Current subscribers or followers, not audience gained during the selected period."
    },
    platforms: {
      youtube: { status: "pending", period, currentAudience: null, daily: [], totals: {} },
      instagram: { status: "pending", period, currentAudience: null, daily: [], totals: {} }
    }
  };

  // Fetch YouTube channel details, time-series analytics, content metadata, and audience
  // demographics. This task is isolated so an Instagram failure does not erase YouTube data.
  const youtubeTask = (async () => {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_CALLBACK_URL
    );
    oauth2Client.setCredentials({
      access_token: req.user.youtubeAccessToken,
      refresh_token: req.user.youtubeRefreshToken
    });

    const youtube = google.youtube({ version: "v3", auth: oauth2Client });
    const channelResponse = await youtube.channels.list({
      part: ["snippet", "statistics"],
      mine: true
    });
    const channel = channelResponse.data.items?.[0];
    if (!channel) throw new Error("YouTube channel not found");

    const analytics = google.youtubeAnalytics({ version: "v2", auth: oauth2Client });
    const [report, topVideosReport] = await Promise.all([
      analytics.reports.query({
        ids: "channel==MINE",
        startDate: period.startDate,
        endDate: period.endDate,
        dimensions: "day",
        metrics: "views,estimatedMinutesWatched,subscribersGained,subscribersLost,likes,comments,shares",
        sort: "day"
      }),
      analytics.reports.query({
        ids: "channel==MINE",
        startDate: period.startDate,
        endDate: period.endDate,
        dimensions: "video",
        metrics: "views,likes,comments,shares,estimatedMinutesWatched,averageViewDuration",
        sort: "-views",
        maxResults: 10
      }).catch(error => ({ __error: error.message, rows: [] }))
    ]);

    const topVideoRows = topVideosReport.data?.rows || topVideosReport.rows || [];
    const analyticsByVideoId = new Map(topVideoRows.map(row => [String(row[0]), row]));

    // List uploaded videos independently of Analytics reporting so videos with
    // zero views still appear in the Content tab.
    const uploadsPlaylistId = channel.contentDetails?.relatedPlaylists?.uploads;
    const uploadsResponse = uploadsPlaylistId
      ? await youtube.playlistItems.list({
          part: ["contentDetails"],
          playlistId: uploadsPlaylistId,
          maxResults: 50
        }).catch(error => {
          console.error("YouTube uploads lookup failed:", error.message);
          return { data: { items: [] } };
        })
      : { data: { items: [] } };
    const uploadedVideoIds = (uploadsResponse.data.items || [])
      .map(item => item.contentDetails?.videoId)
      .filter(Boolean);
    const videoIds = [...new Set([...uploadedVideoIds, ...topVideoRows.map(row => String(row[0])).filter(Boolean)])];
    const videoDetails = videoIds.length
      ? await youtube.videos.list({
          part: ["snippet", "contentDetails", "statistics"],
          id: videoIds.join(",")
        }).catch(error => {
          console.error("YouTube video metadata lookup failed:", error.message);
          return { data: { items: [] } };
        })
      : { data: { items: [] } };
    const videoMetadata = new Map(
      (videoDetails.data.items || []).map(video => [video.id, video])
    );

    const [demographicReport, countryReport, cityReport] = await Promise.all([
      analytics.reports.query({
        ids: "channel==MINE",
        startDate: period.startDate,
        endDate: period.endDate,
        dimensions: "ageGroup,gender",
        metrics: "viewerPercentage",
        sort: "ageGroup,gender"
      }).catch(error => ({ __error: error.message })),
      analytics.reports.query({
        ids: "channel==MINE",
        startDate: period.startDate,
        endDate: period.endDate,
        dimensions: "country",
        metrics: "views",
        sort: "-views",
        maxResults: 10
      }).catch(error => ({ __error: error.message })),
      analytics.reports.query({
        ids: "channel==MINE",
        startDate: period.startDate,
        endDate: period.endDate,
        dimensions: "city",
        metrics: "views",
        sort: "-views",
        maxResults: 10
      }).catch(error => ({ __error: error.message }))
    ]);

    const aggregateDimension = (rows, index) => {
      const totals = new Map();
      (rows || []).forEach(row => {
        const label = String(row[index] ?? "Unknown");
        const value = Number(row[2] ?? 0);
        if (label !== "Unknown" && Number.isFinite(value)) {
          totals.set(label, (totals.get(label) || 0) + value);
        }
      });
      return [...totals.entries()]
        .map(([label, value]) => ({ label, value: Number(value.toFixed(2)) }))
        .sort((a, b) => b.value - a.value);
    };

    const ageGenderRows = demographicReport.rows || [];
    const youtubeDemographics = {
      timeframe: "selected_period",
      age: {
        available: ageGenderRows.length > 0,
        unit: "percentage",
        results: aggregateDimension(ageGenderRows, 0),
        note: demographicReport.__error || (ageGenderRows.length ? null : "YouTube has not returned enough eligible viewer data for age demographics in this period.")
      },
      gender: {
        available: ageGenderRows.length > 0,
        unit: "percentage",
        results: aggregateDimension(ageGenderRows, 1),
        note: demographicReport.__error || (ageGenderRows.length ? null : "YouTube has not returned enough eligible viewer data for gender demographics in this period.")
      },
      country: {
        available: Boolean(countryReport.rows?.length),
        unit: "views",
        results: (countryReport.rows || []).map(row => ({ label: String(row[0]), value: Number(row[1] || 0) })),
        note: countryReport.__error || (countryReport.rows?.length ? null : "YouTube has not returned geographic viewer data for this period.")
      },
      city: {
        available: Boolean(cityReport.rows?.length),
        unit: "views",
        results: (cityReport.rows || []).map(row => ({ label: String(row[0]), value: Number(row[1] || 0) })),
        note: cityReport.__error || (cityReport.rows?.length ? null : "YouTube has not returned city-level viewer data for this period.")
      }
    };

    const rows = report.data.rows || [];
    const youtubeTotals = rows.reduce((totals, row) => ({
      views: totals.views + Number(row[1] || 0),
      watchMinutes: totals.watchMinutes + Number(row[2] || 0),
      subscribersGained: totals.subscribersGained + Number(row[3] || 0),
      subscribersLost: totals.subscribersLost + Number(row[4] || 0),
      likes: totals.likes + Number(row[5] || 0),
      comments: totals.comments + Number(row[6] || 0),
      shares: totals.shares + Number(row[7] || 0)
    }), {
      views: 0, watchMinutes: 0, subscribersGained: 0,
      subscribersLost: 0, likes: 0, comments: 0, shares: 0
    });

    result.platforms.youtube = {
      status: "connected",
      period,
      demographics: youtubeDemographics,
      currentAudience: {
        value: Number(channel.statistics.subscriberCount || 0),
        label: "subscribers",
        type: "current"
      },
      daily: rows.map(row => ({
        date: row[0],
        views: Number(row[1] || 0),
        watchMinutes: Number(row[2] || 0),
        subscribersGained: Number(row[3] || 0),
        subscribersLost: Number(row[4] || 0),
        likes: Number(row[5] || 0),
        comments: Number(row[6] || 0),
        shares: Number(row[7] || 0)
      })),
      totals: youtubeTotals,
      content: videoIds.map(id => {
        const metadata = videoMetadata.get(id);
        const analyticsRow = analyticsByVideoId.get(id);
        const statistics = metadata?.statistics || {};
        return {
          id,
          title: metadata?.snippet?.title || "YouTube video",
          thumbnail: metadata?.snippet?.thumbnails?.medium?.url ||
            metadata?.snippet?.thumbnails?.default?.url || null,
          url: `https://www.youtube.com/watch?v=${id}`,
          publishedAt: metadata?.snippet?.publishedAt || null,
          views: Number(analyticsRow?.[1] ?? statistics.viewCount ?? 0),
          likes: Number(analyticsRow?.[2] ?? statistics.likeCount ?? 0),
          comments: Number(analyticsRow?.[3] ?? statistics.commentCount ?? 0),
          shares: Number(analyticsRow?.[4] || 0),
          watchMinutes: Number(analyticsRow?.[5] || 0),
          averageViewDurationSeconds: Number(analyticsRow?.[6] || 0)
        };
      }),
      contentNote: topVideosReport.__error || null,
      contentReturned: videoIds.length,
      contentSource: "uploads_playlist_and_video_statistics"
    };
  })();

  // Fetch Instagram profile, account insights, media, daily history, and demographic data.
  // Optional Meta reports are handled separately so unavailable metrics do not break all results.
  const instagramTask = (async () => {
    const instagramConnection = await getUserInstagramConnection(req);
    const token = instagramConnection.token;
    const account = instagramConnection.account;
    const demographicBreakdowns = ["age", "gender", "country", "city"];
    const insightsSince = String(Math.floor(startDate.getTime() / 1000));
    // Meta's until parameter is exclusive; advance one day to include period.endDate.
    const insightsUntil = String(Math.floor((endDate.getTime() + 86400000) / 1000));
    const [profile, insights, mediaResult, followerHistoryResult, performanceHistoryResult, ...demographicResults] = await Promise.all([
      metaGet(account.id, token, { fields: "id,username,followers_count,media_count" }),
      metaGet(`${account.id}/insights`, token, {
        metric: "reach,views,accounts_engaged,total_interactions",
        period: "day",
        metric_type: "total_value",
        since: insightsSince,
        until: insightsUntil
      }),
      metaGet(`${account.id}/media`, token, {
        fields: "id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count",
        limit: "50"
      }).catch(error => ({ __mediaError: error.message, data: [] })),
      metaGet(`${account.id}/insights`, token, {
        metric: "active_follower_count",
        period: "day",
        metric_type: "time_series",
        since: insightsSince,
        until: insightsUntil
      }).catch(error => ({ __historyError: error.message })),
      metaGet(`${account.id}/insights`, token, {
        metric: "views",
        period: "day",
        metric_type: "time_series",
        since: insightsSince,
        until: insightsUntil
      }).catch(error => ({ __historyError: error.message })),
      ...demographicBreakdowns.map(async breakdown => {
        try {
          const response = await metaGet(`${account.id}/insights`, token, {
            metric: "follower_demographics",
            period: "lifetime",
            metric_type: "total_value",
            timeframe: "this_month",
            breakdown
          });
          const metric = (response.data || []).find(item => item.name === "follower_demographics");
          console.log(`[Instagram demographics] ${breakdown}: request succeeded; metricFound=${Boolean(metric)}; totalValueKeys=${Object.keys(metric?.total_value || {}).join(",")}; breakdownGroups=${metric?.total_value?.breakdowns?.length || 0}`);
          return response;
        } catch (error) {
          console.error(`[Instagram demographics] ${breakdown}: Meta request failed; status=${error.status || "unknown"}; message=${error.message}`);
          return { __demographicError: error.message };
        }
      })
    ]);

    // active_follower_count is a daily follower snapshot, distinct from follows gained.
    // Keep it optional so unsupported permissions/metrics do not break other analytics.
    const followerHistoryMetric = (followerHistoryResult.data || [])
      .find(metric => metric.name === "active_follower_count");
    const followerGrowth = (followerHistoryMetric?.values || [])
      .filter(point => point?.end_time && Number.isFinite(Number(point.value)))
      .map(point => ({
        date: point.end_time.slice(0, 10),
        followers: Number(point.value)
      }));

    const viewsHistoryMetric = (performanceHistoryResult.data || [])
      .find(metric => metric.name === "views");
    const performanceDaily = (viewsHistoryMetric?.values || [])
      .filter(point => point?.end_time && Number.isFinite(Number(point.value)))
      .map(point => ({
        date: point.end_time.slice(0, 10),
        views: Number(point.value)
      }));

    const demographics = {};
    demographicBreakdowns.forEach((breakdown, index) => {
      const response = demographicResults[index];
      if (response.__demographicError) {
        demographics[breakdown] = { available: false, note: response.__demographicError, results: [] };
        return;
      }
      const metric = (response.data || []).find(item => item.name === "follower_demographics");
      const breakdowns = metric?.total_value?.breakdowns || [];
      const results = breakdowns.flatMap(group => group.results || []).map(item => ({
        label: String(item.dimension_values?.[item.dimension_values.length - 1] ?? "Unknown"),
        value: Number(item.value)
      })).filter(item => item.label !== "Unknown" && Number.isFinite(item.value))
        .sort((a, b) => b.value - a.value);
      demographics[breakdown] = {
        available: results.length > 0,
        note: results.length ? null : "Meta did not return demographic data for this breakdown.",
        results
      };
    });

    // Meta returns account-level period totals in total_value.value.
    // Do not fabricate daily history from these totals.
    const metricTotals = Object.fromEntries(
      (insights.data || []).map(metric => [
        metric.name,
        metric.total_value?.value ?? null
      ])
    );

    result.platforms.instagram = {
      status: "connected",
      period,
      username: profile.username || account.username || null,
      mediaCount: Number(profile.media_count || 0),
      currentAudience: {
        value: Number(profile.followers_count || 0),
        label: "followers",
        type: "current"
      },
      daily: followerGrowth,
      dailyAvailable: followerGrowth.length > 0,
      dailyNote: followerGrowth.length
        ? null
        : (followerHistoryResult.__historyError || "Meta did not return daily follower history for this account and period."),
      performanceDaily,
      performanceDailyNote: performanceDaily.length
        ? null
        : (performanceHistoryResult.__historyError || "Meta did not return daily views for this account and period."),
      demographics: {
        timeframe: "this_month",
        note: "Follower demographics are based on Meta's this_month reporting window and may not sum to the current follower count.",
        ...demographics
      },
      totals: {
        views: metricTotals.views,
        interactions: metricTotals.total_interactions,
        accountsEngaged: metricTotals.accounts_engaged,
        reach: metricTotals.reach,
        reachNote: "Reach is reported as a period total by Meta; it is not calculated by summing daily reach."
      },
      content: (mediaResult.data || []).map(media => ({
        id: media.id,
        title: media.caption || "Instagram media",
        type: media.media_product_type || media.media_type || "OTHER",
        mediaType: media.media_type || null,
        permalink: media.permalink || null,
        timestamp: media.timestamp || null,
        views: null,
        likes: Number.isFinite(Number(media.like_count)) ? Number(media.like_count) : null,
        comments: Number.isFinite(Number(media.comments_count)) ? Number(media.comments_count) : null,
        shares: null
      })),
      contentNote: mediaResult.__mediaError ||
        ((mediaResult.data || []).length === 0 && Number(profile.media_count || 0) > 0
          ? "Instagram reports " + Number(profile.media_count) + " published media items, but the media edge returned an empty list. Check the connected account's media permissions and Meta app access."
          : (mediaResult.data || []).length === 0
            ? "Instagram reports no published media for this connected professional account."
            : null),
      contentLimit: 50,
      contentReturned: (mediaResult.data || []).length
    };
  })();

  // Wait for both platform requests. Mark only the failed platform as unavailable and
  // preserve successful data from the other platform before returning the combined response.
  const settled = await Promise.allSettled([youtubeTask, instagramTask]);
  ["youtube", "instagram"].forEach((name, index) => {
    const outcome = settled[index];
    if (outcome.status === "rejected") {
      result.platforms[name].status = "unavailable";
      result.platforms[name].error = outcome.reason?.message || "Platform data unavailable";
    }
  });

  res.json(result);
});


// Begin Instagram/Meta OAuth login. Save a random state value in the session to protect
// the callback against forged authorization responses, then redirect the user to Meta.
app.get("/auth/instagram", (req, res, next) => {
  if (!requireGoogleLogin(req, res)) return;
  const appId = process.env.META_APP_ID;
  const configId = process.env.META_LOGIN_CONFIG_ID;
  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI ||
    "https://creators-shield-backend.onrender.com/auth/instagram/callback";
  if (!appId || !configId) {
    return res.status(503).send("Instagram Unified Login is not configured on the backend.");
  }
  const state = crypto.randomBytes(24).toString("hex");
  req.session.instagramOAuthState = state;
  req.session.instagramReturnTo = "https://mansaxena01.github.io/Creator-s-Shield/";
  req.session.save(error => {
    if (error) return next(error);
    const url = new URL("https://www.facebook.com/dialog/oauth");
    url.searchParams.set("client_id", appId);
    url.searchParams.set("config_id", configId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("state", state);
    url.searchParams.set("display", "popup");
    url.searchParams.set("override_default_response_type", "true");
    url.searchParams.set("prompt", "login");
    res.redirect(url.toString());
  });
});

// Handle Meta's OAuth callback: verify the session and state, exchange the authorization code
// for an access token, find the assigned Instagram account, encrypt the token, and save the link.
app.get("/auth/instagram/callback", async (req, res) => {
  const returnTo = req.session?.instagramReturnTo ||
    "https://mansaxena01.github.io/Creator-s-Shield/";
  try {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      return res.redirect(returnTo + "?instagram=google_login_required");
    }
    const expectedState = req.session.instagramOAuthState;
    delete req.session.instagramOAuthState;
    delete req.session.instagramReturnTo;
    if (!expectedState || !req.query.state ||
        !crypto.timingSafeEqual(Buffer.from(String(expectedState)), Buffer.from(String(req.query.state)))) {
      return res.redirect(returnTo + "?instagram=state_error");
    }
    if (req.query.error || !req.query.code) {
      return res.redirect(returnTo + "?instagram=authorization_denied");
    }
    const appId = process.env.META_APP_ID;
    const appSecret = process.env.META_APP_SECRET;
    const redirectUri = process.env.INSTAGRAM_REDIRECT_URI ||
      "https://creators-shield-backend.onrender.com/auth/instagram/callback";
    if (!appId || !appSecret) throw new Error("Meta App ID or App Secret is not configured.");
    const tokenUrl = new URL(`https://graph.facebook.com/${META_GRAPH_VERSION}/oauth/access_token`);
    tokenUrl.searchParams.set("client_id", appId);
    tokenUrl.searchParams.set("client_secret", appSecret);
    tokenUrl.searchParams.set("redirect_uri", redirectUri);
    tokenUrl.searchParams.set("code", String(req.query.code));
    const tokenResponse = await fetch(tokenUrl, { signal: AbortSignal.timeout(20000) });
    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || !tokenData.access_token) {
      throw new Error(tokenData.error?.message || "Meta token exchange failed.");
    }
    const assigned = await metaGet("me/assigned_instagram_accounts", tokenData.access_token, {
      fields: "id,username"
    });
    const accounts = assigned.data || [];
    if (!accounts.length) throw new Error("Meta did not share an Instagram account with this app. Check the Unified Login configuration assets.");
    if (accounts.length > 1) {
      throw new Error("More than one Instagram account is shared. Account selection must be configured before connecting.");
    }
    const account = accounts[0];
    const encryptedToken = encryptInstagramToken(tokenData.access_token);
    await InstagramConnection.findOneAndUpdate(
      { googleUserId: String(req.user.id) },
      { $set: {
        accessToken: encryptedToken,
        accounts,
        selectedAccountId: String(account.id),
        username: account.username || null,
        connectedAt: new Date()
      }},
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return res.redirect(returnTo + "?instagram=connected");
  } catch (error) {
    console.error("Instagram OAuth callback failed:", error.message);
    return res.redirect(returnTo + "?instagram=error");
  }
});

// Tell the frontend whether the signed-in Google user has an Instagram account connected.
app.get("/api/instagram/status", async (req, res) => {
  if (!requireGoogleLogin(req, res)) return;
  try {
    const connection = await InstagramConnection.findOne({ googleUserId: String(req.user.id) }).lean();
    res.json({
      connected: Boolean(connection),
      username: connection?.username || null,
      accounts: (connection?.accounts || []).map(account => ({
        id: account.id, username: account.username
      }))
    });
  } catch (error) {
    res.status(500).json({ connected: false, error: "Could not load Instagram connection status." });
  }
});

// Disconnect Instagram for the current user by deleting that user's saved connection record.
app.post("/api/instagram/disconnect", async (req, res) => {
  if (!requireGoogleLogin(req, res)) return;
  await InstagramConnection.deleteOne({ googleUserId: String(req.user.id) });
  res.json({ success: true });
});

// Legacy Instagram account lookup endpoint using the configured server-side Meta token.
// Get connected Instagram account
app.get("/api/instagram/accounts", async (req, res) => {
  if (!requireGoogleLogin(req, res)) return;
  if (!requireInstagramAccess(req, res)) return;

  try {
    const account = await getInstagramAccount(
      process.env.INSTAGRAM_ACCESS_TOKEN
    );

    res.json({
      connected: true,
      accounts: [account]
    });
  } catch (error) {
    sendInstagramError(res, error);
  }
});

// Legacy endpoint that returns the connected Instagram professional account profile details.
// Get Instagram profile
app.get("/api/instagram/profile", async (req, res) => {
  if (!requireGoogleLogin(req, res)) return;
  if (!requireInstagramAccess(req, res)) return;

  try {
    const token = process.env.INSTAGRAM_ACCESS_TOKEN;
    const account = await getInstagramAccount(token);

    const profile = await metaGet(
      account.id,
      token,
      {
        fields: "id,username,followers_count,media_count"
      }
    );

    res.json({
      connected: true,
      profile
    });
  } catch (error) {
    sendInstagramError(res, error);
  }
});

// Legacy endpoint that retrieves recent Instagram media and its basic metadata.
// Get latest Instagram media
app.get("/api/instagram/media", async (req, res) => {
  if (!requireGoogleLogin(req, res)) return;
  if (!requireInstagramAccess(req, res)) return;

  try {
    const token = process.env.INSTAGRAM_ACCESS_TOKEN;
    const account = await getInstagramAccount(token);

    const media = await metaGet(
      `${account.id}/media`,
      token,
      {
        fields: "id,caption,media_type,media_product_type,permalink,timestamp,like_count,comments_count",
        limit: "10"
      }
    );

    res.json({
      connected: true,
      media: media.data || [],
      paging: media.paging || null
    });
  } catch (error) {
    sendInstagramError(res, error);
  }
});

// Legacy endpoint that retrieves account-level Instagram insight metrics from Meta.
// Get Instagram account insights
app.get("/api/instagram/insights", async (req, res) => {
  if (!requireGoogleLogin(req, res)) return;
  if (!requireInstagramAccess(req, res)) return;

  try {
    const token = process.env.INSTAGRAM_ACCESS_TOKEN;
    const account = await getInstagramAccount(token);

    const insights = await metaGet(
      `${account.id}/insights`,
      token,
      {
        metric: "reach,views,accounts_engaged,total_interactions",
        period: "day",
        metric_type: "total_value"
      }
    );

    res.json({
      connected: true,
      insights: insights.data || []
    });
  } catch (error) {
    sendInstagramError(res, error);
  }
});

// Legacy endpoint that validates media ownership and retrieves insights for one media item.
// Get individual media insights
app.get("/api/instagram/media/:mediaId/insights", async (req, res) => {
  if (!requireGoogleLogin(req, res)) return;
  if (!requireInstagramAccess(req, res)) return;

  try {
    const token = process.env.INSTAGRAM_ACCESS_TOKEN;
    const account = await getInstagramAccount(token);

    const mediaId = req.params.mediaId;

    if (!/^\d+$/.test(mediaId)) {
      return res.status(400).json({
        error: "Invalid Instagram media ID"
      });
    }

    const mediaList = await metaGet(
      `${account.id}/media`,
      token,
      {
        fields: "id",
        limit: "100"
      }
    );

    const ownsMedia = (mediaList.data || []).some(
      item => item.id === mediaId
    );

    if (!ownsMedia) {
      return res.status(404).json({
        error: "Media not found on connected account"
      });
    }

    const insights = await metaGet(
      `${mediaId}/insights`,
      token,
      {
        metric: "views,reach,likes,comments,shares,saved,total_interactions"
      }
    );

    res.json({
      connected: true,
      mediaId,
      insights: insights.data || []
    });
  } catch (error) {
    sendInstagramError(res, error);
  }
});

// ==========================================
// Reel publishing routes: create a Meta media container, check processing status, and publish
// the Reel only after Meta reports that the container is ready.
// INSTAGRAM REEL PUBLISHING
// ==========================================

// Step 1: validate the public video URL and caption, then ask Meta to create a Reel container.
// The returned creation_id is used by the status and publish routes.
// Create Reel publishing container
app.post("/api/instagram/reels/container", async (req, res) => {
  if (!requireGoogleLogin(req, res)) return;
  if (!requireInstagramAccess(req, res)) return;

  try {
    const { video_url, caption, share_to_feed = true } = req.body || {};

    if (
      typeof video_url !== "string" ||
      !video_url.startsWith("https://")
    ) {
      return res.status(400).json({
        error: "A publicly accessible HTTPS video URL is required"
      });
    }

    if (
      caption !== undefined &&
      (typeof caption !== "string" || caption.length > 2200)
    ) {
      return res.status(400).json({
        error: "Caption must be a string of maximum 2200 characters"
      });
    }

    if (typeof share_to_feed !== "boolean") {
      return res.status(400).json({
        error: "share_to_feed must be true or false"
      });
    }

    const token = process.env.INSTAGRAM_ACCESS_TOKEN;
    const account = await getInstagramAccount(token);

    const url = new URL(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${account.id}/media`
    );

    const params = new URLSearchParams({
      media_type: "REELS",
      video_url,
      share_to_feed: String(share_to_feed)
    });

    if (caption) {
      params.set("caption", caption);
    }

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: params,
      signal: AbortSignal.timeout(30000)
    });

    const data = await response.json();

    if (!response.ok) {
      const error = new Error(
        data.error?.message || "Could not create Reel container"
      );
      error.status = response.status;
      throw error;
    }

    res.json({
      success: true,
      message: "Reel container created. Check its status before publishing.",
      creation_id: data.id
    });
  } catch (error) {
    sendInstagramError(res, error);
  }
});

// Step 2: query Meta to check whether the uploaded Reel container has finished processing.
// Check Reel container status
app.get("/api/instagram/reels/container/:creationId", async (req, res) => {
  if (!requireGoogleLogin(req, res)) return;
  if (!requireInstagramAccess(req, res)) return;

  try {
    const creationId = req.params.creationId;

    if (!/^\d+$/.test(creationId)) {
      return res.status(400).json({
        error: "Invalid container ID"
      });
    }

    const status = await metaGet(
      creationId,
      process.env.INSTAGRAM_ACCESS_TOKEN,
      {
        fields: "id,status_code,status"
      }
    );

    res.json({
      success: true,
      container: status
    });
  } catch (error) {
    sendInstagramError(res, error);
  }
});

// Step 3: publish the processed Reel. The route refuses to publish until Meta reports FINISHED.
// Publish a ready Reel
app.post("/api/instagram/reels/publish", async (req, res) => {
  if (!requireGoogleLogin(req, res)) return;
  if (!requireInstagramAccess(req, res)) return;

  try {
    const { creation_id } = req.body || {};

    if (
      typeof creation_id !== "string" ||
      !/^\d+$/.test(creation_id)
    ) {
      return res.status(400).json({
        error: "Valid creation_id is required"
      });
    }

    const token = process.env.INSTAGRAM_ACCESS_TOKEN;
    const account = await getInstagramAccount(token);

    const status = await metaGet(
      creation_id,
      token,
      {
        fields: "id,status_code"
      }
    );

    if (status.status_code !== "FINISHED") {
      return res.status(409).json({
        error: "Reel is not ready for publishing",
        status: status.status_code
      });
    }

    const url = new URL(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${account.id}/media_publish`
    );

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        creation_id
      }),
      signal: AbortSignal.timeout(30000)
    });

    const data = await response.json();

    if (!response.ok) {
      const error = new Error(
        data.error?.message || "Reel publishing failed"
      );
      error.status = response.status;
      throw error;
    }

    res.json({
      success: true,
      message: "Reel published successfully",
      media_id: data.id
    });
  } catch (error) {
    sendInstagramError(res, error);
  }
});

// ==========================================
// Start-up sequence: connect to MongoDB first, then listen for incoming HTTP requests.
// If database configuration or connection fails, log the error and stop the process.
// SERVER START
// ==========================================

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is not configured.");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB connected successfully.");

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
