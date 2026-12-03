const { channels } = require("../config/discord");
const sheetsService = require("./sheetsService");
const { generateId } = require("../utils/generateId");

const SCRUM_LEADER_USER_ID = process.env.DISCORD_SCRUM_LEADER_ID || "995577635721719868";
const SCRUM_LEADER_MENTION = `<@${SCRUM_LEADER_USER_ID}>`;

async function sendWebhook(webhookUrl, payload, maxRetries = 2) {
  if (!webhookUrl) {
    return { success: false, reason: "No webhook URL configured (skipped in dev mode)" };
  }

  let attempt = 0;
  while (attempt <= maxRetries) {
    try {
      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        return { success: true };
      }

      // Handle Discord rate limit (429)
      if (response.status === 429) {
        const rateLimitData = await response.json().catch(() => ({}));
        const retryAfter = (rateLimitData.retry_after || 1) * 1000;
        await new Promise((resolve) => setTimeout(resolve, retryAfter));
      } else {
        const errText = await response.text().catch(() => "");
        console.warn(`[Discord Webhook] Attempt ${attempt + 1} failed: ${response.status} ${errText}`);
      }
    } catch (error) {
      console.warn(`[Discord Webhook] Network error on attempt ${attempt + 1}: ${error.message}`);
    }
    attempt++;
    if (attempt <= maxRetries) {
      await new Promise((resolve) => setTimeout(resolve, 1000 * Math.pow(2, attempt)));
    }
  }

  return { success: false, reason: "Max retries exceeded" };
}

class DiscordService {
  async logNotification(eventType, recipientChannel, message, status, retryCount = 0) {
    const record = {
      notificationId: generateId("notif"),
      eventType,
      recipientChannel,
      message: typeof message === "string" ? message : JSON.stringify(message),
      status,
      retryCount,
      createdAt: new Date().toISOString(),
      sentAt: status === "Sent" ? new Date().toISOString() : "",
    };
    await sheetsService.insert("Notifications", record);
    return record;
  }

  // Event 1: New Daily Goal Created -> #council-goals
  async notifyGoalCreated(goal, user, council) {
    const channel = channels.goals;
    const coordinatorName = goal.assignedToName || user?.name || "Council Coordinator";
    const councilName = council?.councilName || "Council";
    const goalDate = goal.goalDate || new Date().toISOString().split("T")[0];

    const fields = [
      { name: "🏛️ Council", value: councilName, inline: true },
      { name: "👤 Coordinator", value: coordinatorName, inline: true },
      { name: "🔥 Priority", value: goal.priority || "MEDIUM", inline: true },
      { name: "📅 Date", value: goalDate, inline: true },
    ];

    if (goal.expectedOutcome) {
      fields.push({ name: "🎯 Target Outcome", value: goal.expectedOutcome.slice(0, 1024), inline: false });
    }

    const embed = {
      title: `🎯 [DAILY GOAL] ${councilName}`,
      description: `**${goal.title}**\n${goal.description || "No description provided."}`,
      color: 0x22c55e, // Emerald Green
      fields,
      footer: { text: "CouncilTrack AI • Daily Morning Goal" },
      timestamp: new Date().toISOString(),
    };

    const res = await sendWebhook(channel.url, {
      username: "CouncilTrack AI",
      content: `${SCRUM_LEADER_MENTION} 🎯 **New Daily Goal Set** by **${councilName}**!`,
      allowed_mentions: { users: [SCRUM_LEADER_USER_ID] },
      embeds: [embed],
    });

    await this.logNotification("daily_goal_created", channel.name, `[DAILY] ${goal.title} (${coordinatorName})`, res.success ? "Sent" : "Pending");
    return res;
  }

