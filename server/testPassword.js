import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

await mongoose.connect(process.env.MONGODB_URI);

const user = await mongoose.connection
  .collection('users')
  .findOne({ email: 'mansi003shukla@gmail.com' });

console.log('User found:', !!user);

const password = 'M@nsi@123';

if (user) {
  const matches = await bcrypt.compare(password, user.passwordHash);
  console.log('Password matches:', matches);
}

await mongoose.disconnect();