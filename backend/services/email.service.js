// Email Service using Google SMTP
const nodemailer = require('nodemailer');

// Google SMTP Configuration
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false, // use TLS
  auth: {
    user: process.env.GOOGLE_EMAIL,
    pass: process.env.GOOGLE_APP_PASSWORD,
  },
});

// Sender email (your Gmail address)
const senderEmail = process.env.GOOGLE_EMAIL || "noreply@chartersbusiness.com";

/**
 * Send notification to admin when someone starts an instant meeting
 */
const sendInstantMeetingNotification = async ({
  hostName,
  hostEmail,
  meetingLink,
  meetingNumber,
}) => {
  const adminEmail = process.env.ADMIN_EMAIL || "admin@chartersbusiness.com";

  try {
    await transporter.sendMail({
      from: `"Charters Business" <${senderEmail}>`,
      to: adminEmail,
      subject: `Someone is waiting in a meeting - ${meetingNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #B30437;">Someone is waiting in a meeting</h2>
          <p><strong>${hostName}</strong> (${hostEmail}) has started an instant meeting and is waiting for you to join.</p>
          <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Meeting Number:</strong> ${meetingNumber}</p>
            <p style="margin: 5px 0;"><strong>Host:</strong> ${hostName}</p>
            <p style="margin: 5px 0;"><strong>Email:</strong> ${hostEmail}</p>
          </div>
          <p>
            <a href="${meetingLink}" style="background:#B30437;color:white;padding:12px 24px;text-decoration:none;border-radius:5px;display:inline-block;">
              Join Meeting
            </a>
          </p>
        </div>
      `,
    });

    console.log("Instant meeting notification sent successfully");
    return { success: true, message: "Notification email sent successfully" };
  } catch (error) {
    console.error(
      "❌ Failed to send instant meeting notification:",
      error.message,
    );
    return { success: false, message: error.message };
  }
};

/**
 * Send confirmation email when a meeting is scheduled
 */
const sendScheduledMeetingConfirmation = async ({
  hostName,
  hostEmail,
  meetingLink,
  meetingNumber,
  scheduledDate,
  scheduledTime,
  subject,
}) => {
  const formattedDate = new Date(scheduledDate).toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const adminEmail = process.env.ADMIN_EMAIL || "admin@chartersbusiness.com";
  const meetingSubject = subject || "Charters Business Meeting";

  try {
    // Send confirmation to the host
    await transporter.sendMail({
      from: `"Charters Business" <${senderEmail}>`,
      to: hostEmail,
      subject: `Meeting Confirmed - ${meetingSubject}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #B30437;">Meeting Scheduled Successfully!</h2>
          <p>Hello ${hostName},</p>
          <p>Your meeting has been confirmed.</p>
          <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Subject:</strong> ${meetingSubject}</p>
            <p style="margin: 5px 0;"><strong>Date:</strong> ${formattedDate}</p>
            <p style="margin: 5px 0;"><strong>Time:</strong> ${scheduledTime}</p>
            <p style="margin: 5px 0;"><strong>Meeting Number:</strong> ${meetingNumber}</p>
          </div>
          <p>
            <a href="${meetingLink}" style="background:#B30437;color:white;padding:12px 24px;text-decoration:none;border-radius:5px;display:inline-block;">
              Join Meeting
            </a>
          </p>
          <p style="color: #666; font-size: 14px; margin-top: 20px;">
            Add this to your calendar and join at the scheduled time.
          </p>
        </div>
      `,
    });

    // Also notify admin
    await transporter.sendMail({
      from: `"Charters Business" <${senderEmail}>`,
      to: adminEmail,
      subject: `New Meeting Scheduled - ${meetingNumber}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #B30437;">New Meeting Scheduled</h2>
          <p><strong>${hostName}</strong> (${hostEmail}) has scheduled a meeting.</p>
          <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Subject:</strong> ${meetingSubject}</p>
            <p style="margin: 5px 0;"><strong>Date:</strong> ${formattedDate}</p>
            <p style="margin: 5px 0;"><strong>Time:</strong> ${scheduledTime}</p>
            <p style="margin: 5px 0;"><strong>Meeting Number:</strong> ${meetingNumber}</p>
          </div>
          <p>
            <a href="${meetingLink}" style="background:#B30437;color:white;padding:12px 24px;text-decoration:none;border-radius:5px;display:inline-block;">
              Join Meeting
            </a>
          </p>
        </div>
      `,
    });

    console.log("Meeting confirmation emails sent successfully");
    return { success: true, message: "Confirmation emails sent successfully" };
  } catch (error) {
    console.error("❌ Failed to send meeting confirmation:", error.message);
    return { success: false, message: error.message };
  }
};

const htmlEntities = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeHtml = (value) => String(value || "-").replace(/[&<>"']/g, (char) => htmlEntities[char]);

const sendContactEnquiryNotification = async ({
  fullName,
  email,
  phone,
  enquiryType,
  course,
  companyName,
  message,
} = {}) => {
  if (!process.env.GOOGLE_EMAIL || !process.env.GOOGLE_APP_PASSWORD) {
    console.warn("Contact enquiry email not configured");
    return { success: false, message: "Email not configured" };
  }

  try {
    const subjectType = enquiryType.replace(/[\r\n]/g, "");
    const subjectName = fullName.replace(/[\r\n]/g, "");
    await transporter.sendMail({
      from: "\"Charters Business\" <" + senderEmail + ">",
      to: process.env.ADMIN_EMAIL || "admission@chartersunion.com",
      replyTo: email,
      subject: "New contact enquiry: " + subjectType + " — " + subjectName,
      html: [
        "<p><strong>Full name:</strong> " + escapeHtml(fullName) + "</p>",
        "<p><strong>Email:</strong> " + escapeHtml(email) + "</p>",
        "<p><strong>Phone:</strong> " + escapeHtml(phone) + "</p>",
        "<p><strong>Enquiry type:</strong> " + escapeHtml(enquiryType) + "</p>",
        "<p><strong>Course:</strong> " + escapeHtml(course) + "</p>",
        "<p><strong>Company name:</strong> " + escapeHtml(companyName) + "</p>",
        "<p><strong>Message:</strong> " + escapeHtml(message) + "</p>",
      ].join("\n"),
    });

    return { success: true };
  } catch {
    console.error("Failed to send contact enquiry notification");
    return { success: false };
  }
};

module.exports = {
  sendInstantMeetingNotification,
  sendScheduledMeetingConfirmation,
  sendContactEnquiryNotification,
};
