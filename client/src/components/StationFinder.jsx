import React, { useState, useEffect } from "react";
import axios from "axios";

const API_URL = "http://localhost:5000/api/stations/nearby";

export default function StationFinder({ userLocation, onSelectStation, selectedStationId }) {
  const [stations, setStations] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStations = async () => {
    try {
      const { lat, lng } = userLocation || { lat: 17.3850, lng: 78.4867 };
      const res = await axios.get(`${API_URL}?lat=${lat}&lng=${lng}`);
      setStations(res.data);
    } catch (err) {
      setError("Failed to fetch charging stations.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStations();
    
    // Refresh station list periodically
    const interval = setInterval(fetchStations, 10000);
    return () => clearInterval(interval);
  }, [userLocation]);

  const filteredStations = stations.filter((station) =>
    station.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="glass-card" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <h3>📍 Nearby Charging Hubs</h3>
        <button onClick={fetchStations} className="nav-btn" style={{ fontSize: "0.8rem", padding: "0.25rem 0.5rem" }}>
          🔄 Refresh
        </button>
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        <input
          type="text"
          className="input-field"
          placeholder="🔍 Search stations by name..."
          style={{ width: "100%" }}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "2rem", color: "hsl(var(--text-muted))" }}>
          Loading nearest charging stations...
        </div>
      ) : error ? (
        <div style={{ color: "hsl(var(--danger))", textAlign: "center", padding: "1rem" }}>
          {error}
        </div>
      ) : filteredStations.length === 0 ? (
        <div style={{ textAlign: "center", padding: "2rem", color: "hsl(var(--text-muted))" }}>
          No charging stations found.
        </div>
      ) : (
        <div className="list-container" style={{ overflowY: "auto", flex: 1, maxHeight: "500px" }}>
          {filteredStations.map((station) => {
            const isSelected = selectedStationId === station._id;
            return (
              <div
                key={station._id}
                onClick={() => onSelectStation(station)}
                className={`glass-card ${station.availableSlots === 0 ? "danger-border" : ""}`}
                style={{
                  cursor: "pointer",
                  padding: "1.25rem",
                  background: isSelected ? "rgba(0, 242, 254, 0.08)" : "rgba(255, 255, 255, 0.02)",
                  borderColor: isSelected ? "hsl(var(--primary))" : "rgba(255, 255, 255, 0.05)",
                  transition: "all 0.2s ease"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.5rem" }}>
                  <h4 style={{ fontSize: "1.1rem" }}>{station.name}</h4>
                  <span
                    style={{
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      backgroundColor: "rgba(255, 255, 255, 0.05)",
                      padding: "0.25rem 0.5rem",
                      borderRadius: "4px",
                      color: "hsl(var(--primary))"
                    }}
                  >
                    🚗 {station.distance} km away
                  </span>
                </div>

                <div style={{ display: "flex", gap: "1rem", alignItems: "center", marginBottom: "0.75rem" }}>
                  {station.availableSlots > 0 ? (
                    <span style={{
                      fontSize: "0.85rem",
                      color: "hsl(var(--secondary))",
                      backgroundColor: "hsl(var(--secondary-glow))",
                      padding: "0.2rem 0.6rem",
                      borderRadius: "50px",
                      fontWeight: 600,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem"
                    }}>
                      <span className="badge-dot" style={{ backgroundColor: "hsl(var(--secondary))", boxShadow: "0 0 6px hsl(var(--secondary))" }}></span>
                      {station.availableSlots} / {station.chargers} Slots Free
                    </span>
                  ) : (
                    <span style={{
                      fontSize: "0.85rem",
                      color: "hsl(var(--danger))",
                      backgroundColor: "hsl(var(--danger-glow))",
                      padding: "0.2rem 0.6rem",
                      borderRadius: "50px",
                      fontWeight: 600,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.35rem"
                    }}>
                      <span className="badge-dot" style={{ backgroundColor: "hsl(var(--danger))", boxShadow: "0 0 6px hsl(var(--danger))" }}></span>
                      Station Occupied (Queue Full)
                    </span>
                  )}
                </div>

                {/* Rates */}
                <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid rgba(255, 255, 255, 0.05)", paddingTop: "0.75rem", fontSize: "0.8rem", color: "hsl(var(--text-muted))" }}>
                  <div>⚡ Slow: <strong style={{ color: "#fff" }}>₹{station.chargerRates.slow.toFixed(2)}/kWh</strong></div>
                  <div>🚀 Fast: <strong style={{ color: "#fff" }}>₹{station.chargerRates.fast.toFixed(2)}/kWh</strong></div>
                  <div>🔥 Super: <strong style={{ color: "#fff" }}>₹{station.chargerRates.superfast.toFixed(2)}/kWh</strong></div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
