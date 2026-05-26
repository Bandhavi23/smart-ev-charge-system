/**
 * Battery Calculator Service
 * Calculates EV charging duration based on battery level, target level, and charger specs.
 */

const BATTERY_CAPACITY_KWH = 60; // Average EV battery capacity

const CHARGER_SPEEDS = {
  slow: 7,       // 7 kW
  fast: 22,      // 22 kW
  superfast: 50  // 50 kW
};

/**
 * Calculate charging time in minutes.
 * @param {number} current - Current battery percentage (0-100)
 * @param {number} target - Target battery percentage (0-100)
 * @param {string} chargerType - 'slow', 'fast', 'superfast'
 * @returns {number} Charging duration in minutes
 */
exports.calculateChargingTime = (current, target, chargerType) => {
  if (current >= target) return 0;
  
  const percentageToCharge = target - current;
  const energyNeededKwh = BATTERY_CAPACITY_KWH * (percentageToCharge / 100);
  
  const chargerSpeedKw = CHARGER_SPEEDS[chargerType] || CHARGER_SPEEDS.fast;
  
  // time in hours
  let timeHours = energyNeededKwh / chargerSpeedKw;
  
  // Add charging curve overhead (charging slows down near the end, especially fast/superfast)
  if (target > 80) {
    // scale up time for charging above 80%
    const slowChargeFactor = 1.25;
    timeHours = timeHours * slowChargeFactor;
  }
  
  const timeMinutes = Math.round(timeHours * 60);
  return timeMinutes > 0 ? timeMinutes : 5; // Return at least 5 minutes
};
