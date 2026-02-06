# Smart Money Manager Backend

## Tech Stack
- Node.js
- Express.js
- MongoDB Atlas (Mongoose)

## Setup
1. Install dependencies:
   - `npm install`
2. Copy env file:
   - `cp .env.example .env`
3. Update `.env` with your MongoDB Atlas connection string.

## Run Commands
- `npm run dev` (development)
- `npm start` (production)

## Environment Variables
- `PORT` - Server port
- `MONGODB_URI` - MongoDB Atlas connection string
- `NODE_ENV` - Environment mode
- `JWT_SECRET` - JWT signing secret
- `JWT_EXPIRES_IN` - Token expiry (e.g. `7d`)

## Notes
- Health check: `GET /api/health`
- Auth routes: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
