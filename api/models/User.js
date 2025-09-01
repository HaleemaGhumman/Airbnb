const mongoose = require("mongoose");
const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    unique: true,
    required: true,
  },
  password_hash: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user",
  },
   favorites: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Place",  
    },
  ],
  created_at: {
    type: Date,
    default: Date.now,
  },
});
const UserModel = mongoose.model("User", UserSchema);
module.exports = UserModel;
