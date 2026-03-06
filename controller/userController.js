const User = require("../model/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const crypto = require("crypto");

const phoneRegex = /^[0-9]{10,15}$/;

// Register user
exports.registerUser = async (req, res) => {
  try {
    const { username, email, phone, password, role, avatar } = req.body;

    if (!username || !email || !phone || !password) {
      return res
        .status(400)
        .json({ error: "username, email, phone, password are required." });
    }

    if (!phoneRegex.test(phone)) {
      return res
        .status(400)
        .json({ error: "Phone number must be between 10-15 digits." });
    }

    const existing = await User.findOne({
      $or: [{ username }, { email }, { phone }],
    });

    if (existing) {
      if (existing.username === username)
        return res.status(409).json({ error: "Username already exists." });
      if (existing.email === email)
        return res.status(409).json({ error: "Email already exists." });
      if (existing.phone === phone)
        return res.status(409).json({ error: "Phone already exists." });
      return res.status(409).json({ error: "User already exists." });
    }

    // Password will be hashed by UserSchema.pre("save") hook
    const user = new User({
      username,
      email,
      phone,
      password,
      role: role || "user",
      avatar: avatar || "",
    });

    await user.save();

    return res.status(201).json({ success: "User registered successfully!" });
  } catch (error) {
    if (error?.code === 11000) {
      const field = Object.keys(error.keyValue || {})[0] || "field";
      return res.status(409).json({ error: `${field} already exists.` });
    }

    console.error("REGISTER ERROR FULL:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};

// Login user
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ error: "email and password are required." });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: "Email does not exist" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: "Incorrect password" });

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({ error: "JWT_SECRET is missing in .env" });
    }

    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    return res.json({ token, success: "Login successful!" });
  } catch (error) {
    console.error("LOGIN ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};

// Get all users (Admin)
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password");
    return res.json(users);
  } catch (error) {
    console.error("GET ALL USERS ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};

// Get user by ID (Admin)
exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json(user);
  } catch (error) {
    console.error("GET USER BY ID ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};

// Delete user (Admin)
exports.deleteUser = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    return res.json({ message: "User deleted" });
  } catch (error) {
    console.error("DELETE USER ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};

// Get current user details
exports.getUserByMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json(user);
  } catch (error) {
    console.error("ME ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};

// Update current user
exports.updateUser = async (req, res) => {
  try {
    const { username, email, phone } = req.body;

    if (phone && !phoneRegex.test(phone)) {
      return res
        .status(400)
        .json({ error: "Phone number must be between 10-15 digits." });
    }

    const existingUsername = username ? await User.findOne({ username }) : null;
    if (existingUsername && existingUsername._id.toString() !== req.user.id) {
      return res.status(409).json({
        error: "Username is already taken. Please choose another one.",
      });
    }

    const existingEmail = email ? await User.findOne({ email }) : null;
    if (existingEmail && existingEmail._id.toString() !== req.user.id) {
      return res.status(409).json({
        error: "Email is already in use. Please use a different email.",
      });
    }

    const existingPhone = phone ? await User.findOne({ phone }) : null;
    if (existingPhone && existingPhone._id.toString() !== req.user.id) {
      return res.status(409).json({
        error:
          "Phone number is already in use. Please use a different phone number.",
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { username, email, phone },
      { new: true, runValidators: true },
    ).select("-password");

    if (!user) return res.status(404).json({ error: "User not found" });

    return res.json({ success: "Profile updated successfully!", user });
  } catch (error) {
    console.error("UPDATE ME ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};

// Create user (Admin only)
exports.createUser = async (req, res) => {
  try {
    const { username, email, phone, password, role } = req.body;

    if (!username || !email || !phone || !password) {
      return res
        .status(400)
        .json({ error: "username, email, phone, password are required." });
    }

    if (!phoneRegex.test(phone)) {
      return res
        .status(400)
        .json({ error: "Phone number must be between 10-15 digits." });
    }

    const existing = await User.findOne({
      $or: [{ username }, { email }, { phone }],
    });

    if (existing) {
      return res
        .status(409)
        .json({ error: "User with same username/email/phone already exists." });
    }

    const user = new User({
      username,
      email,
      phone,
      password, // model hook hashes
      role: role || "user",
    });

    await user.save();

    return res
      .status(201)
      .json({ success: "User created successfully!", user: { id: user._id } });
  } catch (error) {
    if (error?.code === 11000) {
      const field = Object.keys(error.keyValue || {})[0] || "field";
      return res.status(409).json({ error: `${field} already exists.` });
    }
    console.error("CREATE USER ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};

// Change password
exports.changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res
        .status(400)
        .json({ error: "oldPassword and newPassword are required." });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch)
      return res.status(400).json({ error: "Old password is incorrect" });

    user.password = newPassword; // model hook hashes
    user.passwordChangedAt = Date.now();
    await user.save();

    return res.json({ success: "Password changed successfully!" });
  } catch (error) {
    console.error("CHANGE PASSWORD ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};

// Forgot password
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ error: "Email does not exist" });

    const resetToken = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000;

    await user.save();

    const resetUrl = `http://localhost:5173/reset-password/${resetToken}`;

    const transporter = nodemailer.createTransport({
      service: "Gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: "Password Reset Request",
      text: `Reset your password:\n\n${resetUrl}\n\nValid for 10 minutes.`,
    });

    return res.json({ success: "Check your Gmail. Reset link has been sent!" });
  } catch (error) {
    console.error("FORGOT PASSWORD ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};

// Reset password
exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res
        .status(400)
        .json({ error: "token and newPassword are required." });
    }

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user)
      return res.status(400).json({ error: "Invalid or expired token" });

    user.password = newPassword; // model hook hashes
    user.passwordChangedAt = Date.now();
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;

    await user.save();

    return res.json({
      message: "Password reset successfully! Please log in again.",
    });
  } catch (error) {
    console.error("RESET PASSWORD ERROR:", error);
    return res.status(500).json({ error: error.message || "Server error" });
  }
};