  // Event 1B: New Weekly Goal Established -> #council-goals
  async notifyWeeklyGoalCreated(weeklyGoal, council, user) {
    const channel = channels.goals;
    const councilName = council?.councilName || "Council";
    const weekPeriod = `${weeklyGoal.weekStart} to ${weeklyGoal.weekEnd}`;

    const fields = [
      { name: "🏛️ Council", value: councilName, inline: true },
      { name: "👤 Set By", value: user?.name || "Council Coordinators", inline: true },
      { name: "🗓️ Week Period", value: weekPeriod, inline: true },
      { name: "⚡ Status", value: weeklyGoal.status || "ACTIVE", inline: true },
    ];

    const embed = {
      title: `📅 [WEEKLY GOAL] ${councilName}`,
      description: `**Weekly Focus:** ${weeklyGoal.title}\n\n**Action Plan:**\n${weeklyGoal.description || "No plan description provided."}`,
      color: 0x8b5cf6, // Purple
      fields,
      footer: { text: "CouncilTrack AI • Weekly Strategic Planning (Once a Week)" },
      timestamp: new Date().toISOString(),
    };

    const res = await sendWebhook(channel.url, {
      username: "CouncilTrack AI",
      content: `${SCRUM_LEADER_MENTION} 📅 **New Weekly Goal Set** by **${councilName}**!`,
      allowed_mentions: { users: [SCRUM_LEADER_USER_ID] },
      embeds: [embed],
    });

    await this.logNotification("weekly_goal_created", channel.name, `[WEEKLY] ${weeklyGoal.title}`, res.success ? "Sent" : "Pending");
    return res;
  }

  // Event 2: Goal Completed -> #goal-completions
  async notifyGoalCompleted(goal, user, council) {
    const channel = channels.completions;
    const isDaily = goal.goalType === "daily" || Boolean(goal.goalDate);
    const completedCouncilName = council?.councilName || "General Council";
    const embed = {
      title: `🎉 ${isDaily ? "[Daily Goal]" : "[Weekly Goal]"} Completed!`,
      description: `**${goal.title}** has been marked as 100% completed.`,
      color: 0x3b82f6, // Blue
      fields: [
        { name: "Council", value: completedCouncilName, inline: true },
        { name: "Completed By", value: goal.assignedToName || user?.name || "Council Member", inline: true },
        { name: "Goal Type", value: isDaily ? "Daily Morning Goal" : "Weekly Goal", inline: true },
      ],
      footer: { text: "CouncilTrack AI • Automated Notification" },
      timestamp: new Date().toISOString(),
    };

    const res = await sendWebhook(channel.url, {
      username: "CouncilTrack AI",
      content: `${SCRUM_LEADER_MENTION} 🎉 **Goal Completed** by **${completedCouncilName}**!`,
      allowed_mentions: { users: [SCRUM_LEADER_USER_ID] },
      embeds: [embed],
    });

    await this.logNotification("goal_completed", channel.name, goal.title, res.success ? "Sent" : "Pending");
    return res;
  }

  // Event 3: Weekly Reflection Approved Summary -> #weekly-reflections
  async notifyWeeklyReflectionSummary(summaryText, councilName) {
    const channel = channels.reflections;
    const embed = {
      title: `📋 Weekly Council Progress Summary`,
      description: summaryText,
      color: 0xa855f7, // Purple
      fields: [
        { name: "Council", value: councilName, inline: true },
        { name: "Reporting Week", value: new Date().toISOString().slice(0, 10), inline: true },
      ],
      footer: { text: "CouncilTrack AI • Public Reflection Summary" },
      timestamp: new Date().toISOString(),
    };

    const res = await sendWebhook(channel.url, {
      username: "CouncilTrack AI",
      content: `${SCRUM_LEADER_MENTION} 📋 **Evening Reflection Submitted** by **${councilName}**!`,
      allowed_mentions: { users: [SCRUM_LEADER_USER_ID] },
      embeds: [embed],
    });

    await this.logNotification("weekly_reflection", channel.name, summaryText.slice(0, 120), res.success ? "Sent" : "Pending");
    return res;
  }

  // Event 4: Meeting Scheduled -> #meetings
  async notifyMeetingScheduled(meeting, councilName) {
    const channel = channels.meetings;
    const embed = {
      title: `📅 New Meeting Scheduled: ${meeting.title}`,
      description: meeting.description || "Coordination meeting for council members.",
      color: 0xf59e0b, // Amber
      fields: [
        { name: "Council", value: councilName || "All Councils", inline: true },
        { name: "Date", value: meeting.meetingDate, inline: true },
        { name: "Time", value: meeting.meetingTime, inline: true },
      ],
      footer: { text: "CouncilTrack AI • Meeting Coordinator" },
      timestamp: new Date().toISOString(),
    };

    const res = await sendWebhook(channel.url, {
      username: "CouncilTrack AI",
      embeds: [embed],
    });

    await this.logNotification("meeting_scheduled", channel.name, meeting.title, res.success ? "Sent" : "Pending");
    return res;
  }

