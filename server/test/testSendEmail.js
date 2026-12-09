
import { sendEmail } from '../src/services/emailService.js';

async function testSendEmail() {
  try {
    console.log('Sending test email...');

    await sendEmail({
      to: 'mansi003shukla@gmail.com',
      subject: 'NexusFlow Email Test',
      text: 'Congratulations! Your NexusFlow email service is working.',
      html: `
        <h2>Welcome to NexusFlow!</h2>
        <p>Your email service is working successfully.</p>
        <p>This is a test email from your NexusFlow project.</p>
      `,
    });

    console.log('SUCCESS: Test email sent!');
  } catch (error) {
    console.error('Email sending failed:', error.message);
  }
}

testSendEmail();
