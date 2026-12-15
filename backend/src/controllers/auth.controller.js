import { timed } from "../lib/timing.js";
import { generateToken } from "../lib/utils.js";
import User from "../models/user.model.js";
import bcrypt from "bcrypt";
import cloudinary from "../lib/cloudinary.js";

export const signup = async (req, res) => {
  const { fullName, email, password } = req.body;
  try {
    if (!fullName || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const user = await User.findOne({ email });

    if (user) return res.status(400).json({ message: "Email already exists" });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      fullName,
      email,
      password: hashedPassword,
    });

    if (newUser) {
      // generate jwt token here
      generateToken(newUser._id, res);
      await newUser.save();

      res.status(201).json({
        _id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email,
        profilePic: newUser.profilePic,
        bio: newUser.bio,
        role: newUser.role,
        googleLinked: !!newUser.googleSub,
      });
    } else {
      res.status(400).json({ message: "Invalid user data" });
    }
  } catch (error) {
    console.log("Error in signup controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await timed(res,"login_db",()=>User.findOne({ email }));

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isPasswordCorrect = await timed(res,"login_bcrypt",()=>bcrypt.compare(password, user.password));
    if (!isPasswordCorrect) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    await timed(res,"login_token",()=>generateToken(user._id, res));

    res.status(200).json({
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      profilePic: user.profilePic,
      bio: user.bio,
      role: user.role,
      googleLinked: !!user.googleSub,
    });
  } catch (error) {
    console.log("Error in login controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const logout = (req, res) => {
  try {
    res.cookie("jwt", "", { maxAge: 0 });
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.log("Error in logout controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { profilePic, bio } = req.body;
    const updates = {};
    if (bio !== undefined) {
      if (typeof bio !== "string" || bio.length > 160) return res.status(400).json({message:"Bio must be at most 160 characters"});
      updates.bio = bio.trim();
    }
    if (profilePic) {
      const uploaded = await cloudinary.uploader.upload(profilePic);
      updates.profilePic = uploaded.secure_url;
    }
    if (!Object.keys(updates).length) return res.status(400).json({message:"No profile changes"});
    const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {new:true,runValidators:true}).select("-password");
    const {googleSub,...safe}=updatedUser.toObject();res.status(200).json({...safe,googleLinked:!!googleSub});
  } catch (error) {
    console.log("error in update profile:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const checkAuth = (req, res) => {
  try {
    const {googleSub,...safe}=req.user.toObject();res.status(200).json({...safe,googleLinked:!!googleSub});
  } catch (error) {
    console.log("Error in checkAuth controller", error.message);
    res.status(500).json({ message: "Internal Server Error" });
  }
};