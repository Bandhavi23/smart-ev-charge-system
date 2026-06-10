import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";
import LoginRegister from "./components/LoginRegister";
import StationFinder from "./components/StationFinder";
import BookingForm from "./components/BookingForm";
import ChargingSession from "./components/ChargingSession";
import AdminPanel from "./components/AdminPanel";
import StationMasterPanel from "./components/StationMasterPanel";
import "./App.css";

export default function App() {
  const [user, setUser] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [selectedStation, setSelectedStation] = useState(null);
  const [activeTab, setActiveTab] = useState("dashboard"); // dashboard, sessions, admin
  const [activeBooking, setActiveBooking] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [socket, setSocket] = useState(null);

  // Load user data and location from localStorage on init
  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    const savedLocation = localStorage.getItem("userLocation");

    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    if (savedLocation) {
      setUserLocation(JSON.parse(savedLocation));
    }
  }, []);

  // Initialize Socket.io client connection once logged in
  useEffect(() => {
    if (!user) return;

    const newSocket = io("http://localhost:5000");
    setSocket(newSocket);

    // Listen for real-time notifications (including emergency queue preemption alert notifications)
    newSocket.on("inAppNotification", (notification) => {
      // If notification is meant for this logged-in user, show it!
      if (notification.userId === user.id || user.role === "admin" || !notification.userId) {
        addNotification(notification);
      }
    });

    // Listen for slot updates (causes a refresh of station lists or active bookings)
    newSocket.on("slotUpdated", (data) => {
      console.log("Slot layout update received:", data);
      // Trigger local triggers to cause state syncs if needed
      setSelectedStation((prev) => {
        if (prev && prev._id === data.stationId) {
          // Simply force a small trigger/re-select or let StationFinder handle it automatically
          return { ...prev };
        }
        return prev;
      });
    });

    return () => newSocket.close();
  }, [user]);

  const addNotification = (notif) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newNotif = { ...notif, id };
    
    setNotifications((prev) => [newNotif, ...prev]);

    // Automatically dismiss after 6 seconds
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    }, 6000);
  };

  const handleAuthSuccess = (userData) => {
    setUser(userData);
    const savedLocation = localStorage.getItem("userLocation");
    if (savedLocation) {
      setUserLocation(JSON.parse(savedLocation));
    }
    
    // Route to correct default dashboard based on role
    if (userData.role === "station_master") {
      setActiveTab("station");
    } else if (userData.role === "admin") {
      setActiveTab("admin");
    } else {
      setActiveTab("dashboard");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    setUser(null);
    setSelectedStation(null);
    setActiveBooking(null);
    setActiveTab("dashboard");
    if (socket) {
      socket.close();
    }
  };

  if (!user) {
    return (
      <div className="app-container">
        <header className="navbar">
          <div className="brand">
            <span className="brand-logo">⚡</span>
            <span>EVCharge System</span>
          </div>
        </header>
        <main className="main-content">
          <LoginRegister onAuthSuccess={handleAuthSuccess} />
        </main>
      </div>
    );
  }

  const getBackgroundImage = () => {
    if (activeTab === "admin") return "url('/admin_bg.png')";
    return "url('/user_bg.png')";
  };

  return (
    <div className="app-container" style={{ 
      backgroundImage: getBackgroundImage(),
      backgroundSize: "cover",
      backgroundPosition: "center",
      backgroundAttachment: "fixed"
    }}>
      {/* Premium Navbar */}
      <header className="navbar">
        <div className="brand" style={{ cursor: "pointer" }} onClick={() => setActiveTab("dashboard")}>
          <span className="brand-logo">⚡</span>
          <span>EVCharge</span>
        </div>

        <nav className="nav-links">
          {user.role !== "station_master" && user.role !== "admin" && (
            <>
              <button
                onClick={() => setActiveTab("dashboard")}
                className={`nav-btn ${activeTab === "dashboard" ? "active" : ""}`}
              >
                🧭 Station Finder
              </button>
              <button
                onClick={() => setActiveTab("sessions")}
                className={`nav-btn ${activeTab === "sessions" ? "active" : ""}`}
              >
                🔋 Sessions History
              </button>
            </>
          )}

          {user.role === "admin" && (
            <button
              onClick={() => setActiveTab("admin")}
              className={`nav-btn ${activeTab === "admin" ? "active" : ""}`}
              style={{ borderColor: "hsl(var(--warning) / 0.3)", color: activeTab === "admin" ? "hsl(var(--warning))" : "" }}
            >
              📊 Admin Intelligence
            </button>
          )}

          {user.role === "station_master" && (
            <button
              onClick={() => setActiveTab("station")}
              className={`nav-btn ${activeTab === "station" ? "active" : ""}`}
              style={{ borderColor: "hsl(var(--primary) / 0.3)", color: activeTab === "station" ? "hsl(var(--primary))" : "" }}
            >
              📷 Station Dashboard
            </button>
          )}

          <div className="user-badge">
            <span className="badge-dot"></span>
            <span>{user.email}</span>
          </div>
          <button onClick={handleLogout} className="nav-btn" style={{ marginLeft: "0.5rem" }}>
            🚪 Logout
          </button>
        </nav>
      </header>

      {/* Main Content Router */}
      <main className="main-content">
        {activeTab === "dashboard" && (
          <div>
            <h2 style={{ marginBottom: "0.25rem", fontSize: "1.75rem" }}>🧭 Charging Hub Operations</h2>
            <p style={{ color: "hsl(var(--text-muted))", fontSize: "0.95rem", marginBottom: "1.5rem" }}>
              Secure real-time slot bookings and get predictive battery calculators instantly.
            </p>

            <div className="dashboard-grid">
              <div>
                <StationFinder
                  userLocation={userLocation}
                  selectedStationId={selectedStation?._id}
                  onSelectStation={(station) => setSelectedStation(station)}
                />
              </div>
              <div>
                <BookingForm
                  selectedStation={selectedStation}
                  user={user}
                  onBookingSuccess={(booking) => {
                    setActiveBooking(booking);
                    setActiveTab("sessions"); // Take user to history tab to watch progress
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === "sessions" && (
          <div style={{ maxWidth: "800px", margin: "0 auto" }}>
            <ChargingSession
              user={user}
              activeBooking={activeBooking}
              onSessionUpdate={() => setActiveBooking(null)}
            />
          </div>
        )}

        {activeTab === "admin" && user.role === "admin" && (
          <div>
            <h2 style={{ marginBottom: "0.25rem", fontSize: "1.75rem" }}>📊 Admin Operations Dashboard</h2>
            <p style={{ color: "hsl(var(--text-muted))", fontSize: "0.95rem", marginBottom: "1.5rem" }}>
              Real-time monitoring of slot aggregations, revenues, and station loads.
            </p>
            <AdminPanel user={user} />
          </div>
        )}

        {activeTab === "station" && user.role === "station_master" && (
          <div>
            <h2 style={{ marginBottom: "0.25rem", fontSize: "1.75rem" }}>🏢 Station Operations</h2>
            <p style={{ color: "hsl(var(--text-muted))", fontSize: "0.95rem", marginBottom: "1.5rem" }}>
              Manage inbound EV traffic and coordinate QR check-ins for your specific location.
            </p>
            <StationMasterPanel user={user} />
          </div>
        )}
      </main>

      {/* Floating Notifications Feed Toasts */}
      <div className="notification-feed">
        {notifications.map((n) => (
          <div key={n.id} className={`notification-toast ${n.type === "alert" ? "alert" : n.type === "confirmation" ? "confirmation" : ""}`}>
            <div>
              <strong style={{ display: "block", textTransform: "uppercase", fontSize: "0.75rem", marginBottom: "0.25rem", color: n.type === "alert" ? "hsl(var(--danger))" : "hsl(var(--primary))" }}>
                {n.type === "alert" ? "⚠️ Alert Update" : "🔔 Notification Alert"}
              </strong>
              {n.message}
            </div>
            <button
              onClick={() => setNotifications((prev) => prev.filter((item) => item.id !== n.id))}
              style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", fontSize: "1.1rem", fontWeight: 700 }}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
