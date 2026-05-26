import React, { useState, useEffect } from "react";
import axios from "axios";

const API_URL = "http://localhost:5000/api/bookings";

export default function ChargingSession({ user, activeBooking, onSessionUpdate }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tickingStates, setTickingStates] = useState({}); // { bookingId: { timeLeft, batteryLevel } }
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrBooking, setQrBooking] = useState(null);

  const fetchBookings = async () => {
    try {
      const res = await axios.get(`${API_URL}?userId=${user.id || ""}`, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setBookings(res.data);
    } catch (err) {
      setError("Failed to fetch charging sessions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
    
    // Periodically sync booking records
    const interval = setInterval(fetchBookings, 10000);
    return () => clearInterval(interval);
  }, [user, activeBooking]);

  const handleCheckIn = async (bookingId) => {
    try {
      const res = await axios.put(`${API_URL}/${bookingId}/check-in`, {}, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      fetchBookings();
      if (onSessionUpdate) onSessionUpdate();
    } catch (err) {
      alert(err.response?.data?.message || "Check-in failed");
    }
  };

  const handleCancel = async (bookingId) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;
    
    try {
      await axios.put(`${API_URL}/${bookingId}/cancel`, {}, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      fetchBookings();
      if (onSessionUpdate) onSessionUpdate();
    } catch (err) {
      alert(err.response?.data?.message || "Cancellation failed");
    }
  };

  // Request browser notification permission on mount
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  // Real-time ticking effect for active charging slots
  useEffect(() => {
    const activeCharging = bookings.filter(b => b.status === "charging");
    if (activeCharging.length === 0) return;

    const timer = setInterval(() => {
      setTickingStates((prev) => {
        const next = { ...prev };
        
        activeCharging.forEach((b) => {
          const end = new Date(b.endTime).getTime();
          const start = new Date(b.startTime).getTime();
          const now = Date.now();
          const totalDuration = end - start;
          const elapsed = now - start;

          let timeLeftSec = Math.max(0, Math.round((end - now) / 1000));
          
          // Calculate dynamic battery progression percentage
          let currentPct = b.batteryLevel;
          if (totalDuration > 0 && elapsed > 0) {
            const fraction = Math.min(1, elapsed / totalDuration);
            currentPct = Math.round(b.batteryLevel + fraction * (b.requiredBattery - b.batteryLevel));
          }

          // Fire browser notification when countdown just hits 0
          const wasPositive = prev[b._id]?.timeLeft > 0;
          if (wasPositive && timeLeftSec === 0) {
            if ("Notification" in window && Notification.permission === "granted") {
              new Notification("⚡ EV Charging Complete!", {
                body: `Your vehicle at ${b.stationId?.name || "EV Station"} is fully charged to ${b.requiredBattery}%. Please collect your vehicle.`,
                icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⚡</text></svg>"
              });
            }
          }

          next[b._id] = {
            timeLeft: timeLeftSec,
            batteryLevel: currentPct
          };
        });

        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [bookings]);

  return (
    <div className="glass-card" style={{ height: "100%" }}>
      <h3>🔋 Your Charging Sessions</h3>
      <p style={{ fontSize: "0.85rem", color: "hsl(var(--text-muted))", marginBottom: "1.5rem" }}>
        Monitor progress, trigger check-ins, or manage active charging schedules.
      </p>

      {loading ? (
        <div style={{ textAlign: "center", padding: "2rem", color: "hsl(var(--text-muted))" }}>
          Retrieving reservation history...
        </div>
      ) : error ? (
        <div style={{ color: "hsl(var(--danger))", textAlign: "center", padding: "1rem" }}>
          {error}
        </div>
      ) : bookings.length === 0 ? (
        <div style={{ textAlign: "center", padding: "3rem", color: "hsl(var(--text-muted))", border: "1px dashed rgba(255,255,255,0.05)", borderRadius: "var(--radius-md)" }}>
          🚗 No reservations logged yet. Select a station to schedule a charging slot!
        </div>
      ) : (
        <div className="list-container" style={{ overflowY: "auto", maxH: "550px" }}>
          {bookings.map((booking) => {
            const isCharging = booking.status === "charging";
            const isPending = booking.status === "pending";
            const isCompleted = booking.status === "completed";
            const isCancelled = booking.status === "cancelled";

            const ticking = tickingStates[booking._id] || {
              timeLeft: booking.chargingTime * 60,
              batteryLevel: booking.batteryLevel
            };

            const minutesLeft = Math.floor(ticking.timeLeft / 60);
            const secondsLeft = ticking.timeLeft % 60;

            // Progress bar width percentage
            const progress = isCompleted 
              ? 100 
              : isCancelled 
                ? 0 
                : isPending 
                  ? 0 
                  : Math.min(100, Math.max(0, Math.round(((ticking.batteryLevel - booking.batteryLevel) / (booking.requiredBattery - booking.batteryLevel)) * 100)));

            return (
              <div
                key={booking._id}
                className="glass-card"
                style={{
                  padding: "1.25rem",
                  background: isCharging ? "rgba(34, 197, 94, 0.03)" : "rgba(255,255,255,0.01)",
                  border: isCharging ? "1px solid rgba(34, 197, 94, 0.2)" : "1px solid rgba(255,255,255,0.05)"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.75rem" }}>
                  <div>
                    <h4 style={{ fontSize: "1rem" }}>
                      ⚡ {booking.stationId?.name || "EV Charging Station"}
                    </h4>
                    <span style={{ fontSize: "0.75rem", color: "hsl(var(--text-muted))" }}>
                      Slot #{booking.slotNumber} • {booking.chargerType.toUpperCase()} charger
                    </span>
                  </div>

                  <span
                    style={{
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      textTransform: "uppercase",
                      padding: "0.25rem 0.6rem",
                      borderRadius: "50px",
                      backgroundColor: isCharging
                        ? "hsl(var(--secondary-glow))"
                        : isPending
                          ? "hsl(var(--warning-glow))"
                          : isCompleted
                            ? "rgba(255,255,255,0.04)"
                            : "rgba(255,255,255,0.02)",
                      color: isCharging
                        ? "hsl(var(--secondary))"
                        : isPending
                          ? "hsl(var(--warning))"
                          : isCompleted
                            ? "#10B981"
                            : "hsl(var(--text-muted))"
                    }}
                  >
                    {booking.status}
                  </span>
                </div>

                {/* Progress Indicators */}
                {!isCancelled && (
                  <div style={{ marginBottom: "1rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem", marginBottom: "0.35rem" }}>
                      <span>Battery Charge</span>
                      <span>
                        <strong style={{ color: "hsl(var(--primary))" }}>{isPending ? booking.batteryLevel : ticking.batteryLevel}%</strong>
                        {" → "}
                        <strong style={{ color: "hsl(var(--secondary))" }}>{booking.requiredBattery}%</strong>
                      </span>
                    </div>

                    <div style={{ height: "6px", width: "100%", backgroundColor: "rgba(255,255,255,0.05)", borderRadius: "10px", overflow: "hidden" }}>
                      <div
                        style={{
                          height: "100%",
                          width: `${isCompleted ? 100 : progress}%`,
                          background: `linear-gradient(90deg, hsl(var(--primary)), ${isCharging ? 'hsl(var(--secondary))' : 'hsl(var(--primary))'})`,
                          borderRadius: "10px",
                          transition: "width 1s linear"
                        }}
                        className={isCharging ? "charging-pulse" : ""}
                      />
                    </div>
                  </div>
                )}

                {/* Detailed Metadata / Timing details */}
                <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: "0.5rem", fontSize: "0.8rem", color: "hsl(var(--text-muted))", marginBottom: "1rem" }}>
                  <div>
                    📅 Reservation: <strong>{new Date(booking.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(booking.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</strong>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    Cost: <strong style={{ color: "#fff" }}>₹{booking.price.toFixed(2)}</strong>
                  </div>
                </div>

                {/* Real-time Ticking Timer Panel */}
                {isCharging && ticking.timeLeft > 0 && (
                  <div className="charging-pulse" style={{
                    backgroundColor: "rgba(34, 197, 94, 0.05)",
                    border: "1px dashed hsl(var(--secondary) / 0.3)",
                    padding: "0.75rem",
                    borderRadius: "var(--radius-sm)",
                    textAlign: "center",
                    marginBottom: "1rem",
                    fontWeight: 700,
                    fontSize: "1rem",
                    color: "hsl(var(--secondary))"
                  }}>
                    ⏱️ Remaining: {minutesLeft}m {secondsLeft}s
                  </div>
                )}

                {/* Actions */}
                <div style={{ display: "flex", gap: "0.75rem" }}>
                  {isPending && (
                    <>
                      <button
                        onClick={() => handleCheckIn(booking._id)}
                        className="btn btn-success"
                        style={{ flex: 1, padding: "0.45rem 0.5rem", fontSize: "0.8rem", whiteSpace: "nowrap" }}
                      >
                        🚗 Check-In
                      </button>
                      <button
                        onClick={() => {
                          setQrBooking(booking);
                          setShowQRModal(true);
                        }}
                        className="btn btn-primary"
                        style={{ flex: 1, padding: "0.45rem 0.5rem", fontSize: "0.8rem", whiteSpace: "nowrap", border: "1px solid hsl(var(--primary) / 0.4)" }}
                      >
                        🎫 Show QR
                      </button>
                    </>
                  )}

                  {(isPending || isCharging) && (
                    <button
                      onClick={() => handleCancel(booking._id)}
                      className="btn btn-danger"
                      style={{ flex: isPending ? "0.4" : "1", padding: "0.45rem 1rem", fontSize: "0.85rem" }}
                    >
                      Cancel Reservation
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* QR Code Ticket Modal */}
      {showQRModal && qrBooking && (
        <div className="modal-backdrop" style={{
          position: "fixed",
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: "rgba(0, 0, 0, 0.8)",
          backdropFilter: "blur(8px)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 1000
        }}>
          <div className="glass-card" style={{
            maxWidth: "380px",
            width: "90%",
            padding: "2rem",
            textAlign: "center",
            border: "1px solid hsl(var(--primary) / 0.3)",
            boxShadow: "0 0 30px hsl(var(--primary) / 0.15)"
          }}>
            <h3 style={{ marginBottom: "0.5rem", color: "#fff", fontSize: "1.4rem" }}>🎟️ Fast Check-In QR Ticket</h3>
            <p style={{ fontSize: "0.8rem", color: "hsl(var(--text-muted))", marginBottom: "1.25rem" }}>
              Show this QR Code to the Station Master upon arrival to instantly verify your slot and start charging.
            </p>
            
            <div style={{
              backgroundColor: "#fff",
              padding: "0.75rem",
              borderRadius: "12px",
              display: "inline-block",
              boxShadow: "0 8px 16px rgba(0,0,0,0.3)",
              marginBottom: "1.25rem"
            }}>
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${qrBooking._id}`} 
                alt="Booking Check-In QR Code"
                style={{ display: "block", width: "160px", height: "160px" }}
              />
            </div>
            
            <div style={{
              backgroundColor: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.05)",
              borderRadius: "var(--radius-sm)",
              padding: "0.75rem",
              marginBottom: "1.25rem",
              fontSize: "0.85rem",
              textAlign: "left"
            }}>
              <div style={{ marginBottom: "0.25rem" }}>🏢 Station: <strong>{qrBooking.stationId?.name}</strong></div>
              <div style={{ marginBottom: "0.25rem" }}>⚡ Assigned Slot: <strong style={{ color: "hsl(var(--secondary))" }}>Slot #{qrBooking.slotNumber}</strong></div>
              <div>🔋 Target Charge: <strong>{qrBooking.requiredBattery}%</strong></div>
              <div style={{ fontSize: "0.7rem", color: "hsl(var(--text-muted))", marginTop: "0.5rem", fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis" }}>
                ID: {qrBooking._id}
              </div>
            </div>
            
            <button 
              className="btn btn-primary" 
              style={{ width: "100%" }}
              onClick={() => {
                setShowQRModal(false);
                setQrBooking(null);
              }}
            >
              Close Ticket
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
