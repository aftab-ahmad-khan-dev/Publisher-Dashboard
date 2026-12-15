import mongoose from 'mongoose'

/**
 * Platform-wide settings owned by the platform admin (not per workspace).
 * Secret-valued keys are stored as a tokenVault ciphertext string (see lib/platformSettings.js).
 */
const platformSettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, index: true },
    value: { type: mongoose.Schema.Types.Mixed, default: null },
    updatedBy: { type: String, default: '' },
  },
  { timestamps: true, minimize: false },
)

export const PlatformSetting = mongoose.model('PlatformSetting', platformSettingSchema)
