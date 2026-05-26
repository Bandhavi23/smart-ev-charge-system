const socketUtil = require("./socket");

/**
 * simulated Notification Service
 * Handles sending email, SMS, and real-time in-app alerts.
 */

exports.sendNotification = ({ type, userId, bookingId, message, data = {} }) => {
  console.log(`\n============== [NOTIFICATION DISPATCHED] ==============`);
  console.log(`TYPE: ${type.toUpperCase()}`);
  console.log(`USER ID: ${userId}`);
  console.log(`BOOKING ID: ${bookingId}`);
  console.log(`MESSAGE: ${message}`);
  if (Object.keys(data).length > 0) {
    console.log(`METADATA:`, JSON.stringify(data, null, 2));
  }
  console.log(`=======================================================\n`);

  try {
    // Broadcast real-time in-app notification via socket
    const io = socketUtil.getIO();
    io.emit("inAppNotification", {
      userId,
      bookingId,
      type,
      message,
      timestamp: new Date(),
      data
    });
  } catch (error) {
    console.warn("Socket.io not fully initialized yet; notification logged to console only.");
  }
};
