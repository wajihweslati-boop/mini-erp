const { recalculateOverdueRiskScores } = require('../services/riskScoreService');

async function calculateRiskScores(io) {
  console.log('\n🚀 [CRON] Démarrage job: Calculate Risk Scores');
  const result = await recalculateOverdueRiskScores({ io });

  if (!result.success) {
    console.error(
      `❌ [CRON] Job Risk Scores terminé avec erreurs | traitées=${result.processed} | erreurs=${result.errors}`
    );
  } else {
    console.log(
      `✅ [CRON] Job Risk Scores terminé | traitées=${result.processed} | escalades=${result.escalations} | durée=${result.durationMs}ms`
    );
  }

  return result;
}

module.exports = {
  calculateRiskScores
};
