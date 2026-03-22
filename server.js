import express from "express";
import nodemailer from "nodemailer";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: process.env.FRONTEND_URL || "*" }));
app.use(express.json());

// Create reusable SMTP transporter using Google Workspace
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false, // true for 465, false for 587 (TLS)
  auth: {
    user: process.env.SMTP_USER,   // your admin@foundation.com
    pass: process.env.SMTP_PASS,   // your Google App Password
  },
});

// Verify SMTP connection on startup
transporter.verify((error) => {
  if (error) {
    console.error("SMTP connection error:", error);
  } else {
    console.log("SMTP server is ready to send emails.");
  }
});

app.post("/send-email", async (req, res) => {
  const { name, email, subject, message } = req.body;

  // Basic validation
  if (!name || !email || !message) {
    return res.status(400).json({ error: "Name, email, and message are required." });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: "Invalid email address." });
  }

  try {
    // 1. Send notification email to the foundation
    await transporter.sendMail({
      from: `"Foundation Contact Form" <${process.env.SMTP_USER}>`,
      to: process.env.FOUNDATION_EMAIL, // e.g. admin@foundation.com
      replyTo: email,
      subject: `New Contact Form Submission: ${subject || "No Subject"}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2c3e50; border-bottom: 2px solid #e74c3c; padding-bottom: 10px;">
            New Contact Form Submission
          </h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 10px; font-weight: bold; width: 120px; color: #555;">Name:</td>
              <td style="padding: 10px;">${name}</td>
            </tr>
            <tr style="background: #f9f9f9;">
              <td style="padding: 10px; font-weight: bold; color: #555;">Email:</td>
              <td style="padding: 10px;"><a href="mailto:${email}">${email}</a></td>
            </tr>
            <tr>
              <td style="padding: 10px; font-weight: bold; color: #555;">Subject:</td>
              <td style="padding: 10px;">${subject || "N/A"}</td>
            </tr>
            <tr style="background: #f9f9f9;">
              <td style="padding: 10px; font-weight: bold; color: #555; vertical-align: top;">Message:</td>
              <td style="padding: 10px; white-space: pre-wrap;">${message}</td>
            </tr>
          </table>
          <p style="color: #888; font-size: 12px; margin-top: 20px;">
            Sent from your foundation website contact form.
          </p>
        </div>
      `,
    });

    // 2. Send auto-reply to the user
    await transporter.sendMail({
      from: `"${process.env.FOUNDATION_NAME || "Our Foundation"}" <${process.env.SMTP_USER}>`,
      to: email,
      subject: "We received your message — Thank you!",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2c3e50;">Thank You, ${name}!</h2>
          <p style="color: #444; line-height: 1.6;">
            Email received. A staff member will be in touch within <strong>3–5 business days</strong>.
          </p>
          <p style="color: #444; line-height: 1.6;">
            If your matter is urgent, please feel free to reach us directly at
            <a href="mailto:${process.env.FOUNDATION_EMAIL}">${process.env.FOUNDATION_EMAIL}</a>.
          </p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;" />
          <p style="color: #888; font-size: 12px;">
            This is an automated message. Please do not reply to this email.
          </p>
          <p style="color: #888; font-size: 12px;">
            &copy; ${new Date().getFullYear()} ${process.env.FOUNDATION_NAME || "Our Foundation"}. All rights reserved.
          </p>
        </div>
      `,
    });

    res.status(200).json({ success: true, message: "Email sent successfully." });
  } catch (error) {
    console.error("Error sending email:", error);
    res.status(500).json({ error: "Failed to send email. Please try again later." });
  }
});

// Health check
app.get("/health", (_, res) => res.json({ status: "ok" }));

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});