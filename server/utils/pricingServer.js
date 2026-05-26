/**
 * Dynamic Pricing Service
 * Calculates EV charging price based on station base rates, charger type, peak hours, and system load.
 */

const BATTERY_CAPACITY_KWH = 60;

exports.calculatePrice = (station, chargerType, currentBattery, targetBattery, isEmergency) => {
  const currentHour = new Date().getHours();
  
  // 1. Base rate per kWh
  const baseRate = station.chargerRates[chargerType] || 15.00;
  const energyKwh = BATTERY_CAPACITY_KWH * ((targetBattery - currentBattery) / 100);
  let finalPrice = energyKwh * baseRate;

  // 2. Peak Hours Modifier
  // Peak hours: 12 PM - 2 PM (12 to 14) and 6 PM - 9 PM (18 to 21)
  const isPeakHour = (currentHour >= 12 && currentHour < 14) || (currentHour >= 18 && currentHour < 21);
  if (isPeakHour) {
    finalPrice *= 1.3; // 30% peak surcharge
  }

  // 3. Station Occupancy Modifier (Congestion pricing)
  const occupancyRate = station.occupiedSlots / station.chargers;
  if (occupancyRate >= 0.8) {
    finalPrice *= 1.25; // 25% congestion charge if station is 80%+ full
  } else if (occupancyRate >= 0.5) {
    finalPrice *= 1.1;  // 10% premium for 50%+ occupancy
  }

  // 4. Emergency Surcharge
  // Priority scheduling fee for skipping the queue
  if (isEmergency) {
    finalPrice += 300.00; // Flat ₹300.00 Priority Surcharge
  }

  // Return formatted to 2 decimal places
  return parseFloat(finalPrice.toFixed(2));
};
