require('dotenv').config();
const db = require('../config/db');

async function apply() {
  await db.query(
    "ALTER TABLE stock_movements MODIFY COLUMN type ENUM('entry','exit','stock_initial','suppression','vente','ajustement','retour') NOT NULL"
  );
  console.log('migration_004_applied=ok');
}

apply()
  .then(async () => {
    await db.end();
    process.exit(0);
  })
  .catch(async (error) => {
    console.error(`migration_004_failed=${error.message}`);
    try {
      await db.end();
    } catch (_endError) {
      // ignore
    }
    process.exit(1);
  });
