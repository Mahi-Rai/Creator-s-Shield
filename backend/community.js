
// Load Express for API routing, Mongoose for MongoDB models, and crypto for secure OTP hashing.
const express = require("express");
const mongoose = require("mongoose");
const crypto = require("crypto");

// Create a separate router for all Community-related API endpoints.
const router = express.Router();

// Read the designated project owner's email from deployment configuration.
const OWNER_EMAIL = (process.env.OWNER_EMAIL || "").toLowerCase().trim();

// Define the roles and page permissions that can be assigned to community members.
const ALLOWED_ROLES = ["Admin", "Editor", "Moderator", "Viewer"];
const ALLOWED_PERMISSIONS = [
  "dashboard",
  "analytics",
  "content",
  "community",
  "protection",
  "verification",
  "settings"
];

// MongoDB structure for a community member, including their role, permissions, and inviter.
const memberSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    name: { type: String, default: "" },
    role: {
      type: String,
      enum: ["Owner", ...ALLOWED_ROLES],
      required: true
    },
    permissions: [{ type: String, enum: ALLOWED_PERMISSIONS }],
    addedBy: { type: String, default: "" }
  },
  { timestamps: true }
);

// MongoDB structure for pending email invitations. It stores a hashed OTP, expiry time,
// verification status, and attempt count rather than storing the OTP in plain text.
const invitationSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, lowercase: true, trim: true },
    otpHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    verified: { type: Boolean, default: false },
    lastSentAt: { type: Date, default: Date.now },
    invitedBy: { type: String, required: true }
  },
  { timestamps: true }
);

// Reuse existing Mongoose models when available; otherwise create the models from the schemas.
const Member =
  mongoose.models.CommunityMember ||
  mongoose.model("CommunityMember", memberSchema);

const Invitation =
  mongoose.models.CommunityInvitation ||
  mongoose.model("CommunityInvitation", invitationSchema);

// Middleware that protects Community routes by requiring an active Google login.
function requireLogin(req, res, next) {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(401).json({
      error: "Please log in with Google first."
    });
  }

  next();
}

// Find the signed-in user in the community member list. The configured owner is automatically
// created/updated as Owner and receives all available Community permissions.
async function getCurrentMember(req) {
  const email = req.user?.email?.toLowerCase().trim();

  if (!email) return null;

  if (OWNER_EMAIL && email === OWNER_EMAIL) {
    return Member.findOneAndUpdate(
      { email: OWNER_EMAIL },
      {
        $set: {
          name: req.user.name || "Owner",
          role: "Owner",
          permissions: ALLOWED_PERMISSIONS
        }
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
  }

  return Member.findOne({ email });
}

// Authorization middleware: only Owner and Admin roles can manage Community members.
// The verified member record is attached to the request for later route handlers.
async function requireManager(req, res, next) {
  try {
    const member = await getCurrentMember(req);

    if (!member || !["Owner", "Admin"].includes(member.role)) {
      return res.status(403).json({
        error: "You do not have permission to manage Community."
      });
    }

    req.communityMember = member;
    next();
  } catch (error) {
    console.error("Community authorization error:", error.message);
    res.status(500).json({ error: "Authorization failed." });
  }
}

// Hash a one-time password before saving it, so the original code is not stored in MongoDB.
function hashOtp(otp) {
  return crypto.createHash("sha256").update(otp).digest("hex");
}

// Accept only email strings that match the Gmail address format used by invitations.
function validEmail(email) {
  return (
    typeof email === "string" &&
    /^[^\s@]+@gmail\.com$/i.test(email.trim())
  );
}

// Send the invitation verification code using Resend's email API.
// The API key is read from the backend environment and is not exposed to the frontend.
async function sendOtpEmail(email, otp) {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("Resend API key is not configured.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: "Creator's Shield <onboarding@resend.dev>",
      to: [email],
      subject: "Your Creator's Shield verification code",
      text:
        `Your verification code is ${otp}.\n\n` +
        "It expires in 10 minutes. Do not share this code with anyone."
    }),
    signal: AbortSignal.timeout(15000)
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    console.error("Resend API error:", response.status, result);
    throw new Error(
      result.message || `Resend request failed (${response.status}).`
    );
  }

  return result;
}

