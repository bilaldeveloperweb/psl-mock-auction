const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

const { connectDb } = require('../db');
const Team = require('../models/Team');
const User = require('../models/User');

dotenv.config();

// ─── Retentions per team (pre-loaded into squad) ───
const RETENTIONS = {
  'Lahore Qalandars': [
    { name: 'Shaheen Afridi', country: 'Pakistan', role: 'Bowler', source: 'Retention', pricePkr: 0 },
    { name: 'Abdullah Shafique', country: 'Pakistan', role: 'Batsman', source: 'Retention', pricePkr: 0 },
    { name: 'Sikandar Raza', country: 'Zimbabwe', role: 'All-Rounder', source: 'Retention', pricePkr: 0 },
    { name: 'Mohammad Naeem', country: 'Pakistan', role: 'Bowler', source: 'Retention', pricePkr: 0 },
  ],
  'Karachi Kings': [
    { name: 'Hasan Ali', country: 'Pakistan', role: 'Bowler', source: 'Retention', pricePkr: 0 },
    { name: 'Abbas Afridi', country: 'Pakistan', role: 'All-Rounder', source: 'Retention', pricePkr: 0 },
    { name: 'Khushdil Shah', country: 'Pakistan', role: 'All-Rounder', source: 'Retention', pricePkr: 0 },
    { name: 'Saad Baig', country: 'Pakistan', role: 'Wicket-Keeper', source: 'Retention', pricePkr: 0 },
  ],
  'Islamabad United': [
    { name: 'Shadab Khan', country: 'Pakistan', role: 'All-Rounder', source: 'Retention', pricePkr: 0 },
    { name: 'Salman Irshad', country: 'Pakistan', role: 'Bowler', source: 'Retention', pricePkr: 0 },
    { name: 'Andries Gous', country: 'South Africa', role: 'Wicket-Keeper', source: 'Retention', pricePkr: 0 },
  ],
  'Peshawar Zalmi': [
    { name: 'Babar Azam', country: 'Pakistan', role: 'Batsman', source: 'Retention', pricePkr: 0 },
    { name: 'Sufyan Muqeem', country: 'Pakistan', role: 'Bowler', source: 'Retention', pricePkr: 0 },
    { name: 'Abdul Samad', country: 'Pakistan', role: 'All-Rounder', source: 'Retention', pricePkr: 0 },
    { name: 'Ali Raza', country: 'Pakistan', role: 'Bowler', source: 'Retention', pricePkr: 0 },
  ],
  'Quetta Gladiators': [
    { name: 'Abrar Ahmed', country: 'Pakistan', role: 'Bowler', source: 'Retention', pricePkr: 0 },
    { name: 'Usman Tariq', country: 'Pakistan', role: 'All-Rounder', source: 'Retention', pricePkr: 0 },
    { name: 'Hasan Nawaz', country: 'Pakistan', role: 'All-Rounder', source: 'Retention', pricePkr: 0 },
    { name: 'Shamyl Hussain', country: 'Pakistan', role: 'Batsman', source: 'Retention', pricePkr: 0 },
  ],
  'Sialkot Stallionz': [
    { name: 'Mohammad Nawaz', country: 'Pakistan', role: 'All-Rounder', source: 'Retention', pricePkr: 0 },
    { name: 'Salman Mirza', country: 'Pakistan', role: 'Bowler', source: 'Retention', pricePkr: 0 },
    { name: 'Ahmed Daniyal', country: 'Pakistan', role: 'Bowler', source: 'Retention', pricePkr: 0 },
    { name: 'Saad Masood', country: 'Pakistan', role: 'Batsman', source: 'Retention', pricePkr: 0 },
  ],
  'Hyderabad Kingsmen': [
    { name: 'Saim Ayub', country: 'Pakistan', role: 'Batsman', source: 'Retention', pricePkr: 0 },
    { name: 'Usman Khan', country: 'Pakistan', role: 'Batsman', source: 'Retention', pricePkr: 0 },
    { name: 'Akif Javed', country: 'Pakistan', role: 'Bowler', source: 'Retention', pricePkr: 0 },
    { name: 'Maaz Sadaqat', country: 'Pakistan', role: 'Bowler', source: 'Retention', pricePkr: 0 },
  ],
  'Rawalpindi Express': [],
};

