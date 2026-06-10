# ⚡ EVCharge — Smart Electric Vehicle Charging Station Management System

EVCharge is a **premium, full-stack** Electric Vehicle Charging Station Management platform built with the **MERN stack** (MongoDB, Express, React, Node.js). It supports three distinct user roles — **Users**, **Station Masters**, and a **Super Admin** — each with a dedicated dashboard, real-time analytics, and live slot management powered by Socket.IO.

---

## 🚀 Key Features

### 👤 For Users (Drivers)
- **Geolocation-Based Station Finder** — Automatically detects user location via the browser Geolocation API and ranks nearby stations using the **Haversine formula**.
- **Smart Booking Engine** — Users input current and target battery percentages. The system dynamically calculates estimated charging duration and cost (₹ INR) including emergency fast-charging surcharges.
- **Real-Time Live Tracking** — Once checked in, a pulsing progress bar and countdown timer tracks the charging session in real time.
- **Digital QR Ticketing** — Upon booking, a unique QR code is generated that the user presents at the physical station.
- **Native Browser Notifications** — Push notification fires instantly when the vehicle reaches the target battery percentage.
- **No-Show Auto-Cancellation** — If a user doesn't arrive within a 1-minute grace period after their booked start time, the reservation is automatically cancelled and the slot is freed.

### 🏢 For Station Masters
- **Isolated Station Dashboard** — Station Masters are locked into their own station's view. They cannot see the global map or other stations' data.
- **QR Ticket Check-In Scanner** — A dedicated panel to scan (or simulate scanning) arriving vehicles' QR codes. The system automatically verifies the booking and assigns the correct slot bay.
- **Local Analytics Suite:**
  - 💰 **Local Revenue** — Total revenue generated at their specific station.
  - 🚗 **Total Vehicles** — Lifetime count of vehicles processed.
  - ⚡ **Currently Charging** — Live count of active charging slots.
  - 📈 **24H Local Demand Chart** — SVG bar chart showing peak hours for their station.
  - 📋 **Local Transaction Log** — Last 10 vehicles that visited, with bay allocations and payment details.

### 👑 For Super Admin
- **Cross-Station Analytics Dashboard:**
  - 📈 Total Reserves, 💰 Total Revenue (₹), ⏰ Peak Slot Hour, 🏢 Stations Online.
  - **Station Performance Charts** — Revenue breakdown per station with pending/charging request counts.
  - **24H Demand Over All Stations** — Global peak hours SVG chart.
  - 📋 **Real-Time Reservation Log** — Last 10 bookings across the entire network.
- **🏗️ Station Management (CRUD):**
  - **Add New Stations** — Inline form to create stations with name, GPS coordinates, and number of charging bays. Instantly available in the Station Master registration dropdown.
  - **Delete Stations** — Remove decommissioned stations. Deletion is blocked if active bookings exist (safety guard).

---

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React + Vite | Lightning-fast SPA with hot module replacement |
| **Styling** | Vanilla CSS | Glassmorphism, CSS variables, backdrop-filters, media queries |
| **HTTP Client** | Axios | REST API communication |
| **Real-Time** | Socket.IO (Client) | Live slot updates and system notifications |
| **Backend** | Node.js + Express.js | RESTful API routing and business logic |
| **Database** | MongoDB Atlas + Mongoose | Cloud-hosted NoSQL with ODM schemas |
| **Auth** | JWT + bcryptjs | Stateless token auth with hashed passwords |
| **Real-Time** | Socket.IO (Server) | Broadcasting slot events to all connected clients |

---

## 📂 Project Structure

```
ev-charging-system/
├── client/                          # React Frontend (Vite)
│   ├── public/                      # Static assets (hero banners, backgrounds)
│   ├── src/
│   │   ├── components/
│   │   │   ├── AdminPanel.jsx       # Super Admin: analytics + station CRUD
│   │   │   ├── BookingForm.jsx      # Battery sliders & dynamic pricing calculator
│   │   │   ├── ChargingSession.jsx  # Live countdown timers & browser notifications
│   │   │   ├── LoginRegister.jsx    # Split-screen auth with role selection & geolocation
│   │   │   ├── StationFinder.jsx    # Proximity-based station listing (Haversine)
│   │   │   └── StationMasterPanel.jsx # Station Master: local QR scanner & analytics
│   │   ├── App.jsx                  # Main router, role-based navigation, Socket.IO listener
│   │   ├── App.css                  # Component-specific styles
│   │   ├── index.css                # Global CSS variables, glassmorphism, animations
│   │   └── main.jsx                 # React entry point
│   ├── package.json
│   └── vite.config.js
│
├── server/                          # Node.js + Express Backend
│   ├── config/
│   │   └── db.js                    # MongoDB Atlas connection setup
│   ├── controllers/
│   │   ├── authController.js        # JWT generation, role-based registration & login
│   │   ├── bookingController.js     # Slot allocation, pricing, QR check-in, no-show cancellation, analytics
│   │   └── stationController.js     # Haversine sorting, station CRUD, slot availability
│   ├── middleware/
│   │   └── authMiddleware.js        # JWT validation interceptor
│   ├── models/
│   │   ├── Booking.js               # Booking schema (status, times, price, slot)
│   │   ├── Station.js               # Station schema (location, chargers, rates)
│   │   └── User.js                  # User schema (role: user | station_master | admin)
│   ├── routes/
│   │   ├── authRoutes.js            # POST /register, POST /login
│   │   ├── bookingRoutes.js         # CRUD bookings, QR scan, analytics
│   │   └── stationRoutes.js         # GET, POST, DELETE stations
│   ├── utils/
│   │   ├── batteryCalculator.js     # Charging time estimation engine
│   │   ├── notificationService.js   # In-app + socket notification dispatcher
│   │   ├── pricingServer.js         # INR dynamic pricing engine
│   │   ├── seedStations.js          # Database seeder (demo stations + admin account)
│   │   ├── slotAllocator.js         # Smart slot allocation with emergency preemption
│   │   └── socket.js                # Socket.IO singleton utility
│   ├── server.js                    # Express + Socket.IO initialization
│   └── package.json
├── .gitignore
└── README.md
```

