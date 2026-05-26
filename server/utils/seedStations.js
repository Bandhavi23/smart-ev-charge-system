const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Station = require("../models/Station");
const User = require("../models/User");

const stationsData = [
  {
    name: "Downtown EV Hub",
    location: { lat: 17.3850, lng: 78.4867 },
    chargers: 5,
    occupiedSlots: 0,
    chargerRates: { slow: 10.00, fast: 18.00, superfast: 25.00 }
  },
  {
    name: "GreenDrive Station (Tech Park)",
    location: { lat: 17.4483, lng: 78.3741 },
    chargers: 3,
    occupiedSlots: 0,
    chargerRates: { slow: 8.00, fast: 15.00, superfast: 22.00 }
  },
  {
    name: "Supercharge Alley (Highway)",
    location: { lat: 17.4837, lng: 78.5482 },
    chargers: 8,
    occupiedSlots: 0,
    chargerRates: { slow: 12.00, fast: 20.00, superfast: 28.00 }
  }
];

const seedDB = async () => {
  try {
    // 1. Seed Stations (re-create to apply new INR rates)
    await Station.deleteMany({});
    await Station.insertMany(stationsData);
    console.log("Database seeded: 3 default charging stations added.");

    // 2. Seed Admin User
    const adminEmail = "admin@ev.com";
    const adminExists = await User.findOne({ email: adminEmail });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash("admin123", 10);
      const admin = new User({
        name: "Station Admin",
        email: adminEmail,
        password: hashedPassword,
        role: "admin"
      });
      await admin.save();
      console.log(`Database seeded: Admin user created (${adminEmail} / admin123).`);
    } else {
      console.log("Admin user already exists. Skipping user seeding.");
    }
  } catch (error) {
    console.error("Error seeding the database:", error);
  }
};

module.exports = seedDB;
