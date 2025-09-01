const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const path = require("path");

const User = require("./models/User.js");
const Place = require("./models/Place.js");
const Booking = require("./models/Booking.js");

const app = express();

// Cloudinary config
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});
const jwtSecret = process.env.SECRET_KEY;
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: "uploads",
    allowed_formats: ["jpg", "jpeg", "png", "gif"],
  },
});

mongoose.set("strictQuery", false);
mongoose
  .connect(process.env.MONGO_URL, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log("MongoDB connection error:", err));

const bcryptSalt = bcrypt.genSaltSync(10);

// Middleware
app.use(express.json());
app.use(cookieParser());
app.use(cors({ credentials: true, origin: "http://localhost:5173" }));

// Helper function to get user data from JWT
function getUserDataFromReq(req) {
  return new Promise((resolve, reject) => {
    const token = req.cookies?.token || req.headers?.authorization?.split(" ")[1];
    if (!token) {
      return reject("No token provided"); // ✅ just a string, not an Error
    }
    jwt.verify(token, jwtSecret, {}, (err, userData) => {
      if (err) return reject("Invalid token");
      resolve(userData);
    });
  });
}


// ------------------- API Routes ------------------- //
// Test
app.get("/api/test", (req, res) => res.json("test ok"));
// Register
app.post("/api/register", async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const userDoc = await User.create({
      name,
      email,
      password_hash: bcrypt.hashSync(password, bcryptSalt),
      role: "user",   // 👉 yahan fix, hamesha "user" hi save hoga
    });

    res.json({ success: true, userDoc });
  } catch (error) {
    console.error("Registration Error:", error);
    res.status(422).json({ success: false, error: error.message });
  }
});


// Login
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  const userDoc = await User.findOne({ email });
  if (!userDoc) return res.status(404).json("User not found");

  const passOk = bcrypt.compareSync(password, userDoc.password_hash);
  if (!passOk) return res.status(422).json("Password incorrect");

  jwt.sign(
    { email: userDoc.email, id: userDoc._id, role: userDoc.role },
    process.env.SECRET_KEY,
    {},
    (err, token) => {
      if (err) throw err;
      res.cookie("token", token).json({userDoc, token});
    }
  );
});

// // Profile
// app.get("/api/profile", (req, res) => {
//   const { token } = req.cookies;
//   if (!token) return res.json(null);

