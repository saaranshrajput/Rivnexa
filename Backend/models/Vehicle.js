import mongoose from "mongoose";

const vehicleSchema = new mongoose.Schema(
  {
    household: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Household",
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    vehicle_name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    make: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    model: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    variant: {
      type: String,
      default: null,
      trim: true,
    },
    registration_number: {
      type: String,
      default: null,
      trim: true,
      uppercase: true,
    },
    manufacture_year: {
      type: Number,
      default: null,
      min: 1886,
    },
    fuel_type: {
      type: String,
      enum: [
        "petrol",
        "diesel",
        "cng",
        "lpg",
        "electric",
        "hybrid",
        "other",
        null,
      ],
      default: null,
    },
    transmission: {
      type: String,
      enum: ["manual", "automatic", "amt", "cvt", "dct", "other", null],
      default: null,
    },
    photo_path: {
      type: String,
      default: null,
    },
    fuelEntries: [
      {
        date: { type: String, required: true },
        odometer: { type: Number, required: true, min: 0 },
        litres: { type: Number, required: true, min: 0.01 },
        pricePerLitre: { type: Number, required: true, min: 0 },
        fullTank: { type: Boolean, default: false },
        drivingType: { type: String, enum: ["city", "highway", "mixed"], default: "mixed" },
        mileage: { type: Number, default: null },
        costPerKm: { type: Number, default: null },
      },
    ],
    maintenanceRecords: [
      {
        category: { type: String, required: true, trim: true },
        date: { type: String, required: true },
        odometer: { type: Number, default: null, min: 0 },
        cost: { type: Number, default: 0, min: 0 },
        note: { type: String, default: "", trim: true },
        nextDueDate: { type: String, default: "" },
        nextDueOdometer: { type: Number, default: null, min: 0 },
      },
    ],
    documents: [
      {
        type: { type: String, required: true, trim: true },
        expiryDate: { type: String, required: true },
      },
    ],
  },
  { timestamps: true },
);

export default mongoose.model("Vehicle", vehicleSchema);