  // Event 5: Meeting Reminder -> #meetings
  async notifyMeetingReminder(meeting, councilName, reminderType = "1 hour") {
    const channel = channels.meetings;
    const embed = {
      title: `⏰ Reminder: Upcoming Meeting in ${reminderType}`,
      description: `**${meeting.title}** is starting soon.\n${meeting.description || ""}`,
      color: 0xef4444, // Red
      fields: [
        { name: "Council", value: councilName || "All Councils", inline: true },
        { name: "Meeting Time", value: `${meeting.meetingDate} at ${meeting.meetingTime}`, inline: true },
      ],
      footer: { text: "CouncilTrack AI • Meeting Reminder" },
      timestamp: new Date().toISOString(),
    };

    const res = await sendWebhook(channel.url, {
      username: "CouncilTrack AI",
      embeds: [embed],
    });

    await this.logNotification("meeting_reminder", channel.name, meeting.title, res.success ? "Sent" : "Pending");
    return res;
  }

  // Event 6: Approved Performance Summary -> #council-performance
  async notifyApprovedPerformance(report, userName, councilName) {
    const channel = channels.performance;
    const embed = {
      title: `🏆 Monthly Performance Evaluation Finalized`,
      description: `Approved monthly evaluation results for **${userName}** (${councilName}).`,
      color: 0x10b981, // Emerald
      fields: [
        { name: "Reporting Month", value: report.month, inline: true },
        { name: "Overall Score", value: `${report.overallScore} / 100`, inline: true },
        { name: "Goal Achievement", value: `${report.goalScore}%`, inline: true },
        { name: "Consistency", value: `${report.consistencyScore}%`, inline: true },
      ],
      footer: { text: "CouncilTrack AI • Performance Analysis" },
      timestamp: new Date().toISOString(),
    };

    const res = await sendWebhook(channel.url, {
      username: "CouncilTrack AI",
      embeds: [embed],
    });

    await this.logNotification("performance_approved", channel.name, `Report ${report.reportId}`, res.success ? "Sent" : "Pending");
    return res;
  }

  // Broadcast all goals from Weekly_Tracker sheet to Discord channel
  async broadcastGoalsSummary(customWebhookUrl) {
    const webhookUrl = customWebhookUrl || channels.goals.url;
    if (!webhookUrl) {
      return { success: false, reason: "No Discord webhook URL configured" };
    }

    const rows = await sheetsService.fetchFromGoogleSheets("Weekly_Tracker");
    if (!rows || rows.length === 0) {
      return { success: false, reason: "No data found in Weekly_Tracker worksheet" };
    }

    const colors = [0x22c55e, 0x3b82f6, 0xa855f7, 0xf59e0b, 0xec4899, 0x14b8a6, 0x6366f1];
    const embeds = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const name = r.Name || r["Name"] || "Coordinator";
      const post = r["Council Post"] || "Council Coordinator";
      const weekly = r["Weekly Goal"] || "No weekly goal entered";
      const tuesday = r["Goal (tuesday)"] || "";

      const fields = [
        { name: "🎯 Weekly Goal", value: (weekly || "Not set").slice(0, 1024), inline: false },
      ];
      if (tuesday) {
        fields.push({ name: "📌 Today's Goal (Tuesday)", value: tuesday.slice(0, 1024), inline: false });
      }

      embeds.push({
        title: `🏛️ ${post}`,
        description: `**Coordinators:** ${name}`,
        color: colors[i % colors.length],
        fields,
        footer: { text: "CouncilTrack AI • NavGurukul Dantewada" },
        timestamp: new Date().toISOString(),
      });
    }

    // Discord allows max 10 embeds per message; split into 2 batches
    const batch1 = embeds.slice(0, 7);
    const batch2 = embeds.slice(7);

    const res1 = await sendWebhook(webhookUrl, {
      username: "CouncilTrack AI",
      content: "📢 **NavGurukul Dantewada — Weekly & Daily Council Goals Published!**\nHere are the goals for all Councils this week:",
      embeds: batch1,
    });

