const { EventEmitter } = require('events');

class DomainEventBus extends EventEmitter {
  async emitAsync(eventName, payload) {
    const listeners = this.listeners(eventName);
    if (listeners.length === 0) {
      return [];
    }

    const executions = listeners.map((listener) =>
      Promise.resolve().then(() => listener(payload))
    );

    const results = await Promise.allSettled(executions);
    const rejected = results.filter((item) => item.status === 'rejected');

    if (rejected.length > 0) {
      const firstError = rejected[0].reason;
      throw firstError;
    }

    return results;
  }
}

const eventBus = new DomainEventBus();
eventBus.setMaxListeners(100);

async function publishEvent(eventName, payload = {}) {
  const envelope = {
    eventName,
    eventId: payload.eventId || `${eventName}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
    occurredAt: payload.occurredAt || new Date().toISOString(),
    ...payload
  };

  await eventBus.emitAsync(eventName, envelope);
  return envelope;
}

module.exports = {
  eventBus,
  publishEvent
};
