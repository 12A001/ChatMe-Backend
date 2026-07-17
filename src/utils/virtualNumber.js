// src/utils/virtualNumber.js
import VirtualNumber from "../models/VirtualNumber.js";     

// numberExistsInDB helper
export async function numberExistsInDB(fullNumber) {
  const existing = await VirtualNumber.findOne({ full_number: fullNumber });
  return !!existing;
}

export async function generateVirtualNumber(countryCode, areaCode) {
  let number;
  let attempts = 0;
  do {
    const line = Math.floor(1000000 + Math.random() * 9000000);
    number = `${countryCode}${areaCode}${String(line).padStart(7, "0")}`;
    attempts++;
    if (attempts > 20) {
      throw new Error("Unable to generate unique number, try another area code");
    }
  } while (await numberExistsInDB(number));
  return number;
}
