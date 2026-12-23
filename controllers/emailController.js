
const transporter = require("../config/emailConfig");
const User = require("../models/User");

exports.sendStudentEmail = async (req, res) => {
  try {
    const { studentId } = req.params;
    const { subject, message } = req.body;

    if (!subject || !message) {
      return res.status(400).json({
        message: "Subject and message are required."
      });
    }

    const student = await User.findOne({
      _id: studentId,
      role: "student"
    });

    if (!student) {
      return res.status(404).json({
        message: "Student not found."
      });
    }

    // Prevent HTML injection in student message
    const escapeHtml = (value) =>
      String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[char]);

    const safeName = escapeHtml(student.name);
    const safeMessage = escapeHtml(message).replace(/\n/g, "<br>");

    await transporter.sendMail({
      from: `"Incliff Training Institute" <${process.env.EMAIL_USER}>`,
      to: student.email,
      subject,
      text: `Hello ${student.name},\n\n${message}\n\nRegards,\nTraining Institute Admin`,
      html: `
        <!DOCTYPE html>
        <html>
        <body style="margin:0;padding:20px;background:#f4f4f4;font-family:Arial,sans-serif;">

          <div style="max-width:600px;margin:auto;background:#ffffff;border-radius:12px;overflow:hidden;">

            <div style="background:#f5c400;padding:25px;text-align:center;">
              <h2 style="margin:0;color:#111;">
                🎓 Training Institute
              </h2>
              <p style="margin:8px 0 0;color:#333;">
                Student Communication
              </p>
            </div>

            <div style="padding:30px;color:#333;">

              <h2 style="color:#222;">
                Hello ${safeName}!
              </h2>

              <p style="color:#666;">
                You have received a new message from your institute.
              </p>

              <div style="background:#fff9df;padding:20px;border-left:4px solid #f5c400;border-radius:6px;margin:20px 0;">
                <div style="font-size:15px;line-height:1.7;">
                  ${safeMessage}
                </div>
              </div>

              <p style="margin-top:30px;">
                Regards,<br/>
                <strong>Training Institute Admin</strong>
              </p>

            </div>

            <div style="background:#222;padding:15px;text-align:center;">
              <p style="color:#ddd;font-size:12px;margin:0;">
                This email was sent by your Training Institute.
              </p>
            </div>

          </div>

        </body>
        </html>
      `
    });

    res.status(200).json({
      message: `Email sent successfully to ${student.name}.`
    });

  } catch (error) {
    console.error("Email Error:", error);

    res.status(500).json({
      message: "Unable to send email."
    });
  }
};