    let res2 = { success: true };
    if (batch2.length > 0) {
      await new Promise((resolve) => setTimeout(resolve, 800));
      res2 = await sendWebhook(webhookUrl, {
        username: "CouncilTrack AI",
        embeds: batch2,
      });
    }

    await this.logNotification("broadcast_goals", channels.goals.name, `Broadcasted ${rows.length} councils to Discord`, res1.success && res2.success ? "Sent" : "Pending");
    return { success: res1.success && res2.success, count: rows.length };
  }

  // Scheduled 10:05 AM IST (Mon-Sat): Morning Daily Goal Sharing Reminder for all Councils
  async notifyDailyGoalReminder(councils = []) {
    const channel = channels.goals;
    const activeNames = councils
      .map((c) => c.councilName)
      .filter(Boolean);

    const councilListText = activeNames.length > 0
      ? activeNames.map((name) => `• ${name}`).join("\n")
      : "All Campus Councils";

    const embed = {
      title: "☀️ Good Morning Councils — Time to Set Today's Goals!",
      description:
        "It's **10:05 AM IST**! All council coordinators are requested to log in to **CouncilTrack AI** and set today's daily goals.",
      color: 0x10b981, // Emerald
      fields: [
        {
          name: `🏛️ Active Councils (${activeNames.length || "All"})`,
          value: councilListText.slice(0, 1024),
          inline: false,
        },
        {
          name: "📌 Action Required",
          value: "Open **My Daily Goals** in the Council Portal and share your priorities for today.",
          inline: false,
        },
      ],
      footer: { text: "CouncilTrack AI • Daily 10:05 AM Reminder (Mon–Sat)" },
      timestamp: new Date().toISOString(),
    };

    const res = await sendWebhook(channel.url, {
      username: "CouncilTrack AI",
      content: `${SCRUM_LEADER_MENTION} 📢 **Morning Goal Sharing Reminder (10:05 AM IST)** — All Councils!`,
      allowed_mentions: { users: [SCRUM_LEADER_USER_ID] },
      embeds: [embed],
    });

    await this.logNotification(
      "daily_goal_reminder",
      channel.name,
      `10:05 AM Morning Goal Reminder sent for ${activeNames.length || "all"} councils`,
      res.success ? "Sent" : "Pending"
    );
    return res;
  }

  // Scheduled 7:00 PM IST (Mon-Sat): Evening Reflection Reminder for all Councils
  async notifyEveningReflectionReminder(councils = []) {
    const channel = channels.reflections;
    const activeNames = councils
      .map((c) => c.councilName)
      .filter(Boolean);

    const councilListText = activeNames.length > 0
      ? activeNames.map((name) => `• ${name}`).join("\n")
      : "All Campus Councils";

    const embed = {
      title: "🌙 Good Evening Councils — Submit Your Evening Reflection!",
      description:
        "It's **7:00 PM IST**! Please log in to **CouncilTrack AI** and complete today's **Evening Reflection** before wrapping up.",
      color: 0x6366f1, // Indigo
      fields: [
        {
          name: `🏛️ Active Councils (${activeNames.length || "All"})`,
          value: councilListText.slice(0, 1024),
          inline: false,
        },
        {
          name: "📝 Action Required",
          value: "Mark today's goals as **Completed** or **Incomplete** (with reason) and share key learnings.",
          inline: false,
        },
      ],
      footer: { text: "CouncilTrack AI • Daily 7:00 PM Reflection Reminder (Mon–Sat)" },
      timestamp: new Date().toISOString(),
    };

    const res = await sendWebhook(channel.url, {
      username: "CouncilTrack AI",
      content: `${SCRUM_LEADER_MENTION} 🔔 **Evening Reflection Reminder (7:00 PM IST)** — All Councils!`,
      allowed_mentions: { users: [SCRUM_LEADER_USER_ID] },
      embeds: [embed],
    });

    await this.logNotification(
      "evening_reflection_reminder",
      channel.name,
      `7:00 PM Evening Reflection Reminder sent for ${activeNames.length || "all"} councils`,
      res.success ? "Sent" : "Pending"
    );
    return res;
  }
}

module.exports = new DiscordService();
