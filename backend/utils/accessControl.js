const ROLE_ALIASES = {
  commercial: 'user'
};

const ACTIONS = {
  READ: 'read',
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete'
};

const RESOURCES = {
  DOCUMENT: 'document',
  PROJECT: 'project',
  USER: 'user',
  INVOICE: 'invoice'
};

const RBAC_MATRIX = {
  admin: {
    document: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE, ACTIONS.DELETE],
    project: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE, ACTIONS.DELETE],
    user: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE, ACTIONS.DELETE],
    invoice: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE, ACTIONS.DELETE]
  },
  manager: {
    document: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE],
    project: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE],
    user: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE],
    invoice: [ACTIONS.READ, ACTIONS.CREATE, ACTIONS.UPDATE]
  },
  user: {
    document: [ACTIONS.READ],
    project: [ACTIONS.READ],
    user: [ACTIONS.READ],
    invoice: [ACTIONS.READ]
  }
};

function normalizeRole(role) {
  if (!role) return role;
  return ROLE_ALIASES[role] || role;
}

function normalizeResource(resource) {
  if (!resource) return resource;
  if (resource === 'invoice') {
    return 'document';
  }
  return resource;
}

function hasPermission(role, action, resource) {
  const normalizedRole = normalizeRole(role);
  const normalizedResource = normalizeResource(resource);
  return Boolean(RBAC_MATRIX[normalizedRole]?.[normalizedResource]?.includes(action));
}

function isEnvFlagEnabled(value, fallback = false) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  const normalized = String(value).trim().toLowerCase();
  return ['1', 'true', 'yes', 'on'].includes(normalized);
}

function getHourForTimezone(date, timezone) {
  if (!timezone) {
    return date.getHours();
  }

  try {
    const formattedHour = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      hourCycle: 'h23'
    }).format(date);

    return parseInt(formattedHour, 10);
  } catch (_error) {
    return date.getHours();
  }
}

function isWithinWorkingHours(date) {
  const enforceWorkingHours = isEnvFlagEnabled(process.env.ABAC_ENFORCE_WORK_HOURS, false);
  if (!enforceWorkingHours) {
    return true;
  }

  const startHour = parseInt(process.env.WORK_START_HOUR || '8', 10);
  const endHour = parseInt(process.env.WORK_END_HOUR || '18', 10);
  const timezone = process.env.WORK_TIMEZONE || '';

  const currentHour = getHourForTimezone(date, timezone);

  if (Number.isNaN(startHour) || Number.isNaN(endHour)) {
    return true;
  }

  if (startHour === endHour) {
    return true;
  }

  if (startHour < endHour) {
    return currentHour >= startHour && currentHour < endHour;
  }

  return currentHour >= startHour || currentHour < endHour;
}

function isAllowedLocation(location) {
  const enforceLocation = isEnvFlagEnabled(process.env.ABAC_ENFORCE_LOCATION, false);
  if (!enforceLocation) {
    return true;
  }

  const allowedLocations = (process.env.ABAC_ALLOWED_LOCATIONS || '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  if (allowedLocations.length === 0) {
    return true;
  }

  if (!location) {
    return false;
  }

  return allowedLocations.includes(String(location).toLowerCase());
}

function evaluateAbacRules({ user, action, resource, resourceAttributes, environment }) {
  const date = environment.time || new Date();

  if (!isWithinWorkingHours(date)) {
    return { allowed: false, reason: 'ACCESS_OUTSIDE_WORKING_HOURS' };
  }

  if (!isAllowedLocation(environment.location)) {
    return { allowed: false, reason: 'ACCESS_FROM_INVALID_LOCATION' };
  }

  const normalizedRole = normalizeRole(user.role);

  if (normalizedRole === 'manager') {
    const managerDepartment = user.department;
    const resourceDepartment = resourceAttributes.department;
    const targetRole = normalizeRole(resourceAttributes.targetRole);
    const requestedRole = normalizeRole(resourceAttributes.requestedRole);

    if (resource === 'user' && targetRole === 'admin') {
      return { allowed: false, reason: 'MANAGER_CANNOT_ACCESS_ADMIN_ACCOUNT' };
    }

    if (
      resource === 'user' &&
      [ACTIONS.CREATE, ACTIONS.UPDATE].includes(action) &&
      requestedRole === 'admin'
    ) {
      return { allowed: false, reason: 'MANAGER_CANNOT_ASSIGN_ADMIN_ROLE' };
    }

    if (resource === 'user') {
      // Backward compatibility: older users may have no department set.
      if (managerDepartment && resourceDepartment && managerDepartment !== resourceDepartment) {
        return { allowed: false, reason: 'DEPARTMENT_ACCESS_DENIED' };
      }
    } else {
      if (!managerDepartment || !resourceDepartment) {
        return { allowed: false, reason: 'DEPARTMENT_RULE_CANNOT_BE_EVALUATED' };
      }

      if (managerDepartment !== resourceDepartment) {
        return { allowed: false, reason: 'DEPARTMENT_ACCESS_DENIED' };
      }
    }
  }

  const requiresOwnerMatch =
    [ACTIONS.UPDATE, ACTIONS.DELETE].includes(action) ||
    (resource === 'user' && action === ACTIONS.READ);

  if (normalizedRole === 'user' && requiresOwnerMatch) {
    const ownerId = resourceAttributes.ownerId;

    if (ownerId === undefined || ownerId === null) {
      return { allowed: false, reason: 'OWNER_RULE_CANNOT_BE_EVALUATED' };
    }

    if (Number(ownerId) !== Number(user.id)) {
      return { allowed: false, reason: 'OWNER_ACCESS_DENIED' };
    }
  }

  return { allowed: true };
}

function checkAccess({ user, action, resource, resourceAttributes = {}, environment = {}, scope = 'all' }) {
  if (!user) {
    return { allowed: false, reason: 'UNAUTHENTICATED' };
  }

  const normalizedRole = normalizeRole(user.role);

  if (scope !== 'abac') {
    const rbacAllowed = hasPermission(normalizedRole, action, resource);
    if (!rbacAllowed) {
      return {
        allowed: false,
        reason: 'RBAC_FORBIDDEN'
      };
    }
  }

  if (scope !== 'rbac') {
    const abacResult = evaluateAbacRules({
      user: { ...user, role: normalizedRole },
      action,
      resource,
      resourceAttributes,
      environment
    });

    if (!abacResult.allowed) {
      return abacResult;
    }
  }

  return { allowed: true };
}

module.exports = {
  ACTIONS,
  RESOURCES,
  ROLE_ALIASES,
  RBAC_MATRIX,
  normalizeRole,
  hasPermission,
  checkAccess
};
