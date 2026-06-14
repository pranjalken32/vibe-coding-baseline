const API_BASE = '/api/v1';

function getHeaders() {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function getOrgId() {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  return user.orgId || '';
}

async function request(method, path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: getHeaders(),
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  login: (body) => request('POST', '/auth/login', body),
  register: (body) => request('POST', '/auth/register', body),

  getTasks: (query = '') => request('GET', `/orgs/${getOrgId()}/tasks${query}`),
  getTask: (id) => request('GET', `/orgs/${getOrgId()}/tasks/${id}`),
  createTask: (body) => request('POST', `/orgs/${getOrgId()}/tasks`, body),
  updateTask: (id, body) => request('PUT', `/orgs/${getOrgId()}/tasks/${id}`, body),
  deleteTask: (id) => request('DELETE', `/orgs/${getOrgId()}/tasks/${id}`),

  createTaskFromTemplate: (body) => request('POST', `/orgs/${getOrgId()}/tasks/from-template`, body),

  getTaskActivity: (id, query = '') => request('GET', `/orgs/${getOrgId()}/tasks/${id}/activity${query}`),
  addTaskComment: (id, body) => request('POST', `/orgs/${getOrgId()}/tasks/${id}/comments`, body),
  editTaskComment: (taskId, activityId, body) => request('PUT', `/orgs/${getOrgId()}/tasks/${taskId}/comments/${activityId}`, body),
  deleteTaskComment: (taskId, activityId) => request('DELETE', `/orgs/${getOrgId()}/tasks/${taskId}/comments/${activityId}`),

  // Task Templates
  getTaskTemplates: (query = '') => request('GET', `/templates${query}`),
  getTemplateCategories: () => request('GET', '/templates/categories'),
  getTaskTemplate: (id) => request('GET', `/templates/${id}`),
  createTaskTemplate: (body) => request('POST', '/templates', body),
  updateTaskTemplate: (id, body) => request('PUT', `/templates/${id}`, body),
  duplicateTaskTemplate: (id) => request('POST', `/templates/${id}/duplicate`),
  deleteTaskTemplate: (id) => request('DELETE', `/templates/${id}`),

  // Reports
  getStatusDistribution: () => request('GET', `/orgs/${getOrgId()}/reports/distribution/status`),
  getPriorityDistribution: () => request('GET', `/orgs/${getOrgId()}/reports/distribution/priority`),
  getCompletedOverTime: (days = 30) => request('GET', `/orgs/${getOrgId()}/reports/completed-over-time?days=${days}`),
  getWorkloadReport: () => request('GET', `/orgs/${getOrgId()}/reports/workload`),
  getOverdueReport: () => request('GET', `/orgs/${getOrgId()}/reports/overdue`),
  getTagAnalytics: () => request('GET', `/orgs/${getOrgId()}/reports/tags`),
  exportTasksCSV: () => {
    const token = localStorage.getItem('token');
    const url = `${API_BASE}/orgs/${getOrgId()}/reports/export/csv`;
    return fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    }).then(res => {
      if (!res.ok) throw new Error('Export failed');
      return res.blob();
    });
  },

  getDashboard: () => request('GET', `/orgs/${getOrgId()}/dashboard/stats`),
  getAuditLogs: (query = '') => request('GET', `/orgs/${getOrgId()}/audit-logs${query}`),
  getUsers: () => request('GET', `/orgs/${getOrgId()}/users`),
  updateUserRole: (id, role) => request('PUT', `/orgs/${getOrgId()}/users/${id}/role`, { role }),

  getNotifications: (query = '') => request('GET', `/notifications${query}`),
  getUnreadCount: () => request('GET', '/notifications/unread-count'),
  markNotificationRead: (id) => request('PUT', `/notifications/${id}/read`),
  markAllNotificationsRead: () => request('PUT', '/notifications/read-all'),
  deleteNotification: (id) => request('DELETE', `/notifications/${id}`),
  getNotificationPrefs: () => request('GET', '/notifications/preferences'),
  updateNotificationPrefs: (prefs) => request('PUT', '/notifications/preferences', prefs),
};
