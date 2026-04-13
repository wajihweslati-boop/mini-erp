const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

module.exports = {
  cronExpression: process.env.RISK_CRON_EXPRESSION || '0 1 * * *',
  overdueRules: {
    highDaysThreshold: toNumber(process.env.RISK_DAYS_OVERDUE_HIGH_THRESHOLD, 30),
    mediumDaysMin: toNumber(process.env.RISK_DAYS_OVERDUE_MEDIUM_MIN, 15),
    lowDaysMin: toNumber(process.env.RISK_DAYS_OVERDUE_LOW_MIN, 7),
    highPoints: toNumber(process.env.RISK_POINTS_OVERDUE_HIGH, 40),
    mediumPoints: toNumber(process.env.RISK_POINTS_OVERDUE_MEDIUM, 20),
    lowPoints: toNumber(process.env.RISK_POINTS_OVERDUE_LOW, 10)
  },
  unpaidRules: {
    highCountThreshold: toNumber(process.env.RISK_UNPAID_COUNT_HIGH_THRESHOLD, 3),
    mediumCountMin: toNumber(process.env.RISK_UNPAID_COUNT_MEDIUM_MIN, 1),
    highPoints: toNumber(process.env.RISK_POINTS_UNPAID_HIGH, 30),
    mediumPoints: toNumber(process.env.RISK_POINTS_UNPAID_MEDIUM, 15)
  },
  amountRules: {
    highAmountThreshold: toNumber(process.env.RISK_AMOUNT_HIGH_THRESHOLD, 10000),
    mediumAmountMin: toNumber(process.env.RISK_AMOUNT_MEDIUM_MIN, 5000),
    highPoints: toNumber(process.env.RISK_POINTS_AMOUNT_HIGH, 20),
    mediumPoints: toNumber(process.env.RISK_POINTS_AMOUNT_MEDIUM, 10)
  },
  bonusRules: {
    clientSeniorityYearsThreshold: toNumber(process.env.RISK_CLIENT_SENIORITY_YEARS_THRESHOLD, 2),
    clientSeniorityPoints: toNumber(process.env.RISK_POINTS_CLIENT_SENIORITY_BONUS, -15),
    totalPaidThreshold: toNumber(process.env.RISK_TOTAL_PAID_THRESHOLD, 50000),
    totalPaidPoints: toNumber(process.env.RISK_POINTS_TOTAL_PAID_BONUS, -10)
  },
  riskThresholds: {
    lowMax: toNumber(process.env.RISK_THRESHOLD_LOW_MAX, 20),
    mediumMax: toNumber(process.env.RISK_THRESHOLD_MEDIUM_MAX, 40),
    highMax: toNumber(process.env.RISK_THRESHOLD_HIGH_MAX, 60)
  }
};
