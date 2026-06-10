import React, { useState, useEffect } from "react";
import axios from "axios";

const ANALYTICS_URL = "http://localhost:5000/api/bookings/analytics";
const BOOKINGS_URL = "http://localhost:5000/api/bookings";
const STATIONS_URL = "http://localhost:5000/api/stations";

export default function AdminPanel({ user }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Station Management State
  const [stations, setStations] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newStation, setNewStation] = useState({ name: "", lat: "", lng: "", chargers: 5 });
  const [stationMsg, setStationMsg] = useState("");
  const [deletingId, setDeletingId] = useState(null);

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

  const fetchStations = async () => {
    try {
      const res = await axios.get(STATIONS_URL);
      setStations(res.data);
    } catch (err) {
      console.error("Failed to fetch stations", err);
    }
  };

  const handleAddStation = async (e) => {
    e.preventDefault();
    setStationMsg("");
    try {
      await axios.post(`${STATIONS_URL}/add`, {
        name: newStation.name,
        lat: parseFloat(newStation.lat),
        lng: parseFloat(newStation.lng),
        chargers: parseInt(newStation.chargers)
      });
      setNewStation({ name: "", lat: "", lng: "", chargers: 5 });
      setShowAddForm(false);
      setStationMsg("✅ Station added successfully!");
      fetchStations();
      fetchAnalytics();
    } catch (err) {
      setStationMsg("❌ " + (err.response?.data?.error || "Failed to add station."));
    }
  };

  const handleDeleteStation = async (id, name) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${name}"? This cannot be undone.`)) return;
    setDeletingId(id);
    setStationMsg("");
    try {
      await axios.delete(`${STATIONS_URL}/${id}`);
      setStationMsg(`✅ "${name}" deleted successfully.`);
      fetchStations();
      fetchAnalytics();
    } catch (err) {
      setStationMsg("❌ " + (err.response?.data?.message || "Failed to delete station."));
    } finally {
      setDeletingId(null);
    }
  };

  useEffect(() => {
    fetchAnalytics();
    fetchStations();
    const interval = setInterval(() => {
      fetchAnalytics();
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
                    <span>⚡ {station.bookingsCount} total bookings</span>
                    <span>🔋 {station.chargers} slot units</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.7rem", marginTop: "0.25rem" }}>
                    <span style={{ color: "hsl(var(--warning))" }}>⏱️ {station.pendingRequests || 0} Pending</span>
                    <span style={{ color: "hsl(var(--secondary))" }}>🔄 {station.activeRequests || 0} Charging</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Station Management Section */}
      <div className="glass-card" style={{ borderTop: "4px solid #8B5CF6" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <h4 style={{ margin: 0 }}>🏗️ Station Management</h4>
          <button
            className="btn btn-primary"
            style={{ padding: "0.4rem 1rem", fontSize: "0.85rem" }}
            onClick={() => { setShowAddForm(!showAddForm); setStationMsg(""); }}
          >
            {showAddForm ? "✕ Cancel" : "+ Add Station"}
          </button>
        </div>

        {stationMsg && (
          <div style={{
            padding: "0.75rem 1rem",
            borderRadius: "var(--radius-sm)",
            marginBottom: "1rem",
            fontSize: "0.85rem",
            fontWeight: 600,
            backgroundColor: stationMsg.startsWith("✅") ? "rgba(34, 197, 94, 0.1)" : "rgba(239, 68, 68, 0.1)",
            color: stationMsg.startsWith("✅") ? "hsl(var(--secondary))" : "hsl(var(--danger))",
            border: stationMsg.startsWith("✅") ? "1px solid hsl(var(--secondary) / 0.3)" : "1px solid hsl(var(--danger) / 0.3)"
          }}>
            {stationMsg}
          </div>
        )}

        {showAddForm && (
          <form onSubmit={handleAddStation} style={{
            display: "grid",
            gridTemplateColumns: "1.5fr 0.8fr 0.8fr 0.5fr auto",
            gap: "0.75rem",
            alignItems: "end",
            marginBottom: "1.5rem",
            padding: "1.25rem",
            backgroundColor: "rgba(255,255,255,0.02)",
            border: "1px solid rgba(255,255,255,0.05)",
            borderRadius: "var(--radius-md)"
          }}>
            <div>
              <label style={{ display: "block", fontSize: "0.7rem", color: "hsl(var(--text-muted))", marginBottom: "0.3rem", textTransform: "uppercase", fontWeight: 700 }}>Station Name</label>
              <input className="input-field" placeholder="e.g. Green Valley Hub" required value={newStation.name} onChange={e => setNewStation({...newStation, name: e.target.value})} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.7rem", color: "hsl(var(--text-muted))", marginBottom: "0.3rem", textTransform: "uppercase", fontWeight: 700 }}>Latitude</label>
              <input className="input-field" type="number" step="any" placeholder="17.3850" required value={newStation.lat} onChange={e => setNewStation({...newStation, lat: e.target.value})} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.7rem", color: "hsl(var(--text-muted))", marginBottom: "0.3rem", textTransform: "uppercase", fontWeight: 700 }}>Longitude</label>
              <input className="input-field" type="number" step="any" placeholder="78.4867" required value={newStation.lng} onChange={e => setNewStation({...newStation, lng: e.target.value})} />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.7rem", color: "hsl(var(--text-muted))", marginBottom: "0.3rem", textTransform: "uppercase", fontWeight: 700 }}>Bays</label>
              <input className="input-field" type="number" min="1" max="50" required value={newStation.chargers} onChange={e => setNewStation({...newStation, chargers: e.target.value})} />
            </div>
            <button type="submit" className="btn btn-success" style={{ padding: "0.55rem 1.25rem", whiteSpace: "nowrap" }}>Create</button>
          </form>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          {stations.map(st => (
            <div key={st._id} style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "0.85rem 1rem",
              backgroundColor: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.05)",
              borderRadius: "var(--radius-sm)"
            }}>
              <div>
                <div style={{ fontWeight: 600, marginBottom: "0.15rem" }}>{st.name}</div>
                <div style={{ fontSize: "0.75rem", color: "hsl(var(--text-muted))" }}>
                  📍 {st.location.lat.toFixed(4)}, {st.location.lng.toFixed(4)} · 🔋 {st.chargers} bays
                </div>
              </div>
              <button
                className="btn"
                style={{
                  padding: "0.3rem 0.75rem",
                  fontSize: "0.8rem",
                  backgroundColor: "rgba(239, 68, 68, 0.1)",
                  color: "hsl(var(--danger))",
                  border: "1px solid hsl(var(--danger) / 0.3)",
                  borderRadius: "var(--radius-sm)",
                  cursor: "pointer"
                }}
                disabled={deletingId === st._id}
                onClick={() => handleDeleteStation(st._id, st.name)}
              >
                {deletingId === st._id ? "Deleting..." : "🗑️ Delete"}
              </button>
            </div>
          ))}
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
    </div>
  );
}
