import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";

const createToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });

const userResponse = (user) => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
});

export const register = async (req, res) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "";
    const password = req.body?.password;

    if (name.length < 1 || name.length > 80) {
      return res.status(400).json({
        error: "Name must contain between 1 and 80 characters.",
      });
    }

    if (
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return res.status(400).json({ error: "Enter a valid email address." });
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        error: "Password must be at least 8 characters and at most 72 UTF-8 bytes.",
      });
    }

    const existing = await User.findOne({ email });

    if (existing) {
      return res.status(409).json({ error: "Email is already registered." });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
    });

    return res.status(201).json({
      token: createToken(user._id.toString()),
      user: userResponse(user),
    });
  } catch (error) {
    console.error("Registration failed:", error.message);
    return res.status(500).json({ error: "Registration failed." });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Enter your email and password." });
    }

    const user = await User.findOne({
      email: email?.trim().toLowerCase(),
    }).select("+password");

    if (!user || !(await bcrypt.compare(password || "", user.password))) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    return res.json({
      token: createToken(user._id.toString()),
      user: userResponse(user),
    });
  } catch {
    return res.status(500).json({ error: "Login failed." });
  }
};

export const getMe = async (req, res) => {
  res.json({ user: userResponse(req.user) });
};
