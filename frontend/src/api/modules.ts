import api from './axios';
const API_URL     = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const meApi = {
  get:    ()                           => api.get('/me'),
  update: (id: number, data: FormData) => api.put(`/user/update/${id}`, data),
  delete: (id: number)                 => api.delete(`/user/delete/${id}`),
};

export const statsApi = {
  get: () => api.get('/statistics'),
};

export const dashboardApi = {
  resources: () => api.get('/dashboard/resources'),
};

export const chefApi = {
  create: (data: FormData) => api.post('/chef', data),
};

export const ressourceApi = {
  create: (data: FormData) => api.post('/ressource', data),
};

export const projectsApi = {
  getAll:  ()                           => api.get('/projects'),
  getById: (id: number)                 => api.get(`/project/${id}`),
  create:  (data: FormData)             => api.post('/project/create', data),
  update:  (id: number, data: FormData) => api.put(`/project/update/${id}`, data),
  delete:  (id: number)                 => api.delete(`/project/delete/${id}`),
};

export const usersApi = {
  update: (id: number, data: FormData) => api.put(`/user/update/${id}`, data),
  delete: (id: number)                 => api.delete(`/user/delete/${id}`),
};

// V9 — Agile Kanban tasks
export const tasksApi = {
  create:       (data: FormData)             => api.post('/task/create', data),
  updateMeta:   (id: number, data: FormData) => api.put(`/task/update/${id}`, data),
  delete:       (id: number)                 => api.delete(`/task/delete/${id}`),
  getChefTasks: ()                           => api.get('/tasks/chef'),
  getByProject: (pid: number)                => api.get(`/tasks/project/${pid}`),
  getMyTasks:   ()                           => api.get('/tasks/me'),
  moveStatus: (id: number, status: string) => {
    const fd = new FormData(); fd.append('status', status);
    return api.put(`/task/update/${id}`, fd);
  },
  getComments: (taskId: number)              => api.get(`/task/${taskId}/comments`),
  addComment:  (taskId: number, comment: string) => {
    const fd = new FormData(); fd.append('comment', comment);
    return api.post(`/task/${taskId}/comment`, fd);
  },
};

// V10.2 — Notifications
export const notifApi = {
  getAll:  ()           => api.get('/notifications'),
  markRead: (id?: number) => {
    const fd = new FormData();
    if (id) fd.append('id', String(id));
    return api.put('/notifications/read', fd);
  },
  delete:  (id: number) => api.delete(`/notifications/delete/${id}`),
};

// V10.2 — Messaging
export const chatApi = {
  // Groups
  getGroups:    ()                           => api.get('/chat/groups'),
  createGroup:  (data: FormData)             => api.post('/chat/group/create', data),
  updateGroup:  (id: number, data: FormData) => api.put(`/chat/group/${id}`, data),
  deleteGroup:  (id: number)                 => api.delete(`/chat/group/${id}`),
  getGroupMsgs: (id: number)                 => api.get(`/chat/group/${id}/messages`),
  sendGroup: (id: number, data: FormData)    => api.post(`/chat/group/${id}/send`, data),
  // Direct
  getContacts:    ()                              => api.get('/messages/contacts'),
  getDirectMsgs:  (contactId: number)             => api.get(`/messages/direct/${contactId}`),
  sendDirect: (data: FormData)                    => api.post('/messages/direct/send', data),
  getUnreadCount: ()                              => api.get('/messages/unread_count'),
};

// V10.3 — Mon Chef (Resource views their chef's portfolio)
export const myChefApi = {
  get: () => api.get('/my-chef'),
};

// V10.5 — API Key management (HR and CHEF only)
export const apiKeyApi = {
  get:        ()  => api.get('/internal/my-key'),
  regenerate: ()  => api.post('/internal/my-key/regenerate'),
};

// V10.6 — Onboarding
export const onboardingApi = {
  done:  () => api.post('/onboarding/done'),
  reset: (userId?: number) => {
    const fd = new FormData();
    if (userId) fd.append('user_id', String(userId));
    return api.post('/onboarding/reset', fd);
  },
};


// V10.7 — Payment
export const paymentApi = {
  validate: (plan: string, txId: string) =>
    api.post('/payment/validate', { plan, tx_id: txId }),
  status:   () => api.get('/payment/status'),
  renew:    (plan: string) => api.post('/payment/renew', { plan }),
};

// V10.7 — Message delete / clear
export const msgDeleteApi = {
  deleteOne:     (msgId: number)     => api.delete(`/messages/delete/${msgId}`),
  clearDirect:   (contactId: number) => api.delete(`/messages/clear/direct/${contactId}`),
  clearGroup:    (groupId: number)   => api.delete(`/messages/clear/group/${groupId}`),
};

// V10.7 — Audio Call (WebRTC signaling)
export const callApi = {
  initiate:  (calleeId: number, offer: RTCSessionDescriptionInit) =>
    api.post('/call/initiate', { callee_id: calleeId, offer }),
  answer:    (callId: string, answer: RTCSessionDescriptionInit) =>
    api.post(`/call/${callId}/answer`, { answer }),
  reject:    (callId: string) =>
    api.post(`/call/${callId}/reject`),
  ice:       (callId: string, candidate: RTCIceCandidateInit) =>
    api.post(`/call/${callId}/ice`, { candidate }),
  poll:      (callId: string) =>
    api.get(`/call/${callId}/poll`),
  incoming:  () => api.get('/call/incoming'),
};

// Dans votre fichier api/modules.ts ou équivalent
export const googleAuthApi = {
  callback: (code: string, redirectUri: string) => {
    return fetch(`${API_URL}/auth/google/callback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        code,
        redirect_uri: redirectUri
      })
    }).then(res => {
      if (!res.ok) throw new Error('Google auth failed');
      return res.json();
    });
  }
};