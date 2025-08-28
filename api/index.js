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
      return reject(new Error("No token provided"));
    }
    jwt.verify(token, jwtSecret, {}, (err, userData) => {
      if (err) return reject(err);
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
      password: bcrypt.hashSync(password, bcryptSalt),
    });
    res.json({ success: true, userDoc });
  } catch (error) {
    res.status(422).json(error);
  }
});

// Login
app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;
  const userDoc = await User.findOne({ email });
  if (!userDoc) return res.status(404).json("User not found");

  const passOk = bcrypt.compareSync(password, userDoc.password);
  if (!passOk) return res.status(422).json("Password incorrect");

  jwt.sign(
    { email: userDoc.email, id: userDoc._id },
    process.env.SECRET_KEY,
    {},
    (err, token) => {
      if (err) throw err;
      res.cookie("token", token).json(userDoc);
    }
  );
});

// Profile
app.get("/api/profile", (req, res) => {
  const { token } = req.cookies;
  if (!token) return res.json(null);

  jwt.verify(token, process.env.SECRET_KEY, {}, async (err, userData) => {
    if (err) throw err;
    const { name, email, _id } = await User.findById(userData.id);
    res.json({ name, email, _id });
  });
});

// Logout
app.post("/api/logout", (req, res) => res.cookie("token", "").json(true));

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

