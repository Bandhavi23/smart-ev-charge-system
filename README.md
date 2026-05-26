# ⚡ EVCharge - Smart Electric Vehicle Charging System

EVCharge is a premium, real-time Electric Vehicle Charging Station Management System. It allows users to locate nearby charging stations, dynamically calculate charging time/costs in INR (₹), book charging slots, and receive real-time notifications upon completion. Administrators have access to a Station Master QR check-in system and an advanced analytics dashboard to monitor revenue and usage.

## 🚀 Features

### For Users
* **Geolocation-based Station Finder:** Automatically detects user location (using the browser Geolocation API) and lists nearby charging stations using the Haversine formula for distance calculation.
* **Smart Booking System:** Users input their current and target battery percentages. The system dynamically calculates estimated time and costs (Base Rates + Emergency Fast Charging fees).
* **Real-Time Live Tracking:** View live slot availability. Once checked in, a pulsing progress bar and countdown timer tracks the charging session.
* **Digital QR Ticketing:** Upon booking, a unique QR code is generated for the user to present at the station.
* **Native Browser Notifications:** Users receive a push notification instantly when their vehicle hits the target battery percentage.

### For Administrators (Station Masters)
* **Live Analytics Dashboard:** Visualize total revenue, daily usage volume, and peak charging hours using custom-built SVG charts.
* **Station Master QR Scanner:** A dedicated panel to scan (or simulate scanning) arriving vehicles' QR codes. Automatically verifies the booking and dispatches the vehicle to the correct slot bay, eliminating wait times.

## 🛠️ Technology Stack & Modules

### Frontend (Client)
* **Framework:** React (bootstrapped with Vite) for a lightning-fast Single Page Application (SPA).
* **Styling:** Custom Vanilla CSS utilizing CSS Variables, Glassmorphism techniques, backdrop-filters, and media queries for a responsive, ultra-premium UI.
* **HTTP Client:** `axios` for seamless REST API communication.
* **Real-Time Engine:** `socket.io-client` for listening to live slot availability updates and system alerts.

### Backend (Server)
* **Runtime / Framework:** Node.js with Express.js for scalable RESTful API routing.
* **Database:** MongoDB Cloud (Atlas) coupled with Mongoose ODM for flexible and secure data modeling.
* **Authentication:** JSON Web Tokens (JWT) and `bcryptjs` for secure password hashing and role-based access control (User vs. Admin).
* **Real-Time Engine:** `socket.io` for broadcasting slot updates to all connected clients instantly without page reloads.

## 📂 Project Structure

```text
ev-charging-system/
├── client/                     # React Frontend
│   ├── public/                 # Static assets (AI generated Backgrounds, QR placeholders)
│   ├── src/
│   │   ├── components/         # Reusable React components
│   │   │   ├── AdminPanel.jsx      # Analytics & QR Scanner
│   │   │   ├── BookingForm.jsx     # Battery sliders & dynamic pricing logic
│   │   │   ├── ChargingSession.jsx # Live countdown timers & Notifications
│   │   │   ├── LoginRegister.jsx   # Split-screen Auth with Geolocation
│   │   │   └── StationFinder.jsx   # Proximity-based station listing
│   │   ├── App.jsx             # Main Router & Socket.IO Listener
│   │   ├── App.css             # Component-specific styles
│   │   ├── index.css           # Global variables, Glassmorphism, Animations
│   │   └── main.jsx            # React Entry Point
│   ├── package.json
│   └── vite.config.js
│
├── server/                     # Node.js + Express Backend
│   ├── config/
│   │   └── db.js               # MongoDB Atlas connection setup
│   ├── controllers/            # Business Logic
│   │   ├── authController.js   # JWT generation, User Login/Reg
│   │   ├── bookingController.js# Slot allocation, Pricing, QR Check-in, Analytics
│   │   └── stationController.js# Haversine sorting, Slot status mapping
│   ├── middleware/
│   │   └── authMiddleware.js   # JWT validation interceptor
│   ├── models/                 # Mongoose Schemas
│   │   ├── Booking.js          
│   │   ├── Station.js
│   │   └── User.js
│   ├── routes/                 # Express API Routes
│   │   ├── authRoutes.js
│   │   ├── bookingRoutes.js
│   │   └── stationRoutes.js
│   ├── utils/
│   │   ├── pricingServer.js    # INR calculation engine
│   │   └── seedStations.js     # Database seeder for demo stations
│   ├── server.js               # Express Server & Socket.IO initialization
│   └── package.json
└── README.md
```

## 🔄 Core Workflows

### 1. Authentication & Proximity Workflow
1. User arrives at the app and grants Geolocation access.
2. User authenticates (Login/Register). The server issues a JWT.
3. The frontend passes coordinates to `GET /api/stations`. The server uses Haversine math to sort stations by closest distance and returns live slot counts.

### 2. Booking & Pricing Workflow
1. User selects a station, charger type (Standard/Fast), and required battery percentage.
2. The frontend calculates estimated duration and sends a `POST /api/bookings` request.
3. The backend calculates the final price in INR (applying emergency base fees if applicable) and allocates a specific slot number (e.g., Slot #3).
4. The backend fires a `socket.emit("slotUpdated")` event. All connected clients immediately see that slot marked as "occupied".

### 3. QR Check-In & Charging Workflow
1. User arrives at the station. Admin logs into the system (`admin@ev.com`) and opens the Station Master Scanner.
2. Admin scans the User's Booking ID. The system validates it via `PUT /api/bookings/:id/qr-scan`.
3. The server triggers the charging phase. For demo purposes, **time is scaled (1 real second = 1 charging minute)**.
4. The React frontend ticks down the remaining seconds. When the timer hits zero, the browser native Notification API fires a completion alert to the user.
5. The slot is freed, and a Socket event broadcasts the new availability.

## ⚙️ How to Run Locally

**1. Prerequisites**
* Node.js installed (v16+)
* MongoDB Atlas Cluster URI (or local MongoDB)

**2. Setup Backend**
```bash
cd server
npm install
# Seed the database with default stations and the Admin account
node utils/seedStations.js
# Start the backend server (runs on port 5000)
npm run dev
```

**3. Setup Frontend**
```bash
cd client
npm install
# Start the Vite development server (runs on port 5173)
npm run dev
```

**4. Demo Access**
* **App URL:** `http://localhost:5173`
* **Admin Login:** `admin@ev.com` / `admin123`

---
*Built with ❤️ for the future of Electric Mobility.*
