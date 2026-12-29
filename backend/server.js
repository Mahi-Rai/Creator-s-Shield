const express = require("express");
const cors = require("cors");
const session = require("express-session");
const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const { google }=require("googleapis");

require("dotenv").config();

const app = express();
app.use(cors({
  origin: [
    "http://localhost:5500",
    "https://mahi-rai.github.io"
  ],
  credentials: true
}));

app.use(express.json());

app.set("trust proxy", 1);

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

app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser((user, done) => {
  done(null, user);
});

passport.deserializeUser((user, done) => {
  done(null, user);
});

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
    },
    (accessToken, refreshToken, profile, done) => {
  const user = {
    id: profile.id,
    name: profile.displayName,
    email: profile.emails?.[0]?.value,
    youtubeAccessToken: accessToken,
    youtubeRefreshToken: refreshToken,
  };

  return done(null, user);
}
  )
);

app.get("/", (req, res) => {
  res.send("Creators Shield Backend is running!");
});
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

// Start Google login
app.get(
  "/auth/google",
  passport.authenticate("google", {
    scope: [
  "profile",
  "email",
  "https://www.googleapis.com/auth/youtube.readonly",
  "https://www.googleapis.com/auth/yt-analytics.readonly"
],
prompt:"select_account"
  })
);

// Google login callback
app.get(
  "/auth/google/callback",
  passport.authenticate("google", {
    failureRedirect: "/auth/login-failed"
  }),
 (req, res) => {
  res.redirect("https://mahi-rai.github.io/Creator-s-Shield/");
}
);
// YouTube Channel Analytics API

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
      part: ["snippet", "statistics"],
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

    const endDate = new Date();
    endDate.setDate(endDate.getDate() - 2);

    const startDate = new Date(endDate);
    startDate.setDate(startDate.getDate() - 27);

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
// Check current login status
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
app.get("/auth/logout", (req, res, next) => {
  req.logout((err) => {
    if (err) {
      return next(err);
    }

    req.session.destroy(() => {
      res.redirect("https://mahi-rai.github.io/Creator-s-Shield/");
    });
  });
});

app.get("/auth/login-failed", (req, res) => {
  res.status(401).send("Google login failed");
});


// ==========================================
// CREATOR'S AI - DIFY CHATBOT API
// ==========================================

app.post("/api/ai/chat", async (req, res) => {
  try {
    // 1. Verify existing Google login session
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      return res.status(401).json({
        error: "Please log in to continue this service."
      });
    }

    // 2. Validate user message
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

    // 3. Check Dify configuration
    if (!process.env.DIFY_API_KEY || !process.env.DIFY_API_URL) {
      return res.status(500).json({
        error: "AI service is not configured."
      });
    }

    // 4. Send request to Dify
    const difyResponse = await fetch(
      `${process.env.DIFY_API_URL.replace(/\/+$/, "")}/chat-messages`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.DIFY_API_KEY}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          inputs: {},
          query: query.trim(),
          response_mode: "blocking",
          user: String(req.user.id),
          ...(conversation_id
            ? { conversation_id }
            : {})
        }),
        signal: AbortSignal.timeout(60000)
      }
    );

    const data = await difyResponse.json();

    // 5. Handle Dify errors
    if (!difyResponse.ok) {
      console.error("Dify API error:", difyResponse.status);

      return res.status(502).json({
        error: "AI service is temporarily unavailable."
      });
    }

    // 6. Return chatbot response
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

// ==========================================
// END CREATOR'S AI API
// ==========================================

// Instagram connected accounts
app.get("/api/instagram/accounts", async (req, res) => {
  try {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      return res.status(401).json({
        error: "Please log in first"
      });
    }

    const token = process.env.INSTAGRAM_ACCESS_TOKEN;

    if (!token) {
      return res.status(500).json({
        error: "Instagram access token is missing on the server"
      });
    }

    const response = await fetch(
      "https://graph.facebook.com/v27.0/me/assigned_instagram_accounts?fields=id,username",
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: "Meta Instagram API request failed",
        details: data
      });
    }

    res.json({
      connected: true,
      accounts: data.data || []
    });

  } catch (error) {
    res.status(500).json({
      error: "Instagram account lookup failed",
      details: error.message
    });
  }
});
// Instagram profile analytics
app.get("/api/instagram/profile", async (req, res) => {
  try {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      return res.status(401).json({
        error: "Please log in first"
      });
    }

    const token = process.env.INSTAGRAM_ACCESS_TOKEN;

    if (!token) {
      return res.status(500).json({
        error: "Instagram access token is missing"
      });
    }

    const accountsResponse = await fetch(
      "https://graph.facebook.com/v27.0/me/assigned_instagram_accounts?fields=id,username",
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const accountsData = await accountsResponse.json();

    if (!accountsResponse.ok || !accountsData.data?.length) {
      return res.status(400).json({
        error: "Could not retrieve Instagram account",
        details: accountsData
      });
    }

    const accountId = accountsData.data[0].id;

    const profileResponse = await fetch(
      `https://graph.facebook.com/v27.0/${accountId}?fields=id,username,followers_count,media_count`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const profileData = await profileResponse.json();

    if (!profileResponse.ok) {
      return res.status(profileResponse.status).json({
        error: "Instagram profile request failed",
        details: profileData
      });
    }

    res.json({
      connected: true,
      profile: profileData
    });

  } catch (error) {
    res.status(500).json({
      error: "Instagram profile lookup failed",
      details: error.message
    });
  }
});
// Instagram media list
app.get("/api/instagram/media", async (req, res) => {
  try {
    if (!req.isAuthenticated || !req.isAuthenticated()) {
      return res.status(401).json({
        error: "Please log in first"
      });
    }

    const token = process.env.INSTAGRAM_ACCESS_TOKEN;

    if (!token) {
      return res.status(500).json({
        error: "Instagram access token is missing"
      });
    }

    const accountsResponse = await fetch(
      "https://graph.facebook.com/v27.0/me/assigned_instagram_accounts?fields=id,username",
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const accountsData = await accountsResponse.json();

    if (!accountsResponse.ok || !accountsData.data?.length) {
      return res.status(400).json({
        error: "Could not retrieve Instagram account",
        details: accountsData
      });
    }

    const accountId = accountsData.data[0].id;

    const mediaResponse = await fetch(
      `https://graph.facebook.com/v27.0/${accountId}/media?fields=id,caption,media_type,media_url,permalink,timestamp&limit=10`,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    const mediaData = await mediaResponse.json();

    if (!mediaResponse.ok) {
      return res.status(mediaResponse.status).json({
        error: "Instagram media request failed",
        details: mediaData
      });
    }

    res.json({
      connected: true,
      media: mediaData.data || []
    });

  } catch (error) {
    res.status(500).json({
      error: "Instagram media lookup failed",
      details: error.message
    });
  }
});
const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
