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
    const { name = "", email, password } = req.body;

    if (!email || !password || password.length < 8) {
      return res.status(400).json({
        error: "Enter a valid email and a password of at least 8 characters.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });

    if (existing) {
      return res.status(409).json({ error: "Email is already registered." });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    return res.status(201).json({
      token: createToken(user._id.toString()),
      user: userResponse(user),
    });
  } catch (error) {
    console.error("REGISTER ERROR:", error);

    return res.status(500).json({
      error: "Registration failed.",
      details: error.message,
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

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
