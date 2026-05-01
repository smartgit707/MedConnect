# Full-Stack Healthcare Appointment Scheduling Web App

This is the repository for the Healthcare Appointment Scheduling application, built with the MERN stack (MongoDB, Express.js, React + Vite, Node.js).

## Project Structure

- `/frontend` - React application built with Vite, Tailwind CSS, Framer Motion, and Chart.js.
- `/backend` - Node.js and Express.js RESTful API connected to MongoDB using Mongoose.

## Installation & Setup

### Prerequisites
- Node.js (v18+ recommended)
- MongoDB (running locally or a MongoDB Atlas URI)

### Environment Variable Setup
1. Navigate to the backend directory and copy the example env file:
   ```bash
   cd backend
   cp .env.example .env
   ```
2. Open `.env` and ensure `MONGO_URI` is set to your active MongoDB instance and `JWT_SECRET` is defined.

3. Navigate to the frontend directory and create a `.env` file:
   ```bash
   cd ../frontend
   echo "VITE_API_URL=http://localhost:5000/api" > .env
   ```

### 1. Install Dependencies
You need to install dependencies for both the frontend and backend.

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd frontend
npm install
```

### 2. Populate Database (Seed)
To populate the database with sample students, doctors, appointments, and reward logs, run the seed script from the backend directory:

```bash
cd backend
node seed.js
```

**Default Credentials:**
The seed script populates 3 student accounts:
- **Emails:** `alice@student.edu`, `bob@student.edu`, `charlie@student.edu`
- **Password:** `password123`

To access the Admin Panel, you can register a new account on the UI and select the "Administrator" role.

### 3. Run the Application
Start both the frontend and backend development servers.

**Run Backend:**
```bash
cd backend
npm run dev
```
*(Server runs on `http://localhost:5000`)*

**Run Frontend:**
```bash
cd frontend
npm run dev
```
*(React app runs on `http://localhost:5173`)*

## Tech Stack Highlights
- **Frontend**: React (Vite), Tailwind CSS (Glassmorphism), Framer Motion (Page Transitions, Micro-interactions), Chart.js (Analytics Dashboard), React Router v6.
- **Backend**: Node.js, Express.js, Custom No-Show Risk Engine.
- **Database**: MongoDB with Mongoose.