//   jwt.verify(token, process.env.SECRET_KEY, {}, async (err, userData) => {
//     if (err) throw err;
//     const { name, email, _id } = await User.findById(userData.id);
//     res.json({ name, email, _id });
//   });
// });
// Get user profile
app.get("/api/profile", async (req, res) => {
  const { token } = req.cookies;
  if (!token) return res.json(null);

  jwt.verify(token, process.env.SECRET_KEY, {}, async (err, userData) => {
    if (err) return res.status(401).json({ error: "Unauthorized" });

    const user = await User.findById(userData.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    res.json({
      name: user.name,
      email: user.email,
      role: user.role,
      created_at: user.created_at,
      _id: user._id,
    });
  });
});

// Update profile
app.put("/api/profile", async (req, res) => {
  const { token } = req.cookies;
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  jwt.verify(token, process.env.SECRET_KEY, {}, async (err, userData) => {
    if (err) return res.status(401).json({ error: "Unauthorized" });

    const { name, email, password } = req.body;
    const user = await User.findById(userData.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    // Update fields
    if (name) user.name = name;
    if (email) user.email = email;
    if (password) {
      const salt = await bcrypt.genSalt(10);
      user.password_hash = await bcrypt.hash(password, salt);
    }

    await user.save();
    res.json({
      message: "Profile updated successfully",
      user: {
        name: user.name,
        email: user.email,
        role: user.role,
         created_at: user.created_at, // ✅ add this
      },
    });
  });
});
// // Logout
 app.post("/api/logout", (req, res) => res.cookie("token", "").json(true));
// Logout
// app.post("/api/logout", (req, res) => {
//   res
//     .cookie("token", "", {
//       httpOnly: true,
//       expires: new Date(0),
//       path: "/",
//     })
//     .json({ message: "Logged out successfully" });
// });

// Delete account
app.delete("/api/profile", async (req, res) => {
  const { token } = req.cookies;
  if (!token) return res.status(401).json({ error: "Unauthorized" });

  jwt.verify(token, process.env.SECRET_KEY, {}, async (err, userData) => {
    if (err) return res.status(401).json({ error: "Unauthorized" });

    const user = await User.findById(userData.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    await User.findByIdAndDelete(userData.id);

    // Clear the token after deleting
    res
      .cookie("token", "", { httpOnly: true, expires: new Date(0), path: "/" })
      .json({ message: "Account deleted successfully" });
  });
});
// Add to favorites
app.post("/api/favorites", async (req, res) => {
  const userData = await getUserDataFromReq(req)
  const { placeId } = req.body

  const user = await User.findById(userData.id)
  if (!user.favorites.includes(placeId)) {
    user.favorites.push(placeId)
    await user.save()
  }
  res.json(user.favorites)
})

// Remove from favorites
app.delete("/favorites/:id", async (req, res) => {
  const userData = await getUserDataFromReq(req)
  const user = await User.findById(userData.id)
  user.favorites = user.favorites.filter(fav => fav.toString() !== req.params.id)
  await user.save()
  res.json(user.favorites)
})

// Get all favorites with place details
app.get("/api/favorites", async (req, res) => {
  const userData = await getUserDataFromReq(req)
  const user = await User.findById(userData.id).populate("favorites")
  res.json(user.favorites)
})

// Upload by link
app.post("/api/upload-by-link", async (req, res) => {
  const { link } = req.body;
  try {
    const result = await cloudinary.uploader.upload(link, {
      folder: "uploads",
      allowed_formats: ["jpg", "jpeg", "png", "gif"],
    });
    res.json(result.secure_url);
  } catch (error) {
    res.status(500).json({ error: "Failed to upload image to Cloudinary" });
  }
});

// Upload photos from device
const photosMiddleware = multer({ storage: storage }).array("photos", 100);
app.post("/api/upload", photosMiddleware, (req, res) => {
  const uploadedFiles = req.files.map((f) => f.path);
  res.json(uploadedFiles);
});

// Places routes
app.post("/api/places", async (req, res) => {
  const token = req.cookies.token;
  const {
    title,
    description,
    address,
    addedPhotos,
    perks,
    extraInfo,
    checkIn,
    checkOut,
    maxGuests,
    price,
  } = req.body;

  jwt.verify(token, process.env.SECRET_KEY, {}, async (err, userData) => {
    if (err) throw err;
    const placeDoc = await Place.create({
      owner: userData.id,
      title,
      description,
      address,
      photos: addedPhotos,
      perks,
      extraInfo,
      checkIn,
      checkOut,
      maxGuests,
      price,
    });
    res.json(placeDoc);
  });
});

app.get("/api/user-places", async (req, res) => {
  const token = req.cookies.token;
  jwt.verify(token, process.env.SECRET_KEY, {}, async (err, userData) => {
    if (err) throw err;
    res.json(await Place.find({ owner: userData.id }));
  });
});

app.get("/api/places/:id", async (req, res) => {
  const { id } = req.params;
  res.json(await Place.findById(id));
});

app.put("/api/places", async (req, res) => {
  const token = req.cookies.token;
  const { id, title, description, address, addedPhotos, perks, extraInfo, checkIn, checkOut, maxGuests, price } = req.body;

  jwt.verify(token, process.env.SECRET_KEY, {}, async (err, userData) => {
    if (err) throw err;
    const placeDoc = await Place.findById(id);
    if (userData.id === placeDoc.owner.toString()) {
      placeDoc.set({ title, description, address, photos: addedPhotos, perks, extraInfo, checkIn, checkOut, maxGuests, price });
      await placeDoc.save();
      res.json("ok");
    }
  });
});

app.get("/api/places", async (req, res) => {
  res.json(await Place.find());
});

// Bookings
app.post("/api/bookings", async (req, res) => {
  const { checkIn, checkOut, name, phone, place, price, guests } = req.body;
  const userData = await getUserDataFromReq(req);
  const bookingDoc = await Booking.create({
    checkIn,
    checkOut,
    name,
    phone,
    place,
    price,
    guests,
    user: userData.id,
  });
  res.json(bookingDoc);
});

app.get("/api/bookings", async (req, res) => {
  const userData = await getUserDataFromReq(req);
  res.json(await Booking.find({ user: userData.id }).populate("place"));
});

// // ------------------- Serve React Frontend ------------------- //
// app.use(express.static(path.join(__dirname, "..", "client", "dist")));

// app.get("*", (req, res) => {
//   res.sendFile(path.join(__dirname, "..", "client", "dist", "index.html"));
// });

// Start server
const PORT = process.env.PORT || 8000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
app.get('/', (req, res) => {
  res.send("Server is running");
});

