// src/controllers/virtualNumberController.js
import asyncHandler from "express-async-handler";
import VirtualNumber from "../models/VirtualNumber.js";
import User from "../models/User.js";
import { generateVirtualNumber } from "../utils/virtualNumber.js";
import { countries } from "../data/countries.js"; 

// Helper: get city name from country + area code
const getCityFromCode = (countryCode, areaCode) => {
  const country = countries.find(c => c.code === countryCode);
  if (!country) return "Unknown";

  const city = country.cities.find(city => city.code === areaCode);
  if (!city) return "Unknown";

  return city.name;
};

// @desc Generate or get user's virtual number
// @route POST /api/virtual-number
// @access Private
export const getVirtualNumber = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const countryCode = req.body.countryCode || "+234"; // default
  const areaCode = req.body.areaCode || "01"; // default

  // Check if user already has a virtual number
  let virtual = await VirtualNumber.findOne({ user_id: userId });

  if (!virtual) {
    const fullNumber = await generateVirtualNumber(countryCode, areaCode);

    virtual = await VirtualNumber.create({
      user_id: userId,
      country_code: countryCode,
      area_code: areaCode,
      line_number: fullNumber.slice(-7),
      full_number: fullNumber,
      expires_at: null,
    });
  }

  // Determine location automatically
  const cityName = getCityFromCode(countryCode, areaCode);
  const countryName = countries.find(c => c.code === countryCode)?.name || "Unknown";

  await User.findByIdAndUpdate(
    userId,
    {
      phone: virtual.full_number,
      location: {
        name: `${cityName}, ${countryName}`,
        isGenerated: true,
      },
    },
    { new: true }
  );

  res.json({
    virtualNumber: virtual.full_number,
    location: `${cityName}, ${countryName}`,
  });
});
