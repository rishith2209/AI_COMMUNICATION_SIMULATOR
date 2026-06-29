/**
 * models/User.js — Mongoose schema for users.
 * Stores auth credentials, learning profile, and XP.
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      lowercase: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/\S+@\S+\.\S+/, 'Please use a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Never return password in queries by default
    },
    preferred_language: {
      type: String,
      default: 'English',
      enum: ['English', 'Hindi', 'Spanish', 'French', 'German', 'Japanese', 'Other'],
    },
    level: {
      type: String,
      default: 'Beginner',
      enum: ['Beginner', 'Intermediate', 'Advanced'],
    },
    xp: {
      type: Number,
      default: 0,
    },
    // Memory: track common mistakes for contextual correction
    common_mistakes: {
      type: [String],
      default: [],
    },
    last_scenario: {
      type: String,
      default: null,
    },
  },
  { timestamps: true } // Adds createdAt and updatedAt automatically
);

// ── Pre-save: hash password before storing ────────────────────────────────────
UserSchema.pre('save', async function (next) {
  // Only hash when password is new or modified
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// ── Instance method: compare plain password with stored hash ──────────────────
UserSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