// Owner-only diagnostic endpoint used to check whether the Resend email service is configured.
router.post("/test-email", requireLogin, requireManager, async (req, res) => {
  try {
    if (req.communityMember.role !== "Owner") {
      return res.status(403).json({
        error: "Only the Owner can run this test."
      });
    }

    const result = await sendOtpEmail(
      OWNER_EMAIL,
      String(crypto.randomInt(100000, 1000000))
    );

    res.json({
      success: true,
      message: "Test email accepted by Resend.",
      emailId: result.id
    });
  } catch (error) {
    console.error("Email test error:", error.message);
    res.status(500).json({
      error: error.message
    });
  }
});

// Return the saved community member list to an authenticated Owner or Admin.
// Get community members
router.get("/members", requireLogin, requireManager, async (req, res) => {
  try {
    const members = await Member.find()
      .select("-__v")
      .sort({ createdAt: 1 })
      .lean();

    res.json({ success: true, members });
  } catch (error) {
    console.error("Community members error:", error.message);
    res.status(500).json({ error: "Could not load community members." });
  }
});

// Create and email a six-digit invitation code. This route checks the email, prevents duplicate
// members, applies a resend cooldown, and stores only the hashed code with an expiry time.
// Send invitation OTP
router.post("/send-otp", requireLogin, requireManager, async (req, res) => {
  try {
    const email = String(req.body?.email || "").toLowerCase().trim();

    if (!validEmail(email)) {
      return res.status(400).json({
        error: "Enter a valid Gmail address."
      });
    }

    if (email === OWNER_EMAIL) {
      return res.status(400).json({
        error: "The Owner account cannot be invited."
      });
    }

    const existingMember = await Member.findOne({ email });

    if (existingMember) {
      return res.status(409).json({
        error: "This email is already a community member."
      });
    }

    const existingInvitation = await Invitation.findOne({ email });

    if (
      existingInvitation &&
      Date.now() - existingInvitation.lastSentAt.getTime() < 60 * 1000
    ) {
      return res.status(429).json({
        error: "Please wait 60 seconds before requesting another OTP."
      });
    }

    const otp = String(crypto.randomInt(100000, 1000000));

    await sendOtpEmail(email, otp);

    await Invitation.findOneAndUpdate(
      { email },
      {
        $set: {
          otpHash: hashOtp(otp),
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
          attempts: 0,
          verified: false,
          lastSentAt: new Date(),
          invitedBy: req.communityMember.email
        }
      },
      { upsert: true, new: true }
    );

    res.json({
      success: true,
      message: "Verification code sent."
    });
  } catch (error) {
    console.error("OTP sending error:", error.message);
    res.status(500).json({
      error: "Could not send verification code. Please try again."
    });
  }
});

// Check the submitted invitation code, expiry, and attempt limit. A successful check marks
// the invitation as verified so it can be used to add the member.
// Verify invitation OTP
router.post("/verify-otp", requireLogin, requireManager, async (req, res) => {
  try {
    const email = String(req.body?.email || "").toLowerCase().trim();
    const otp = String(req.body?.otp || "").trim();

    if (!validEmail(email) || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        error: "Enter a valid email and six-digit OTP."
      });
    }

    const invitation = await Invitation.findOne({ email });

    if (!invitation) {
      return res.status(404).json({
        error: "No pending invitation found. Request a new OTP."
      });
    }

    if (invitation.verified) {
      return res.json({
        success: true,
        message: "Email already verified."
      });
    }

    if (invitation.expiresAt.getTime() < Date.now()) {
      await Invitation.deleteOne({ _id: invitation._id });
      return res.status(410).json({
        error: "OTP expired. Request a new one."
      });
    }

    if (invitation.attempts >= 5) {
      await Invitation.deleteOne({ _id: invitation._id });
      return res.status(429).json({
        error: "Too many incorrect attempts. Request a new OTP."
      });
    }

    if (hashOtp(otp) !== invitation.otpHash) {
      invitation.attempts += 1;
      await invitation.save();

      return res.status(400).json({
        error: "Incorrect OTP."
      });
    }

    invitation.verified = true;
    await invitation.save();

    res.json({
      success: true,
      message: "Email verified successfully."
    });
  } catch (error) {
    console.error("OTP verification error:", error.message);
    res.status(500).json({
      error: "Could not verify OTP."
    });
  }
});

