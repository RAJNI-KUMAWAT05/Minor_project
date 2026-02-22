const User = require("../models/User");
const asyncHandler = require("express-async-handler");
const bcrypt = require("bcryptjs");
const generateToken = require("../utils/generateToken");

exports.registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  // 1. Basic validation
  if (!name || !email || !password) {
    return res.status(400).json({ message: "Please fill all fields" });
  }

  // 2. Check if email exists
  const exists = await User.findOne({ email });
  if (exists) return res.status(400).json({ message: "Email already exists" });

console.log("REGISTER BODY:", req.body);
console.log("PASSWORD RECEIVED:", password);


  // 3. Hash password (this is what was missing before)
 
  // REGISTER
const cleanPassword = password.trim();
const salt = await bcrypt.genSalt(10);
const hashedPassword = await bcrypt.hash(cleanPassword, salt);

  

  // 4. Create user safely
  const user = await User.create({
    name: String(name),
    email: String(email).toLowerCase(),
    password: hashedPassword,
    role: role?.toLowerCase() || "doctor",
  });

  // 5. Return user details + token
  res.status(201).json({
    message: "User registered successfully",
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    },
  });
});

exports.loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  console.log("LOGIN BODY:", req.body);

  const user = await User.findOne({ email: email.toLowerCase() });
  console.log("USER FROM DB:", user);

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  // LOGIN
const cleanPassword = password.trim();
const match = await bcrypt.compare(cleanPassword, user.password);

  console.log("COMPARE RESULT:", match);

  if (!match) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  res.json({
    message: "Login successful",
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    },
  });
});

