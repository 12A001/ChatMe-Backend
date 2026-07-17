import mongoose from "mongoose";
import bcrypt from "bcryptjs";

// Normalize phone: remove spaces/dashes, keep leading +
const normalizePhone = (phone) => {
  if (!phone) return phone;
  return phone.replace(/[^\d+]/g, '');
};

// Format phone for display: +44 7468 651524
const formatPhone = (phone) => {
  if (!phone) return phone;
  const match = phone.match(/^(\+\d{1,3})(\d{4})(\d{6,10})$/);
  if (match) {
    return `${match[1]} ${match[2]} ${match[3]}`;
  }
  return phone;
};

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true },

    username: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      index: true,
    },

     avatar: {
      type: String,
      default: null, // null allows fallback to first letter if no image yet
    },

    phone: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
      set: normalizePhone,
      validate: {
        validator: function (v) {
          return /^(\+\d{1,3})?\d{6,14}$/.test(v);
        },
        message: (props) => `${props.value} is not a valid phone number!`,
      },
    },

    password: {
      type: String,
      required: true,
      select: false,
    },

    avatar: { type: String },
    bio: { type: String, default: "" },

    virtualNumber: {
      country_code: String,
      area_code: String,
      line_number: String,
      full_number: String,
      expires_at: Date,
      is_premium: { type: Boolean, default: false },
    },

    location: {
      name: { type: String, default: "" },
      isGenerated: { type: Boolean, default: false },
    },

    resetOTP: String,
    resetOTPExpire: Date,

   roles: {
  type: [String],
  enum: ["user", "admin", "superadmin"],
  default: ["user"],
},
  },
  { timestamps: true }
);

/** 🔐 Hash password & normalize phone before save */
UserSchema.pre("save", async function () {
  if (this.isModified("phone")) {
    this.phone = normalizePhone(this.phone);
  }

  if (this.isModified("password")) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }
});

/** 🔐 Hash password & normalize phone before update */
UserSchema.pre("findOneAndUpdate", async function () {
  const update = this.getUpdate();

  if (update?.phone) {
    update.phone = normalizePhone(update.phone);
  }

  if (update?.password) {
    const salt = await bcrypt.genSalt(10);
    update.password = await bcrypt.hash(update.password, salt);
  }
});

/** 🔑 Password comparison */
UserSchema.methods.matchPassword = function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

/** 📱 Virtual for formatted phone display */
UserSchema.virtual("formattedPhone").get(function () {
  return formatPhone(this.phone);
});

UserSchema.set("toJSON", { virtuals: true });
UserSchema.set("toObject", { virtuals: true });

// Check if a superadmin already exists
UserSchema.statics.isSuperadminExists = async function () {
  return (await this.countDocuments({ roles: "superadmin" })) > 0;
};

export default mongoose.model("User", UserSchema);
