import React, { useState } from "react";
import axios from "axios";

const API_URL = "http://localhost:5000/api/auth";

export default function LoginRegister({ onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [role, setRole] = useState("user");
  const [stations, setStations] = useState([]);
  const [managedStationId, setManagedStationId] = useState("");
  const [locationStatus, setLocationStatus] = useState("idle"); // idle, requesting, success, denied
  const [coordinates, setCoordinates] = useState(null);

  // Fetch stations for the dropdown when registering
  React.useEffect(() => {
    if (!isLogin) {
      axios.get("http://localhost:5000/api/stations").then(res => setStations(res.data)).catch(err => console.error(err));
    }
  }, [isLogin]);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      setLocationStatus("denied");
      return;
    }

    setLocationStatus("requesting");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        setCoordinates(coords);
        localStorage.setItem("userLocation", JSON.stringify(coords));
        setLocationStatus("success");
      },
      (err) => {
        console.warn("Location permission denied. Using default location (Hyderabad center).");
        const defaultCoords = { lat: 17.3850, lng: 78.4867 };
        setCoordinates(defaultCoords);
        localStorage.setItem("userLocation", JSON.stringify(defaultCoords));
        setLocationStatus("success"); // Proceed with fallback location
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    if (locationStatus !== "success") {
      setError("Please allow location access to discover nearby EV stations.");
      setLoading(false);
      return;
    }

    try {
      if (isLogin) {
        // LOGIN
        const res = await axios.post(`${API_URL}/login`, { email, password });
        const { token, role: dbRole, managedStationId: dbStationId } = res.data;
        
        // Check for admin override or use dbRole
        let userRole = dbRole || "user";
        if (email.includes("admin")) {
          userRole = "admin";
        }

        const userData = {
          email,
          role: userRole,
          managedStationId: dbStationId,
          token
        };

        localStorage.setItem("user", JSON.stringify(userData));
        onAuthSuccess(userData);
      } else {
        // REGISTER
        const res = await axios.post(`${API_URL}/register`, { 
          name, 
          email, 
          password,
          role,
          managedStationId: role === "station_master" ? managedStationId : null
        });
        // Clear form fields and switch to login view
        setName("");
        setPassword("");
        setRole("user");
        setManagedStationId("");
        setIsLogin(true);
        setSuccess("✅ Account created successfully! Please log in with your credentials.");
      }
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || "Authentication failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', minHeight: 'calc(100vh - 80px)', backgroundColor: 'hsl(var(--background))' }}>
      {/* Left side: Premium Hero Banner */}
      <div style={{
        flex: 1,
        backgroundImage: "url('/ev_hero_banner.png')",
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        position: 'relative',
        display: 'block'
      }} className="hero-banner-desktop">
        <div style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'linear-gradient(to right, rgba(10,10,12,0.2) 0%, rgba(10,10,12,0.8) 100%)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          padding: '4rem'
        }}>
          <h1 style={{ fontSize: '3.5rem', color: '#fff', marginBottom: '1rem', lineHeight: 1.1, textShadow: '0 4px 20px rgba(0,0,0,0.5)' }}>
            Power Your Journey,<br/> <span style={{ color: 'hsl(var(--primary))' }}>Intelligently.</span>
          </h1>
          <p style={{ fontSize: '1.2rem', color: 'hsl(var(--text-muted))', maxWidth: '500px', textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}>
            Join the premium network of EV drivers. Fast, reliable charging infrastructure with smart slot booking and real-time station analytics.
          </p>
        </div>
      </div>

      {/* Right side: Auth Form */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem' }}>
        <div className="glass-card" style={{ maxWidth: "450px", width: "100%", padding: "2.5rem", border: "1px solid rgba(255,255,255,0.05)", boxShadow: "0 20px 40px rgba(0,0,0,0.4)" }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
            <div style={{ fontSize: '3rem' }}>⚡</div>
          </div>
          <h2 style={{ textAlign: "center", marginBottom: "0.5rem", fontSize: "2rem", fontWeight: 700 }}>
            {isLogin ? "Welcome Back" : "Join EVCharge"}
          </h2>
          <p style={{ textAlign: "center", color: "hsl(var(--text-muted))", marginBottom: "2rem", fontSize: "0.95rem" }}>
            {isLogin ? "Manage and allocate your EV slots seamlessly" : "Register to discover charging stations around you"}
          </p>

          {success && (
            <div style={{
              backgroundColor: "rgba(34, 197, 94, 0.1)",
              border: "1px solid hsl(var(--secondary) / 0.4)",
              color: "hsl(var(--secondary))",
              padding: "0.75rem 1rem",
              borderRadius: "var(--radius-sm)",
              fontSize: "0.9rem",
              marginBottom: "1.5rem",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              fontWeight: 600
            }}>
              {success}
            </div>
          )}

          {error && (
            <div style={{
              backgroundColor: "rgba(239, 68, 68, 0.1)",
              border: "1px solid hsl(var(--danger) / 0.3)",
              color: "hsl(var(--danger))",
              padding: "0.75rem 1rem",
              borderRadius: "var(--radius-sm)",
              fontSize: "0.9rem",
              marginBottom: "1.5rem",
              display: "flex",
              alignItems: "center",
              gap: "0.5rem"
            }}>
              <span>⚠️</span> {error}
            </div>
          )}

          <div style={{ marginBottom: "1.5rem", padding: "1rem", backgroundColor: "rgba(255,255,255,0.02)", borderRadius: "var(--radius-md)", border: "1px solid rgba(255,255,255,0.05)" }}>
            <label style={{ display: "block", fontSize: "0.75rem", fontWeight: 700, color: "hsl(var(--text-muted))", textTransform: "uppercase", marginBottom: "0.75rem", letterSpacing: "0.05em" }}>
              Location Verification
            </label>
            {locationStatus !== "success" ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={requestLocation}
                disabled={locationStatus === "requesting"}
                style={{ width: "100%", gap: "0.5rem", padding: "0.6rem" }}
              >
                📍 {locationStatus === "requesting" ? "Detecting location..." : "Allow Geolocation Access"}
              </button>
            ) : (
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                color: "hsl(var(--secondary))",
                backgroundColor: "rgba(34, 197, 94, 0.1)",
                padding: "0.75rem",
                borderRadius: "var(--radius-sm)",
                border: "1px solid hsl(var(--secondary) / 0.3)",
                fontSize: "0.85rem",
                fontWeight: 500
              }}>
                <span className="badge-dot"></span>
                Location Secured
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            {!isLogin && (
              <>
                <div className="form-group">
                  <label>Full Name</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Enter your name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                
                <div className="form-group">
                  <label>Account Role</label>
                  <select 
                    className="input-field" 
                    value={role} 
                    onChange={(e) => setRole(e.target.value)}
                  >
                    <option value="user">User</option>
                    <option value="station_master">Station Master</option>
                  </select>
                </div>

                {role === "station_master" && (
                  <div className="form-group">
                    <label>Assign Station</label>
                    <select 
                      className="input-field" 
                      value={managedStationId} 
                      onChange={(e) => setManagedStationId(e.target.value)}
                      required={role === "station_master"}
                    >
                      <option value="">-- Select Station --</option>
                      {stations.map(st => (
                        <option key={st._id} value={st._id}>{st.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </>
            )}

            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                className="input-field"
                placeholder="name@domain.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: "2rem" }}>
              <label>Secure Password</label>
              <input
                type="password"
                className="input-field"
                placeholder="••••••••"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: "100%", padding: "0.8rem", fontSize: "1rem" }} disabled={loading}>
              {loading ? "Authenticating..." : isLogin ? "Authenticate Account" : "Register New Account"}
            </button>
          </form>

          <div style={{ textAlign: "center", marginTop: "1.5rem" }}>
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError("");
                setSuccess("");
              }}
              style={{
                background: "none",
                border: "none",
                color: "hsl(var(--primary))",
                cursor: "pointer",
                fontSize: "0.9rem",
                fontWeight: 600,
                textDecoration: "underline",
                textUnderlineOffset: "4px"
              }}
            >
              {isLogin ? "New to EVCharge? Create an account" : "Have an account? Log in instead"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
