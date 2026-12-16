// export const BASE_URL = 'http://192.168.31.39:5000';
export const BASE_URL = 'http://127.0.0.1:5000'
// export const BASE_URL = process?.env?.VITE_API_BASE_URL || import.meta.env.VITE_API_BASE_URL || 'https://axelrate-be.vercel.app';

export const createEndpoint = (path: string) => `${BASE_URL}${path}`;

const getWsUrl = (path: string) => {
  const wsProtocol = BASE_URL.startsWith('https') ? 'wss' : 'ws';
  const urlWithoutProtocol = BASE_URL.replace(/^https?:\/\//, '');
  return `${wsProtocol}://${urlWithoutProtocol}${path}`;
};

export const API_ENDPOINTS = {
  GENERATE_HASH: createEndpoint('/api/auth/generate-hash'),
  AUTH: {
    VALIDATE_CODE: createEndpoint('/validate-code'),
  },
  SESSIONS: {
    LIST: createEndpoint('/api/sessions/'),
    HISTORY: createEndpoint('/api/sessions/history'),
    DETAIL: (id: string) => createEndpoint(`/api/sessions/${id}`),
    CREATE: createEndpoint('/sessions/start'),
    UPDATE: (id: string) => createEndpoint(`/api/sessions/${id}`),
    DELETE: (id: string) => createEndpoint(`/api/sessions/${id}`),
    LATEST: createEndpoint('/api/sessions/latest'),
    START_RACE: (id: string, userId: string) =>
      createEndpoint(`/api/sessions/${id}/race/${userId}/start`),
    STOP_RACE: (id: string) => createEndpoint(`/api/sessions/${id}/race/stop`),
    GROUPS: {
      CREATE: (sessionId: string) => createEndpoint(`/api/sessions/${sessionId}/groups`),
      UPDATE: (groupId: string) => createEndpoint(`/api/groups/${groupId}`),
      DELETE: (groupId: string) => createEndpoint(`/api/groups/${groupId}`),
      ADD_USERS: (groupId: string) => createEndpoint(`/api/groups/${groupId}/users`),
      GET_USERS: (groupId: string) => createEndpoint(`/api/groups/${groupId}/users`),
      DELETE_MEMBER: (groupId: string, userId: string) =>
        createEndpoint(`/api/groups/${groupId}/users/${userId}`),
      ACTIVE_USERS: createEndpoint('/api/groups/active-users'),
      START_RACE: (id: string, userId: string, groupUserId?: string) =>
        groupUserId
          ? createEndpoint(`/api/groups/user/${groupUserId}/race/start`)
          : createEndpoint(`/api/groups/${id}/race/${userId}/start`),
      STOP_RACE: (id: string, userId: string, groupUserId?: string) =>
        groupUserId
          ? createEndpoint(`/api/groups/user/${groupUserId}/race/stop`)
          : createEndpoint(`/api/groups/${id}/race/${userId}/stop`),
      RECORD_LAP: (id: string, userId: string, groupUserId?: string) =>
        groupUserId
          ? createEndpoint(`/api/groups/user/${groupUserId}/race/lap`)
          : createEndpoint(`/api/groups/${id}/race/${userId}/lap`),
      DISQUALIFY_USER: (sessionId: string, groupId: string, userId: string) =>
        createEndpoint(`/sessions/${sessionId}/groups/${groupId}/users/${userId}/disqualify`),
      ADD_PENALTY: (sessionId: string, groupId: string, userId: string) =>
        createEndpoint(`/sessions/${sessionId}/groups/${groupId}/users/${userId}/penalty`),
      RESET_RACE_STATUS: (sessionId: string, groupId: string, userId: string) =>
        createEndpoint(`/sessions/${sessionId}/groups/${groupId}/users/${userId}/reset-race-status`),
    },
  },
  BOOKINGS: {
    LIST: createEndpoint('/bookings/'),
    DETAIL: (id: string) => createEndpoint(`/bookings/${id}`),
    UPDATE: (id: string) => createEndpoint(`/bookings/${id}`),
    DELETE: (id: string) => createEndpoint(`/bookings/${id}`),
    CONVERT: (id: string) => createEndpoint(`/bookings/${id}/convert`),
    BULK_CONVERT: createEndpoint('/bookings/bulk-convert'),
    BULK_DELETE: createEndpoint('/bookings/bulk-delete'),
    REFRESH_PAYMENT_STATUS: (id: string) => createEndpoint(`/bookings/${id}/refresh-payment-status`),
  },
  USERS: {
    LIST: createEndpoint('/users'),
    DETAIL: (id: string) => createEndpoint(`/api/users/${id}`),
    CREATE: createEndpoint('/users'),
    UPDATE: (id: string) => createEndpoint(`/users/${id}`),
    DELETE: (id: string) => createEndpoint(`/users/${id}`),
    STATS: (id: string) => createEndpoint(`/users/${id}/stats`),
    SESSIONS: (id: string) => createEndpoint(`/users/${id}/sessions`),
    EXPORT_WS: getWsUrl('/ws/export/users'),
  },
  REPORTS: {
    USER_REPORT_WS: getWsUrl('/ws/export/user-report'),
    FINANCE_REPORT_WS: getWsUrl('/ws/export/finance-report'),
    DISCOUNT_REPORT_WS: getWsUrl('/ws/export/discount-report'),
    UTILIZATION_REPORT_WS: getWsUrl('/ws/export/utilization-report'),
    LEADERBOARD_REPORT_WS: getWsUrl('/ws/export/leaderboard-report'),
  },
  CARTS: {
    LIST: createEndpoint('/carts'),
    DETAIL: (id: string) => createEndpoint(`/api/carts/${id}`),
    CREATE: createEndpoint('/carts'),
    UPDATE: (id: string) => createEndpoint(`/api/carts/${id}`),
    DELETE: (id: string) => createEndpoint(`/api/carts/${id}`),
    ASSIGN: (id: string) => createEndpoint(`/api/carts/${id}/assign`),
    REFUEL: (id: string) => createEndpoint(`/carts/${id}/update-fuel`),
    MAINTENANCE: {
      GET: (id?: string) => createEndpoint(`/carts/maintenance-logs${id ? `/${id}` : ''}`),
      UPDATE: (id: string) => createEndpoint(`/carts/${id}/maintenance`),
    },
    FUEL_LOGS: (id?: string) => createEndpoint(`/carts/fuel-logs${id ? `/${id}` : ''}`),
    LAP_LOGS: (id?: string) => createEndpoint(`/api/carts/lap-logs${id ? `/${id}` : ''}`),
    ASSIGNMENT_HISTORY: (id: string) => createEndpoint(`/api/carts/${id}/assignment-history`),
  },
  GET_LIVE_LEADERBOARD: (sessionId: string) =>
    createEndpoint(`/api/results/session/${sessionId}/live-leaderboard`),
  billing: {
    plans: '/plans',
    discountCodes: '/discounts',
    hiddenDiscountCodes: '/discounts/hidden-list',
    validateDiscountCode: () => `/discounts/validate-code`,
    generateBill: (sessionId: string, groupId: string) => `/billing/sessions/${sessionId}/groups/${groupId}/generate`,
    getBillingData: (sessionId: string, groupId: string) => `/billing/sessions/${sessionId}/groups/${groupId}/data`,
    allInvoices: createEndpoint('/billing/all-invoices'),
    // allInvoices: createEndpoint('/billings'),
    deleteBill: (sessionId: string, groupId: string) => `/billing/sessions/${sessionId}/groups/${groupId}/delete-bill`,
  },
  INVENTORY: {
    ITEMS: {
      LIST: createEndpoint('/inventory/items'),
      CREATE: createEndpoint('/inventory/items'),
      UPDATE: (id: string) => createEndpoint(`/inventory/items/${id}`),
      DELETE: (id: string) => createEndpoint(`/inventory/items/${id}`),
      UPDATE_QUANTITY: (id: string) => createEndpoint(`/inventory/items/${id}/quantity`),
    },
    LOGS: createEndpoint('/inventory/logs'),
  },
  BANNERS: {
    LIST: createEndpoint('/banners'),
    CREATE: createEndpoint('/banners'),
    DETAIL: (id: string) => createEndpoint(`/banners/${id}`),
    UPDATE: (id: string) => createEndpoint(`/banners/${id}`),
    DELETE: (id: string) => createEndpoint(`/banners/${id}`),
  },
} as const;
