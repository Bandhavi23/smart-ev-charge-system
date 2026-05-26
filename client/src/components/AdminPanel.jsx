import React, { useState, useEffect } from "react";
import axios from "axios";

const ANALYTICS_URL = "http://localhost:5000/api/bookings/analytics";
const BOOKINGS_URL = "http://localhost:5000/api/bookings";

export default function AdminPanel({ user }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingBookings, setPendingBookings] = useState([]);
  const [scanResult, setScanResult] = useState(null); // { slotNumber, stationName, booking }
  const [scanning, setScanning] = useState(null); // bookingId being scanned
  const [manualId, setManualId] = useState("");

  const fetchAnalytics = async () => {
    try {
      const res = await axios.get(ANALYTICS_URL, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setData(res.data);
    } catch (err) {
      setError("Failed to fetch admin metrics.");
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingBookings = async () => {
    try {
      const res = await axios.get(BOOKINGS_URL, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setPendingBookings(res.data.filter(b => b.status === "pending"));
    } catch (err) {
      console.error("Failed to fetch pending bookings", err);
    }
  };

  const handleQRScan = async (bookingId) => {
    setScanning(bookingId);
    setScanResult(null);
    try {
      const res = await axios.put(`${BOOKINGS_URL}/${bookingId}/qr-scan`, {}, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setScanResult(res.data);
      fetchPendingBookings();
      fetchAnalytics();
    } catch (err) {
      alert(err.response?.data?.error || "QR scan failed.");
    } finally {
      setScanning(null);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    fetchPendingBookings();
    const interval = setInterval(() => {
      fetchAnalytics();
      fetchPendingBookings();
    }, 15000);
    return () => clearInterval(interval);
  }, [user]);

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "4rem", color: "hsl(var(--text-muted))" }}>
        Generating admin intelligence insights...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="glass-card" style={{ padding: "2rem", textAlign: "center", color: "hsl(var(--danger))" }}>
        ⚠️ {error || "Analytical data could not be computed."}
      </div>
    );
  }

  const { metrics, recentBookings } = data;
  const { totalBookings, totalRevenue, peakHours = [], stationStats = [] } = metrics;

  // Determine Peak Hour text
  const topHour = peakHours.length > 0 ? peakHours[0]._id : "N/A";
  const formattedPeakHour = topHour !== "N/A" 
    ? `${topHour}:00 - ${(topHour + 1) % 24}:00` 
    : "No data";

  // Prep Peak Hours Chart (SVG scale parameters)
  const maxHourCount = peakHours.length > 0 ? Math.max(...peakHours.map(h => h.count)) : 1;
  const hoursMap = Array.from({ length: 24 }, (_, i) => {
    const found = peakHours.find(h => h._id === i);
    return { hour: i, count: found ? found.count : 0 };
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
      
      {/* KPI Stats Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.5rem" }}>
        <div className="glass-card" style={{ borderLeft: "4px solid hsl(var(--primary))" }}>
          <span style={{ fontSize: "0.8rem", color: "hsl(var(--text-muted))", textTransform: "uppercase", fontWeight: 700 }}>Total Reserves</span>
          <h2 style={{ fontSize: "2.25rem", margin: "0.25rem 0", color: "#fff" }}>📈 {totalBookings}</h2>
          <p style={{ fontSize: "0.75rem", color: "hsl(var(--secondary))" }}>Slot bookings tracked</p>
        </div>

        <div className="glass-card" style={{ borderLeft: "4px solid hsl(var(--secondary))" }}>
          <span style={{ fontSize: "0.8rem", color: "hsl(var(--text-muted))", textTransform: "uppercase", fontWeight: 700 }}>Total Revenue</span>
          <h2 style={{ fontSize: "2.25rem", margin: "0.25rem 0", color: "hsl(var(--secondary))" }}>💰 ₹{totalRevenue.toFixed(2)}</h2>
          <p style={{ fontSize: "0.75rem", color: "hsl(var(--text-muted))" }}>Excluding cancellations</p>
        </div>

        <div className="glass-card" style={{ borderLeft: "4px solid hsl(var(--warning))" }}>
          <span style={{ fontSize: "0.8rem", color: "hsl(var(--text-muted))", textTransform: "uppercase", fontWeight: 700 }}>Peak Slot Hour</span>
          <h2 style={{ fontSize: "1.75rem", margin: "0.5rem 0", color: "hsl(var(--warning))" }}>⏰ {formattedPeakHour}</h2>
          <p style={{ fontSize: "0.75rem", color: "hsl(var(--text-muted))" }}>Highest charging volume</p>
        </div>

        <div className="glass-card" style={{ borderLeft: "4px solid #8B5CF6" }}>
          <span style={{ fontSize: "0.8rem", color: "hsl(var(--text-muted))", textTransform: "uppercase", fontWeight: 700 }}>Stations Online</span>
          <h2 style={{ fontSize: "2.25rem", margin: "0.25rem 0", color: "#fff" }}>🏢 {stationStats.length}</h2>
          <p style={{ fontSize: "0.75rem", color: "hsl(var(--primary))" }}>MERN clusters synchronized</p>
        </div>
      </div>

      {/* SVG Charts section */}
      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: "2rem" }}>
        
        {/* Peak Hours SVG Column Chart */}
        <div className="glass-card">
          <h4 style={{ marginBottom: "1.5rem" }}>📈 Demand Over 24 Hours</h4>
          <div style={{ display: "flex", justifyContent: "center" }}>
            <svg viewBox="0 0 500 200" style={{ width: "100%", maxHeight: "250px", overflow: "visible" }}>
              {/* Grid Lines */}
              <line x1="20" y1="20" x2="480" y2="20" stroke="rgba(255,255,255,0.03)" />
              <line x1="20" y1="70" x2="480" y2="70" stroke="rgba(255,255,255,0.03)" />
              <line x1="20" y1="120" x2="480" y2="120" stroke="rgba(255,255,255,0.03)" />
              <line x1="20" y1="170" x2="480" y2="170" stroke="rgba(255,255,255,0.1)" />

              {hoursMap.map((h, i) => {
                const barWidth = 14;
                const barGap = 5;
                const x = 25 + i * (barWidth + barGap);
                // Calculate height proportionally to max demand
                const barHeight = maxHourCount > 0 ? (h.count / maxHourCount) * 140 : 0;
                const y = 170 - barHeight;

                return (
                  <g key={h.hour}>
                    {/* Pulsing Gradient for Bars */}
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      rx="3"
                      fill={h.count > 0 ? "url(#cyan-gradient)" : "rgba(255,255,255,0.03)"}
                      style={{ transition: "all 0.5s ease" }}
                    />
                    
                    {/* Hover tooltip hint */}
                    {h.count > 0 && (
                      <text x={x + 7} y={y - 5} fill="hsl(var(--primary))" fontSize="8" textAnchor="middle" fontWeight="bold">
                        {h.count}
                      </text>
                    )}

                    {/* X-Axis labels (every 4 hours) */}
                    {h.hour % 4 === 0 && (
                      <text x={x + 7} y="185" fill="hsl(var(--text-muted))" fontSize="8" textAnchor="middle">
                        {h.hour}h
                      </text>
                    )}
                  </g>
                );
              })}

              <defs>
                <linearGradient id="cyan-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary))" />
                  <stop offset="100%" stopColor="hsl(var(--primary) / 0.2)" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>

        {/* Station Performance CSS Bar Chart */}
        <div className="glass-card">
          <h4 style={{ marginBottom: "1.5rem" }}>🏢 Charging Station Performance</h4>
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {stationStats.map((station) => {
              const maxRevenue = Math.max(...stationStats.map(s => s.revenue), 1);
              const revenuePct = (station.revenue / maxRevenue) * 100;
              return (
                <div key={station._id}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: "0.35rem" }}>
                    <strong>{station.name}</strong>
                    <span style={{ color: "hsl(var(--secondary))", fontWeight: 700 }}>₹{station.revenue.toFixed(2)}</span>
                  </div>
                  <div style={{ height: "10px", width: "100%", backgroundColor: "rgba(255,255,255,0.03)", borderRadius: "50px", overflow: "hidden", marginBottom: "0.25rem" }}>
                    <div
                      style={{
                        height: "100%",
                        width: `${revenuePct}%`,
                        background: "linear-gradient(90deg, #8B5CF6, hsl(var(--primary)))",
                        borderRadius: "50px"
                      }}
                    />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", color: "hsl(var(--text-muted))" }}>
                    <span>⚡ {station.bookingsCount} bookings filled</span>
                    <span>🔋 {station.chargers} slot units</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Transaction Log Table */}
      <div className="glass-card">
        <h4 style={{ marginBottom: "1rem" }}>📋 Real-Time Reservation Log</h4>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem", textAlign: "left" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid rgba(255,255,255,0.05)", color: "hsl(var(--text-muted))" }}>
                <th style={{ padding: "0.75rem" }}>User</th>
                <th style={{ padding: "0.75rem" }}>Station</th>
                <th style={{ padding: "0.75rem" }}>Slot #</th>
                <th style={{ padding: "0.75rem" }}>Charger Type</th>
                <th style={{ padding: "0.75rem" }}>Duration</th>
                <th style={{ padding: "0.75rem" }}>Cost</th>
                <th style={{ padding: "0.75rem" }}>Priority</th>
                <th style={{ padding: "0.75rem" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.map((b) => (
                <tr key={b._id} style={{ borderBottom: "1px solid rgba(255,255,255,0.02)", color: b.isEmergency ? "hsl(var(--danger))" : "inherit" }}>
                  <td style={{ padding: "0.75rem", fontWeight: 500 }}>{b.userId?.name || b.userId?.email || "Unknown User"}</td>
                  <td style={{ padding: "0.75rem" }}>{b.stationId?.name || "EV Hub"}</td>
                  <td style={{ padding: "0.75rem", fontWeight: 700 }}>Slot {b.slotNumber}</td>
                  <td style={{ padding: "0.75rem", textTransform: "capitalize" }}>{b.chargerType}</td>
                  <td style={{ padding: "0.75rem" }}>⏱️ {b.chargingTime} mins</td>
                  <td style={{ padding: "0.75rem", fontWeight: 700, color: "hsl(var(--secondary))" }}>₹{b.price.toFixed(2)}</td>
                  <td style={{ padding: "0.75rem" }}>
                    {b.isEmergency ? (
                      <span style={{ fontSize: "0.75rem", backgroundColor: "hsl(var(--danger-glow))", color: "hsl(var(--danger))", padding: "0.2rem 0.5rem", borderRadius: "4px", fontWeight: "bold" }}>
                        ⚠️ EMERGENCY
                      </span>
                    ) : (
                      <span style={{ fontSize: "0.75rem", color: "hsl(var(--text-muted))" }}>Normal</span>
                    )}
                  </td>
                  <td style={{ padding: "0.75rem" }}>
                    <span style={{
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      padding: "0.2rem 0.5rem",
                      borderRadius: "50px",
                      backgroundColor: b.status === "charging" 
                        ? "hsl(var(--secondary-glow))" 
                        : b.status === "pending"
                          ? "hsl(var(--warning-glow))"
                          : "rgba(255,255,255,0.03)",
                      color: b.status === "charging" 
                        ? "hsl(var(--secondary))" 
                        : b.status === "pending"
                          ? "hsl(var(--warning))"
                          : "hsl(var(--text-muted))"
                    }}>
                      {b.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Station Master QR Scanner Section */}
      <div className="glass-card" style={{ borderLeft: "4px solid hsl(var(--primary))" }}>
        <h4 style={{ marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span style={{ fontSize: "1.4rem" }}>📷</span> Station Master QR Scanner
        </h4>
        <p style={{ fontSize: "0.8rem", color: "hsl(var(--text-muted))", marginBottom: "1.5rem" }}>
          Scan arriving vehicles' QR tickets to instantly verify their booking and dispatch them to the correct charging slot.
        </p>

        {/* Manual ID Input */}
        <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.5rem" }}>
          <input
            type="text"
            className="input-field"
            placeholder="Paste Booking ID from QR scan..."
            value={manualId}
            onChange={(e) => setManualId(e.target.value)}
            style={{ flex: 1, fontFamily: "monospace", fontSize: "0.85rem" }}
          />
          <button
            className="btn btn-primary"
            style={{ whiteSpace: "nowrap" }}
            disabled={!manualId.trim()}
            onClick={() => { handleQRScan(manualId.trim()); setManualId(""); }}
          >
            📷 Scan QR
          </button>
        </div>

        {/* Pending arrivals list */}
        <h5 style={{ marginBottom: "0.75rem", color: "hsl(var(--text-muted))", textTransform: "uppercase", fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.05em" }}>
          🚗 Vehicles Awaiting Check-In ({pendingBookings.length})
        </h5>

        {pendingBookings.length === 0 ? (
          <div style={{ textAlign: "center", padding: "1.5rem", color: "hsl(var(--text-muted))", border: "1px dashed rgba(255,255,255,0.05)", borderRadius: "var(--radius-sm)" }}>
            No vehicles pending arrival at this time.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {pendingBookings.map((b) => (
              <div key={b._id} style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                backgroundColor: "rgba(255,255,255,0.02)",
                border: "1px solid rgba(255,255,255,0.05)",
                borderRadius: "var(--radius-sm)",
                padding: "0.75rem 1rem"
              }}>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: "0.2rem" }}>
                    {b.userId?.name || b.userId?.email || "Vehicle"}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "hsl(var(--text-muted))" }}>
                    {b.stationId?.name} · Slot #{b.slotNumber} · {b.chargerType.toUpperCase()}
                  </div>
                </div>
                <button
                  className="btn btn-success"
                  style={{ padding: "0.35rem 0.85rem", fontSize: "0.8rem", whiteSpace: "nowrap" }}
                  disabled={scanning === b._id}
                  onClick={() => handleQRScan(b._id)}
                >
                  {scanning === b._id ? "Scanning..." : "📷 Simulate Scan"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* QR Scan Success Modal */}
      {scanResult && (
        <div style={{
          position: "fixed",
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: "rgba(0,0,0,0.8)",
          backdropFilter: "blur(8px)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 1000
        }}>
          <div className="glass-card" style={{
            maxWidth: "420px",
            width: "90%",
            padding: "2.5rem",
            textAlign: "center",
            border: "2px solid hsl(var(--secondary) / 0.4)",
            boxShadow: "0 0 40px hsl(var(--secondary) / 0.2)"
          }}>
            <div style={{ fontSize: "4rem", marginBottom: "1rem" }}>✅</div>
            <h2 style={{ marginBottom: "0.5rem", color: "hsl(var(--secondary))", fontSize: "1.6rem" }}>QR Verified!</h2>
            <p style={{ color: "hsl(var(--text-muted))", marginBottom: "1.5rem", fontSize: "0.9rem" }}>
              Vehicle successfully checked in at <strong style={{ color: "#fff" }}>{scanResult.stationName}</strong>
            </p>
            <div style={{
              background: "linear-gradient(135deg, hsl(var(--primary) / 0.15), hsl(var(--secondary) / 0.15))",
              border: "1px solid hsl(var(--secondary) / 0.3)",
              borderRadius: "var(--radius-md)",
              padding: "1.5rem",
              marginBottom: "1.5rem"
            }}>
              <div style={{ fontSize: "0.8rem", color: "hsl(var(--text-muted))", textTransform: "uppercase", fontWeight: 700, marginBottom: "0.5rem" }}>Direct Vehicle To</div>
              <div style={{ fontSize: "3.5rem", fontWeight: 900, color: "hsl(var(--secondary))", lineHeight: 1 }}>Slot #{scanResult.slotNumber}</div>
              <div style={{ fontSize: "0.85rem", color: "hsl(var(--text-muted))", marginTop: "0.5rem" }}>Charging will begin automatically</div>
            </div>
            <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => setScanResult(null)}>
              ✓ Done — Next Vehicle
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
