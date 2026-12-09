import { verifyEmailConnection } from '../src/services/emailService.js';

console.log('Starting Brevo SMTP test...');

async function testEmail() {
  try {
    await verifyEmailConnection();
    console.log('SUCCESS: Brevo SMTP connection established!');
  } catch (error) {
    console.error('SMTP connection failed:', error.message);
  }
}

testEmail();