// Add a new member only after their email invitation has been verified. Validate the role
// and permissions, then save the member and remove the used invitation record.
// Add verified member
router.post("/members", requireLogin, requireManager, async (req, res) => {
  try {
    const email = String(req.body?.email || "").toLowerCase().trim();
    const role = req.body?.role;
    const permissions = req.body?.permissions;

    if (!validEmail(email)) {
      return res.status(400).json({ error: "Invalid Gmail address." });
    }

    if (email === OWNER_EMAIL) {
      return res.status(400).json({
        error: "The Owner account cannot be added as a member."
      });
    }

    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({ error: "Invalid member role." });
    }

    if (role === "Admin" && req.communityMember.role !== "Owner") {
      return res.status(403).json({
        error: "Only the Owner can assign the Admin role."
      });
    }

    if (
      !Array.isArray(permissions) ||
      permissions.some(permission => !ALLOWED_PERMISSIONS.includes(permission))
    ) {
      return res.status(400).json({
        error: "Invalid permissions."
      });
    }

    const invitation = await Invitation.findOne({
      email,
      verified: true,
      expiresAt: { $gt: new Date() }
    });

    if (!invitation) {
      return res.status(403).json({
        error: "Verify this email before adding the member."
      });
    }

    const member = await Member.create({
      email,
      role,
      permissions,
      addedBy: req.communityMember.email
    });

    await Invitation.deleteOne({ _id: invitation._id });

    res.status(201).json({
      success: true,
      message: "Community member added successfully.",
      member
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: "This email is already a community member."
      });
    }

    console.error("Add member error:", error.message);
    res.status(500).json({
      error: "Could not add community member."
    });
  }
});

// Update an existing member's role and/or page permissions while protecting Owner accounts
// and restricting Admin management to the Owner.
// Update a member's role and permissions
router.patch("/members/:id", requireLogin, requireManager, async (req, res) => {
  try {
    const { role, permissions } = req.body || {};

    const member = await Member.findById(req.params.id);

    if (!member) {
      return res.status(404).json({ error: "Member not found." });
    }

    if (member.role === "Owner") {
      return res.status(403).json({
        error: "The Owner account cannot be modified."
      });
    }

    if (member.role === "Admin" && req.communityMember.role !== "Owner") {
      return res.status(403).json({
        error: "Only the Owner can modify an Admin."
      });
    }

    if (role !== undefined) {
      if (!ALLOWED_ROLES.includes(role)) {
        return res.status(400).json({ error: "Invalid role." });
      }

      if (role === "Admin" && req.communityMember.role !== "Owner") {
        return res.status(403).json({
          error: "Only the Owner can assign the Admin role."
        });
      }

      member.role = role;
    }

    if (permissions !== undefined) {
      if (
        !Array.isArray(permissions) ||
        permissions.some(permission => !ALLOWED_PERMISSIONS.includes(permission))
      ) {
        return res.status(400).json({
          error: "Invalid permissions."
        });
      }

      member.permissions = permissions;
    }

    await member.save();

    res.json({
      success: true,
      message: "Member updated successfully.",
      member
    });
  } catch (error) {
    console.error("Update member error:", error.message);
    res.status(500).json({ error: "Could not update member." });
  }
});

// Remove a selected member while preventing deletion of the Owner and protecting Admin accounts.
// Remove a community member
router.delete("/members/:id", requireLogin, requireManager, async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);

    if (!member) {
      return res.status(404).json({ error: "Member not found." });
    }

    if (member.role === "Owner") {
      return res.status(403).json({
        error: "The Owner account cannot be removed."
      });
    }

    if (member.role === "Admin" && req.communityMember.role !== "Owner") {
      return res.status(403).json({
        error: "Only the Owner can remove an Admin."
      });
    }

    await Member.deleteOne({ _id: member._id });

    res.json({
      success: true,
      message: "Member removed successfully."
    });
  } catch (error) {
    console.error("Remove member error:", error.message);
    res.status(500).json({ error: "Could not remove member." });
  }
});

// Export the Community router so server.js can mount it under /api/community.
module.exports = router;