// ─── Direct Signings per team (pre-loaded into squad) ───
const DIRECT_SIGNINGS_DATA = {
  'Lahore Qalandars': [
    { name: 'Mustafizur Rahman', country: 'Bangladesh', role: 'Bowler', source: 'Direct Signing', pricePkr: 0 },
  ],
  'Karachi Kings': [
    { name: 'Moeen Ali', country: 'England', role: 'All-Rounder', source: 'Direct Signing', pricePkr: 0 },
  ],
  'Islamabad United': [
    { name: 'Devon Conway', country: 'New Zealand', role: 'Batsman', source: 'Direct Signing', pricePkr: 0 },
  ],
  'Peshawar Zalmi': [
    { name: 'Jack Fraser-McGurk', country: 'Australia', role: 'All-Rounder', source: 'Direct Signing', pricePkr: 0 },
  ],
  'Quetta Gladiators': [
    { name: 'Spencer Johnson', country: 'Australia', role: 'Bowler', source: 'Direct Signing', pricePkr: 0 },
  ],
  'Sialkot Stallionz': [
    { name: 'Steve Smith', country: 'Australia', role: 'Batsman', source: 'Direct Signing', pricePkr: 0 },
  ],
  'Hyderabad Kingsmen': [
    { name: 'Marnus Labuschagne', country: 'Australia', role: 'Batsman', source: 'Direct Signing', pricePkr: 0 },
  ],
  'Rawalpindi Express': [],
};

const TEAMS = [
  { name: 'Lahore Qalandars', username: 'lahore', password: 'lahore123', remaining: 31.36 },
  { name: 'Karachi Kings', username: 'karachi', password: 'karachi123', remaining: 32.26 },
  { name: 'Islamabad United', username: 'islamabad', password: 'islamabad123', remaining: 34.60 },
  { name: 'Peshawar Zalmi', username: 'peshawar', password: 'peshawar123', remaining: 28.06 },
  { name: 'Rawalpindi Express', username: 'rawalpindi', password: 'rawalpindi123', remaining: 50.50 },
  { name: 'Quetta Gladiators', username: 'quetta', password: 'quetta123', remaining: 33.14 },
  { name: 'Sialkot Stallionz', username: 'sialkot', password: 'sialkot123', remaining: 30.34 },
  { name: 'Hyderabad Kingsmen', username: 'hyderabad', password: 'hyderabad123', remaining: 21.22 },
];

function isForeign(country) {
  return country.toLowerCase().trim() !== 'pakistan';
}

async function main() {
  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) throw new Error('Missing MONGODB_URI');

  const total = 50.5;

  await connectDb(MONGODB_URI);

  for (const t of TEAMS) {
    const retentions = RETENTIONS[t.name] || [];
    const directSignings = DIRECT_SIGNINGS_DATA[t.name] || [];
    const squad = [...retentions, ...directSignings];
    const squadCount = squad.length;
    const foreignCount = squad.filter(p => isForeign(p.country)).length;

    const team = await Team.findOneAndUpdate(
      { name: t.name },
      {
        $set: {
          name: t.name,
          purseTotalPkrCrore: total,
          purseRemainingPkrCrore: t.remaining,
          foreignCount: foreignCount,
          foreignLimit: 7,
          squadCount: squadCount,
          squad: squad
        }
      },
      { upsert: true, new: true }
    );

    const existing = await User.findOne({ email: t.username });
    if (!existing) {
      const passwordHash = await bcrypt.hash(t.password, 10);
      await User.create({
        email: t.username,
        passwordHash,
        role: 'team',
        teamId: team._id
      });
    }
  }

  console.log('');
  console.log('=== Team Login Credentials ===');
  for (const t of TEAMS) {
    const squad = [...(RETENTIONS[t.name] || []), ...(DIRECT_SIGNINGS_DATA[t.name] || [])];
    const fc = squad.filter(p => isForeign(p.country)).length;
    console.log(`  ${t.name.padEnd(22)} | Username: ${t.username.padEnd(12)} | Password: ${t.password} | Squad: ${squad.length} | Foreign: ${fc}/7`);
  }
  console.log('');
  console.log('Seeded teams + team users (with retentions & direct signings in squad)');
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