---

## 🔄 System Architecture & Workflows

### Role-Based Access Control

```
┌─────────────────────────────────────────────────────────┐
│                     EVCharge System                      │
├──────────┬──────────────────┬────────────────────────────┤
│   User   │  Station Master  │       Super Admin          │
├──────────┼──────────────────┼────────────────────────────┤
│ Find     │ QR Check-In      │ Global Analytics           │
│ Stations │ Local Analytics   │ Station CRUD (Add/Delete)  │
│ Book     │ Pending Queue     │ Cross-Station Performance  │
│ Slots    │ Local Demand      │ Revenue & Peak Hours       │
│ Track    │ Transaction Log   │ Reservation Log            │
│ Charging │                   │                            │
└──────────┴──────────────────┴────────────────────────────┘
```

### 1. Authentication & Role Assignment
1. User opens the app and grants **Geolocation** access.
2. On the **Register** screen, user selects their role:
   - **User** — Standard EV driver who books charging slots.
   - **Station Master** — Selects a physical station from the dropdown to manage.
3. The server issues a **JWT** token containing `role` and `managedStationId`.
4. The frontend reads the role and conditionally renders the correct dashboard.

### 2. Booking & Dynamic Pricing
1. User selects a station, charger type (Standard/Fast), and required battery percentage.
2. The frontend calculates estimated duration using `batteryCalculator.js`.
3. `POST /api/bookings` triggers `pricingServer.js` to compute the final price in **₹ INR** (with emergency surcharge if applicable).
4. `slotAllocator.js` assigns a specific slot number and time window.
5. A **Socket.IO** `slotUpdated` event broadcasts to all clients instantly.

### 3. No-Show Auto-Cancellation
1. When a booking is created, a server-side timer is scheduled for `startTime + 1 minute`.
2. If the booking status is still `pending` when the timer fires, it is automatically set to `cancelled`.
3. The slot is freed and the user receives a notification.

### 4. QR Check-In & Charging (Station Master)
1. User arrives at the station. The **Station Master** opens the QR Scanner panel.
2. Station Master scans the Booking ID (or pastes it manually).
3. `PUT /api/bookings/:id/qr-scan` validates the booking and starts the charging session.
4. **Demo scaling**: 1 minute of real charging = 1 second of real time.
5. A countdown runs on the frontend. When it hits zero, a **browser push notification** fires.
6. The slot is automatically freed and a Socket event broadcasts the new availability.

### 5. Station Management (Super Admin)
1. Admin clicks **"+ Add Station"** → fills in name, GPS coordinates, and bay count → clicks **Create**.
2. The new station immediately appears in:
   - The **Station Finder** map for users.
   - The **Registration dropdown** for new Station Masters.
   - The **Admin Analytics** performance charts.
3. Admin clicks **"🗑️ Delete"** on a station → confirmation dialog appears → station is removed (blocked if active bookings exist).

---

## ⚙️ How to Run Locally

### Prerequisites
- **Node.js** v16+ installed
- **MongoDB Atlas** cluster URI (or local MongoDB instance)

### 1. Clone the Repository
```bash
git clone https://github.com/Bandhavi23/smart-ev-charge-system.git
cd smart-ev-charge-system
```

### 2. Setup Backend
```bash
cd server
npm install

# Seed the database with default stations and the Admin account
node utils/seedStations.js

# Start the backend server (runs on port 5000)
npm run dev
```

### 3. Setup Frontend
```bash
cd client
npm install

# Start the Vite development server (runs on port 5173)
npm run dev
```

### 4. Open the App
Navigate to **`http://localhost:5173`** in your browser.

---

## 🔑 Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| **Super Admin** | `admin@ev.com` | `admin123` |
| **User** | Register a new account with role "User" | — |
| **Station Master** | Register a new account with role "Station Master" and select a station | — |

---

## 📸 Workflow Summary

| Step | Action | Result |
|------|--------|--------|
| 1 | User registers & allows geolocation | Account created, location saved |
| 2 | User finds nearby station | Stations sorted by distance (Haversine) |
| 3 | User books a slot | QR code generated, slot reserved, price calculated |
| 4 | User arrives at station | Station Master scans QR → charging begins |
| 5 | Charging completes | Browser notification fired, slot freed |
| 6 | User doesn't show up | Auto-cancelled after 1 min grace period |
| 7 | Admin adds station | Instantly visible to users and station masters |
| 8 | Admin deletes station | Removed if no active bookings |

---

## 🧪 API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register (user/station_master/admin) |
| POST | `/api/auth/login` | Login and receive JWT |

### Stations
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/stations` | List all stations |
| GET | `/api/stations/nearby?lat=&lng=` | Get stations sorted by distance |
| POST | `/api/stations/add` | Add a new station (Admin) |
| DELETE | `/api/stations/:id` | Delete a station (Admin) |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bookings?stationId=&userId=` | Get bookings (filterable) |
| POST | `/api/bookings` | Create a booking |
| PUT | `/api/bookings/:id/checkin` | User check-in |
| PUT | `/api/bookings/:id/qr-scan` | Station Master QR check-in |
| PUT | `/api/bookings/:id/cancel` | Cancel a booking |
| GET | `/api/bookings/analytics?stationId=` | Analytics (global or per-station) |

---

*Built with ❤️ for the future of Electric Mobility.*
