const cron = require("node-cron");
const discordService = require("../services/discordService");
const sheetsService = require("../services/sheetsService");

async function getActiveCouncils() {
  try {
    const councils = await sheetsService.getAll("Councils");
    return councils.filter((c) => (c.status || "ACTIVE").toUpperCase() === "ACTIVE");
  } catch (err) {
    console.warn("[DailyReminderJob] Could not fetch councils list:", err.message);
    return [];
  }
}

async function triggerMorningGoalReminder() {
  console.log("[DailyReminderJob] Running 10:05 AM IST morning goal reminder (Mon-Sat)...");
  const activeCouncils = await getActiveCouncils();
  return discordService.notifyDailyGoalReminder(activeCouncils);
}

async function triggerEveningReflectionReminder() {
  console.log("[DailyReminderJob] Running 7:00 PM IST evening reflection reminder (Mon-Sat)...");
  const activeCouncils = await getActiveCouncils();
  return discordService.notifyEveningReflectionReminder(activeCouncils);
}

function initDailyReminderJob() {
  const timezone = process.env.TZ || "Asia/Kolkata";

  // Morning goal sharing prompt: 10:05 AM IST, Monday to Saturday (excluding Sunday = 0)
  cron.schedule("5 10 * * 1-6", triggerMorningGoalReminder, { timezone });

  // Evening reflection prompt: 7:00 PM IST, Monday to Saturday (excluding Sunday = 0)
  cron.schedule("0 19 * * 1-6", triggerEveningReflectionReminder, { timezone });

  console.log(`[Jobs] Daily reminder cron jobs initialized (${timezone}) — 10:05 AM Goals & 7:00 PM Reflections (Mon-Sat, Sunday off)`);
}

module.exports = {
  initDailyReminderJob,
  triggerMorningGoalReminder,
  triggerEveningReflectionReminder,
};
