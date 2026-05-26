import React, { useState, useEffect } from "react";
import axios from "axios";

const CREATE_BOOKING_URL = "http://localhost:5000/api/bookings/create";

export default function BookingForm({ selectedStation, user, onBookingSuccess }) {
  const [vehicleType, setVehicleType] = useState("Tesla Model Y");
  const [currentBattery, setCurrentBattery] = useState(20);
  const [targetBattery, setTargetBattery] = useState(80);
  const [chargerType, setChargerType] = useState("fast");
  const [isEmergency, setIsEmergency] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Predictions - Mirrored from backend for real-time responsiveness
  const [predictedTime, setPredictedTime] = useState(0);
  const [predictedPrice, setPredictedPrice] = useState(0);

  const calculatePreviews = () => {
    if (!selectedStation) return;

    // 1. Calculate Time (batteryCalculator.js logic)
    const BATTERY_CAPACITY_KWH = 60;
    const chargerSpeeds = { slow: 7, fast: 22, superfast: 50 };
    
    let timeMinutes = 0;
    if (currentBattery < targetBattery) {
      const percentageToCharge = targetBattery - currentBattery;
      const energyNeededKwh = BATTERY_CAPACITY_KWH * (percentageToCharge / 100);
      const chargerSpeedKw = chargerSpeeds[chargerType] || 22;
      
      let timeHours = energyNeededKwh / chargerSpeedKw;
      if (targetBattery > 80) {
        timeHours *= 1.25; // Charging curve overhead
      }
      timeMinutes = Math.round(timeHours * 60);
      if (timeMinutes === 0) timeMinutes = 5;
    }
    setPredictedTime(timeMinutes);

    // 2. Calculate Price (pricingServer.js logic)
    const baseRate = selectedStation.chargerRates[chargerType] || 0.25;
    const energyKwh = BATTERY_CAPACITY_KWH * ((targetBattery - currentBattery) / 100);
    let finalPrice = energyKwh * baseRate;

    // Peak hours modifier (+30% surcharge between 12-2 PM & 6-9 PM)
    const currentHour = new Date().getHours();
    const isPeakHour = (currentHour >= 12 && currentHour < 14) || (currentHour >= 18 && currentHour < 21);
    if (isPeakHour) {
      finalPrice *= 1.3;
    }

    // Congestion pricing (+25% for 80% full, +10% for 50% full)
    const occupancyRate = selectedStation.occupiedSlots / selectedStation.chargers;
    if (occupancyRate >= 0.8) {
      finalPrice *= 1.25;
    } else if (occupancyRate >= 0.5) {
      finalPrice *= 1.1;
    }

    // Emergency surcharge
    if (isEmergency) {
      finalPrice += 300.00;
    }

    setPredictedPrice(parseFloat(finalPrice.toFixed(2)));
  };

  useEffect(() => {
    calculatePreviews();
  }, [currentBattery, targetBattery, chargerType, isEmergency, selectedStation]);

  // Adjust target slider boundary
  const handleCurrentBatteryChange = (val) => {
    const numVal = parseInt(val);
    setCurrentBattery(numVal);
    if (numVal >= targetBattery) {
      setTargetBattery(Math.min(100, numVal + 10));
    }
  };

  const handleBook = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setLoading(true);

    try {
      const res = await axios.post(
        CREATE_BOOKING_URL,
        {
          userId: user.id || "64722c83ff9d8924b80b2a75", // Use active user id
          stationId: selectedStation._id,
          batteryLevel: currentBattery,
          requiredBattery: targetBattery,
          chargerType,
          isEmergency
        },
        {
          headers: {
            Authorization: `Bearer ${user.token}`
          }
        }
      );

      setSuccessMsg(res.data.message);
      
      // Let the success display brief feedback, then bubble up
      setTimeout(() => {
        onBookingSuccess(res.data.booking);
      }, 1500);

    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || "Slot booking failed.");
    } finally {
      setLoading(false);
    }
  };

  if (!selectedStation) {
    return (
      <div className="glass-card" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "350px", color: "hsl(var(--text-muted))" }}>
        <p style={{ textAlign: "center" }}>👈 Please select a charging station from the finder on the left to initialize booking details.</p>
      </div>
    );
  }

  const currentHour = new Date().getHours();
  const isPeakHour = (currentHour >= 12 && currentHour < 14) || (currentHour >= 18 && currentHour < 21);

  return (
    <div className="glass-card">
      <h3 style={{ marginBottom: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span>⚡ Reserve Charging Slot</span>
        <span style={{ fontSize: "0.85rem", color: "hsl(var(--primary))", border: "1px solid hsl(var(--primary) / 0.3)", padding: "0.25rem 0.5rem", borderRadius: "4px" }}>
          {selectedStation.name}
        </span>
      </h3>

      {error && (
        <div style={{ backgroundColor: "rgba(239, 68, 68, 0.1)", border: "1px solid hsl(var(--danger) / 0.3)", color: "hsl(var(--danger))", padding: "0.75rem", borderRadius: "var(--radius-sm)", marginBottom: "1rem", fontSize: "0.9rem" }}>
          {error}
        </div>
      )}

      {successMsg && (
        <div style={{ backgroundColor: "rgba(34, 197, 94, 0.1)", border: "1px solid hsl(var(--secondary) / 0.3)", color: "hsl(var(--secondary))", padding: "0.75rem", borderRadius: "var(--radius-sm)", marginBottom: "1rem", fontSize: "0.9rem" }}>
          🎉 {successMsg}
        </div>
      )}

      <form onSubmit={handleBook}>
        <div className="form-group">
          <label>Select EV Vehicle Model</label>
          <select
            className="input-field"
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value)}
          >
            <option value="Tesla Model Y">Tesla Model Y</option>
            <option value="Nissan Leaf">Nissan Leaf</option>
            <option value="Hyundai Ioniq 5">Hyundai Ioniq 5</option>
            <option value="Chevrolet Bolt EV">Chevrolet Bolt EV</option>
            <option value="Audi e-tron">Audi e-tron</option>
          </select>
        </div>

        {/* Sliders for current and target battery percentage */}
        <div className="form-group" style={{ marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <label>Current Battery charge</label>
            <strong style={{ color: "hsl(var(--primary))" }}>{currentBattery}%</strong>
          </div>
          <input
            type="range"
            min="0"
            max="95"
            step="5"
            value={currentBattery}
            onChange={(e) => handleCurrentBatteryChange(e.target.value)}
            style={{ width: "100%", accentColor: "hsl(var(--primary))", cursor: "pointer" }}
          />
        </div>

        <div className="form-group" style={{ marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <label>Target Battery charge</label>
            <strong style={{ color: "hsl(var(--secondary))" }}>{targetBattery}%</strong>
          </div>
          <input
            type="range"
            min={currentBattery + 5}
            max="100"
            step="5"
            value={targetBattery}
            onChange={(e) => setTargetBattery(parseInt(e.target.value))}
            style={{ width: "100%", accentColor: "hsl(var(--secondary))", cursor: "pointer" }}
          />
        </div>

        {/* Charger preference selection cards */}
        <div className="form-group" style={{ marginBottom: "1.5rem" }}>
          <label>Select Charger Preference</label>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.75rem", marginTop: "0.25rem" }}>
            {["slow", "fast", "superfast"].map((type) => {
              const active = chargerType === type;
              return (
                <div
                  key={type}
                  onClick={() => setChargerType(type)}
                  style={{
                    border: active ? "2px solid hsl(var(--primary))" : "1px solid rgba(255,255,255,0.05)",
                    background: active ? "hsl(var(--primary-glow))" : "rgba(255,255,255,0.02)",
                    borderRadius: "var(--radius-sm)",
                    padding: "0.75rem",
                    textAlign: "center",
                    cursor: "pointer",
                    textTransform: "capitalize",
                    transition: "all 0.2s ease"
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: "0.95rem" }}>{type}</div>
                  <div style={{ fontSize: "0.75rem", color: "hsl(var(--text-muted))" }}>
                    {type === "slow" ? "7 kW" : type === "fast" ? "22 kW" : "50 kW"}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Emergency Queue Override Toggle */}
        <div
          className="glass-card"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "1rem",
            background: isEmergency ? "hsl(var(--danger-glow))" : "rgba(255,255,255,0.02)",
            borderColor: isEmergency ? "hsl(var(--danger) / 0.3)" : "rgba(255,255,255,0.05)",
            marginBottom: "2rem"
          }}
        >
          <div>
            <h4 style={{ color: isEmergency ? "hsl(var(--danger))" : "inherit", fontSize: "0.95rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
              🚨 Emergency Priority Override
            </h4>
            <p style={{ fontSize: "0.75rem", color: "hsl(var(--text-muted))", marginTop: "0.15rem" }}>
              Skipping slot queue starting IMMEDIATELY (cascades shifts onto other bookings).
            </p>
          </div>
          <label className="switch" style={{ position: "relative", display: "inline-block", width: "46px", height: "24px" }}>
            <input
              type="checkbox"
              checked={isEmergency}
              onChange={(e) => setIsEmergency(e.target.checked)}
              style={{ opacity: 0, width: 0, height: 0 }}
            />
            <span
              style={{
                position: "absolute",
                cursor: "pointer",
                top: 0, left: 0, right: 0, bottom: 0,
                backgroundColor: isEmergency ? "hsl(var(--danger))" : "#475569",
                borderRadius: "34px",
                transition: "0.3s"
              }}
            >
              <span
                style={{
                  position: "absolute",
                  content: '""',
                  height: "18px", width: "18px",
                  left: isEmergency ? "24px" : "4px",
                  bottom: "3px",
                  backgroundColor: "white",
                  borderRadius: "50%",
                  transition: "0.3s"
                }}
              />
            </span>
          </label>
        </div>

        {/* Live Estimate Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "2rem" }}>
          <div className="glass-card" style={{ padding: "0.75rem 1rem", textAlign: "center", background: "rgba(255,255,255,0.01)" }}>
            <div style={{ fontSize: "0.75rem", color: "hsl(var(--text-muted))", textTransform: "uppercase", fontWeight: 700 }}>Estim. Duration</div>
            <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "hsl(var(--primary))" }}>⏰ {predictedTime} mins</div>
          </div>
          <div className="glass-card" style={{ padding: "0.75rem 1rem", textAlign: "center", background: "rgba(255,255,255,0.01)" }}>
            <div style={{ fontSize: "0.75rem", color: "hsl(var(--text-muted))", textTransform: "uppercase", fontWeight: 700 }}>Total Final Cost</div>
            <div style={{ fontSize: "1.5rem", fontWeight: 800, color: "hsl(var(--secondary))" }}>💰 ₹{predictedPrice}</div>
          </div>
        </div>

        {/* Peak/Surcharge Disclosures */}
        <div style={{ fontSize: "0.75rem", color: "hsl(var(--text-muted))", display: "flex", flexDirection: "column", gap: "0.25rem", marginBottom: "1.5rem", backgroundColor: "rgba(255,255,255,0.01)", padding: "0.5rem", borderRadius: "4px" }}>
          <div>💡 Current Time: {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({isPeakHour ? <span style={{ color: "hsl(var(--warning))" }}>Peak Hours: +30% Surcharge active</span> : "Non-peak rate active"})</div>
          {isEmergency && <div style={{ color: "hsl(var(--danger))" }}>⚠️ Priority surcharge: +₹300.00 Priority Surcharge active</div>}
          {selectedStation.occupiedSlots / selectedStation.chargers >= 0.5 && <div>⚡ Station Load: High ({Math.round(selectedStation.occupiedSlots / selectedStation.chargers * 100)}% Occupancy surcharge active)</div>}
        </div>

        <button type="submit" className="btn btn-primary" style={{ width: "100%" }} disabled={loading}>
          {loading ? "Allocating Slot..." : "Confirm Slot Booking"}
        </button>
      </form>
    </div>
  );
}
