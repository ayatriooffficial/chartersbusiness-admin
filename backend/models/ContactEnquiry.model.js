const mongoose = require('mongoose');

const contactEnquirySchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    phone: { type: String, trim: true, default: '' },
    enquiryType: {
      type: String,
      required: true,
      enum: ['Admission', 'Placement', 'Business'],
    },
    course: {
      type: String,
      trim: true,
      default: '',
      required() {
        return this.enquiryType === 'Admission' || this.enquiryType === 'Placement';
      },
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
      required() {
        return this.enquiryType === 'Business';
      },
    },
    message: { type: String, trim: true, default: '', maxlength: 5000 },
    status: {
      type: String,
      enum: ['new', 'in-progress', 'resolved'],
      default: 'new',
    },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

contactEnquirySchema.index({ createdAt: -1 });
contactEnquirySchema.index({ status: 1, createdAt: -1 });
contactEnquirySchema.index({ email: 1 });

module.exports = mongoose.model('ContactEnquiry', contactEnquirySchema);
