const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.mailtrap.io',
  port: parseInt(process.env.EMAIL_PORT || '2525'),
  auth: {
    user: process.env.EMAIL_USER || '',
    pass: process.env.EMAIL_PASS || '',
  },
});

/**
 * Sends a structured, tailored automated email based on candidate evaluation results.
 * @param {string} to - Candidate email address
 * @param {string} candidateName - Candidate Name
 * @param {string} jobTitle - Applied Job Title
 * @param {string} status - Candidate status (Shortlist, Interview, Reject/Review)
 * @param {number} matchScore - Cosine similarity match score
 * @param {Array<string>} feedbackItems - SWOT/weakness details to draft useful feedback
 */
const sendCandidateUpdate = async (to, candidateName, jobTitle, status, matchScore, feedbackItems = []) => {
  if (!process.env.EMAIL_USER) {
    console.log(`[Email Mock] Nodemailer credentials not configured. Skipping transmission.
      Destination: ${to}
      Subject: Application Update - ${jobTitle}
      Status: ${status} | Score: ${matchScore}%
    `);
    return;
  }

  let subject = '';
  let bodyHtml = '';

  const feedbackList = feedbackItems.length > 0
    ? `<ul>${feedbackItems.map(item => `<li>${item}</li>`).join('')}</ul>`
    : '<p>Our recruitment team is reviewing your impressive credentials.</p>';

  if (status === 'Shortlist' || status === 'Interview') {
    subject = `Great News! Next Steps for the ${jobTitle} role - ${candidateName}`;
    bodyHtml = `
      <div style="font-family: sans-serif; padding: 20px; color: #333; line-height: 1.6;">
        <h2 style="color: #4F46E5;">Congratulations, ${candidateName}!</h2>
        <p>Your resume scored a matching index of <strong>${matchScore}%</strong> against our core requirement specifications.</p>
        <p>We are delighted to move you to the next phase of our process. Our automated assessment pipeline highlighted several key alignments in your profile.</p>
        <h4 style="margin-bottom: 5px;">Key Areas Highlighted:</h4>
        ${feedbackList}
        <p>Our recruitment desk will contact you shortly to lock in a slot. Thank you for your patience and interest in our team.</p>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="font-size: 0.85em; color: #777;">Sent automatically by AI Recruiter Engine.</p>
      </div>
    `;
  } else {
    subject = `Application Update: ${jobTitle} - ${candidateName}`;
    bodyHtml = `
      <div style="font-family: sans-serif; padding: 20px; color: #333; line-height: 1.6;">
        <h2>Hello ${candidateName},</h2>
        <p>Thank you for expressing interest in the <strong>${jobTitle}</strong> position. Our recruiting agents have finalized the review of your credentials.</p>
        <p>Unfortunately, we will not be moving forward with your application at this time. Our screening engine detected several domain gaps or missing tools that are essential for immediate project rollout.</p>
        <h4 style="margin-bottom: 5px;">Areas for Upskilling Recommendation:</h4>
        ${feedbackList}
        <p>We will keep your file active in our database for future opportunities that align better. We wish you the best of luck in your search.</p>
        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="font-size: 0.85em; color: #777;">Sent automatically by AI Recruiter Engine.</p>
      </div>
    `;
  }

  const mailOptions = {
    from: process.env.EMAIL_FROM || '"Recruiter Engine" <no-reply@recruiter-engine.com>',
    to,
    subject,
    html: bodyHtml,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`Email transmitted successfully. MessageID: ${info.messageId}`);
    return info;
  } catch (error) {
    console.error(`Mailer operation failed: ${error.message}`);
    throw error;
  }
};

module.exports = { sendCandidateUpdate };
