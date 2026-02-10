# PSL Mock Auction – Real-Time Multi-User Cricket Auction System

A production-grade, real-time cricket auction web application built with **Node.js + Express + Socket.IO + MongoDB**. Features a server-authoritative auction engine with 30-second bid timers, JWT authentication, role-based access (Admin / Team), and a premium dark glassmorphism UI.

## Architecture

```
frontend/          Static HTML/CSS/JS (deploy to Netlify)
backend/           Express + Socket.IO server (deploy to Render)
  src/
    models/        Mongoose schemas (User, Team, Player, Auction, Bid)
    routes/        REST API endpoints
    sockets/       Socket.IO real-time handlers
    services/      Auction engine, JWT, admin seed
    middleware/    Auth guards
    scripts/       Database seeders
```

## Quick Start (Local Development)

### Prerequisites
- Node.js 18+
- MongoDB Atlas free cluster (or local MongoDB)

### 1. Set up MongoDB Atlas
1. Go to https://cloud.mongodb.com
2. Create a free M0 cluster
3. Create a database user
4. Whitelist your IP (or `0.0.0.0/0` for development)
5. Get your connection string

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI, admin credentials, etc.
npm install
```

### 3. Configure `.env`
```env
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb+srv://YOUR_USER:YOUR_PASS@cluster0.xxxxx.mongodb.net/psl_auction?retryWrites=true&w=majority
JWT_SECRET=your_secret_key_here
ADMIN_EMAIL=admin@psl.com
ADMIN_PASSWORD=Admin@123
AUCTION_ID=main
USD_TO_PKR=280
TEAM_DEFAULT_PASSWORD=Team@123
```

### 4. Seed Database
```bash
# Seed 8 teams + team user accounts
npm run seed:teams

# Seed 80+ players into auction pool
npm run seed:players
```

### 5. Start Backend
```bash
npm run dev
# Server starts on http://localhost:4000
```

### 6. Serve Frontend
You can use any static file server. For example:
```bash
cd frontend
npx serve .
# Or just open index.html in browser and update API_URL in js/config.js
```

> **Important:** Update `API_URL` in `frontend/js/config.js` to match your backend URL.

## Login Credentials

### Admin
- **Email:** `admin@psl.com` (or whatever you set in `.env`)
- **Password:** `Admin@123` (or whatever you set in `.env`)

### Team Users (auto-created by seed script)
| Team | Email | Password |
|------|-------|----------|
| Lahore Qalandars | lahoreqalandars@team.local | Team@123 |
| Karachi Kings | karachikings@team.local | Team@123 |
| Islamabad United | islamabadunited@team.local | Team@123 |
| Peshawar Zalmi | peshawarzalmi@team.local | Team@123 |
| Rawalpindi Express | rawalpindiexpress@team.local | Team@123 |
| Quetta Gladiators | quettagladiators@team.local | Team@123 |
| Sialkot Stallionz | sialkotstallionz@team.local | Team@123 |
| Hyderabad Kingsmen | hyderabadkingsmen@team.local | Team@123 |

> Password is whatever you set as `TEAM_DEFAULT_PASSWORD` in `.env`.

## How the Auction Works

1. **Admin starts auction** from Admin Dashboard or Live Auction page
2. First player (highest base price) appears on ALL connected screens
3. Any team can bid — bids update LIVE on all screens via Socket.IO
4. After each bid, a **30-second server-side countdown** starts
5. If a new bid comes in, timer resets to 30 seconds
6. If timer expires with a bid → **Player SOLD** to last bidder, purse deducted
7. If timer expires with no bids → **Player UNSOLD**
8. Next player auto-loads
9. After main pool ends → **Unsold round** starts automatically

## Server-Enforced Rules

- Squad size: **16–20 players** per team
- Foreign players: **max 7** per team
- Minimum bid: base price (first bid) or last bid + $1 (subsequent)
- Purse check: bid amount converted to PKR crore, must not exceed remaining purse
- Admin **cannot** bid
- All state lives on server — frontend is view + input only

## Pages

| Page | URL | Access |
|------|-----|--------|
| Login | `index.html` | Public |
| Admin Dashboard | `admin.html` | Admin only |
| Live Auction | `auction.html` | All logged-in users |
| Team Dashboard | `team.html` | Team users only |
| Sold Players | `sold.html` | All logged-in users |
| Unsold Players | `unsold.html` | All logged-in users |
| Retentions | `retentions.html` | All logged-in users |
| Direct Signings | `direct-signings.html` | All logged-in users |

## Deployment (All Free Tier)

### Backend → Render.com
1. Push `backend/` to a GitHub repo
2. Go to https://render.com → New Web Service
3. Connect your repo, set root directory to `backend`
4. Build command: `npm install`
5. Start command: `npm start`
6. Add environment variables from `.env.example`
7. Set `CLIENT_ORIGIN` to your Netlify URL (e.g. `https://psl-auction.netlify.app`)

### Frontend → Netlify
1. Push `frontend/` to a GitHub repo (or same repo, different folder)
2. Go to https://netlify.com → New site from Git
3. Set publish directory to `frontend`
4. No build command needed (static files)
5. **Before deploying:** Update `API_URL` in `frontend/js/config.js` to your Render backend URL

### Database → MongoDB Atlas
1. Already set up in Quick Start step 1
2. Whitelist `0.0.0.0/0` for Render access
3. Use the connection string in Render environment variables

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend:** Node.js, Express.js
- **Real-time:** Socket.IO (WebSockets)
- **Database:** MongoDB (Mongoose ODM)
- **Auth:** JWT (JSON Web Tokens)
- **Design:** Dark glassmorphism, responsive, Orbitron + Inter fonts

## Customization

### Retentions & Direct Signings
Edit the data arrays in:
- `frontend/js/retentions.js` → `RETENTIONS` array
- `frontend/js/direct-signings.js` → `DIRECT_SIGNINGS` array

### Excluded Players (from auction pool)
Edit `EXCLUDED_NAMES` in `backend/src/scripts/seedPlayersFromPcb.js`, then re-run `npm run seed:players`.

### Team Purse
Default is PKR 50.50 crore per team. Change in `backend/src/scripts/seedTeams.js`.

### USD to PKR Rate
Set `USD_TO_PKR` in `.env` (default: 280).
