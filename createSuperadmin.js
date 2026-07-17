// createSuperadmin.js
import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "./src/models/User.js";

dotenv.config();

async function main() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB");

    const exists = await User.isSuperadminExists();
    if (exists) {
      console.log("Superadmin already exists");
      return;
    }

    const superadmin = await User.create({
      name: "Cyber Brain",
      username: "superadmin",
      phone: "+44 7468 651524", // replace with your phone
      password: "ManlikeEmma253500", // use a strong password
      roles: ["superadmin"],
    });

    console.log("Superadmin created successfully:", superadmin);
  } catch (err) {
    console.error("Error creating superadmin:", err);
  } finally {
    mongoose.disconnect();
  }
}

main();
