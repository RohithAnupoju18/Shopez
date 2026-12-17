// Usage: node scripts/make-env.js <mongo_user> <mongo_pass> <host> <jwt_secret> [atlas|local]
// Example (Atlas): node scripts/make-env.js rohit "p@ss#1" cluster0.abcde.mongodb.net "mysecret" atlas
// Example (local): node scripts/make-env.js rohit "p@ss#1" 127.0.0.1:27017 "mysecret" local
const fs = require('fs');
const path = require('path');

const [user, pass, host, secret, mode = 'atlas'] = process.argv.slice(2);
if (!user || !pass || !host || !secret) {
  console.error('Usage: node scripts/make-env.js <user> <pass> <host> <jwt_secret> [atlas|local]');
  process.exit(1);
}
const u = encodeURIComponent(user);
const p = encodeURIComponent(pass);
const uri = mode === 'local'
  ? `mongodb://${u}:${p}@${host}/shopez?authSource=admin`
  : `mongodb+srv://${u}:${p}@${host}/shopez?retryWrites=true&w=majority`;

const env = `PORT=5000
CLIENT_URL=http://localhost:5173
MONGO_URI=${uri}
JWT_SECRET=${secret}
JWT_EXPIRES_IN=7d
`;
fs.writeFileSync(path.join(__dirname, '..', '.env'), env);
console.log('server/.env written (password URL-encoded).');
