const { registerAuditEventListener } = require('./listeners/auditEventListener');
const { registerNotificationEventListener } = require('./listeners/notificationEventListener');
const { registerStockEventListener } = require('./listeners/stockEventListener');

let registered = false;

function registerDomainEventListeners() {
  if (registered) {
    return;
  }

  registerStockEventListener();
  registerNotificationEventListener();
  registerAuditEventListener();

  registered = true;
  console.log('✅ Domain event listeners enregistrés');
}

module.exports = {
  registerDomainEventListeners
};
