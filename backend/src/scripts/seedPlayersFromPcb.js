const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');

const { connectDb } = require('../db');
const Player = require('../models/Player');

dotenv.config();

// ─── Retained + Direct signing names to EXCLUDE ───
const EXCLUDED_NAMES = [
  'Shaheen Shah Afridi', 'Abdullah Shafique', 'Sikandar Raza', 'Mohammad Naeem',
  'Hasan Ali', 'Mohammad Abbas Afridi', 'Abbas Afridi', 'Khushdil Shah', 'Saad Baig',
  'Shadab Khan', 'Salman Irshad', 'Andries Gous',
  'Babar Azam', 'Sufyan Moqim', 'Sufyan Muqeem', 'Abdul Samad', 'Ali Raza',
  'Abrar Ahmed', 'Usman Tariq', 'Hasan Nawaz', 'Shamyl Hussain',
  'Mohammad Nawaz', 'Salman Mirza', 'Mohammad Salman Mirza', 'Ahmed Daniyal', 'Saad Masood',
  'Saim Ayub', 'Usman Khan', 'Akif Javed', 'Maaz Sadaqat',
  'Mustafizur Rahman', 'Moeen Ali', 'Devon Conway',
  'Jack Fraser-McGurk', 'Spencer Johnson', 'Steve Smith', 'Marnus Labuschagne',
];

// ─── Base price tiers by Sr.No range (from PCB registration list) ───
// Sr. 1-33   → PKR 42,000,000
// Sr. 34-90  → PKR 22,000,000
// Sr. 91-170 → PKR 11,000,000
// Sr. 171+   → PKR 6,000,000
function getBasePricePkr(srNo) {
  if (srNo <= 33) return 42000000;
  if (srNo <= 90) return 22000000;
  if (srNo <= 170) return 11000000;
  return 6000000;
}

async function main() {
  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) throw new Error('Missing MONGODB_URI');

  // Read pcbPlayers.js from frontend
  const filePath = path.resolve(__dirname, '../../../frontend/pcbPlayers.js');
  let fileContent = fs.readFileSync(filePath, 'utf-8');

  // Extract the JSON array from the JS module
  // The file has: export const pcbPlayers = [ ... [ {...}, {...}, ... ] ];
  // We need to extract the inner array
  const firstBracket = fileContent.indexOf('[');
  const lastBracket = fileContent.lastIndexOf(']');
  let jsonStr = fileContent.substring(firstBracket, lastBracket + 1);

  // The file has a nested array: [ \n // comment \n [ {...}, ... ] ]
  // Remove the outer array wrapper and comment
  jsonStr = jsonStr.replace(/^\[\s*\/\/[^\n]*\n\s*\[/, '[');
  // Remove trailing ] ]
  jsonStr = jsonStr.replace(/\]\s*\]$/, ']');

  const rawPlayers = JSON.parse(jsonStr);

  // Build exclude set
  const excludeSet = new Set(EXCLUDED_NAMES.map(n => n.toLowerCase().trim()));

  // Parse and map columns (file has shifted columns)
  // country = actual player name, role = actual country, name = Sr.No
  const pool = [];
  for (const p of rawPlayers) {
    if (!p.country || !p.role) continue; // skip empty/header rows
    const playerName = p.country.trim();
    const country = p.role.trim();
    const srNo = parseInt(p.name, 10);
    if (!playerName || !country || isNaN(srNo)) continue;

    // Skip excluded (retained + direct signings)
    if (excludeSet.has(playerName.toLowerCase())) continue;

    pool.push({
      name: playerName,
      country: country,
      role: 'Cricketer',
      battingStyle: '',
      bowlingStyle: '',
      basePricePkr: getBasePricePkr(srNo),
      status: 'PENDING'
    });
  }

  // Sort by basePricePkr DESC, then name ASC
  pool.sort((a, b) => b.basePricePkr - a.basePricePkr || a.name.localeCompare(b.name));

  await connectDb(MONGODB_URI);

  // Remove existing players
  await Player.deleteMany({});

  // Insert with auction order
  const docs = pool.map((p, idx) => ({
    ...p,
    auctionOrder: idx + 1
  }));

  await Player.insertMany(docs);
  console.log(`Seeded ${docs.length} players into auction pool (sorted by base price DESC)`);
  console.log(`Total in file: ${rawPlayers.length}, Excluded: ${rawPlayers.length - pool.length}`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
