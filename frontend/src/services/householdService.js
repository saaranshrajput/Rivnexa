import api from "./api";

const normalizeHousehold = (household) => ({
  ...household,
  id: household.id || household._id,
});

const householdService = {
  // Get all households
  getAll: async () => {
    const response = await api.get("/households");

    const households = response.data.households || response.data;

    return households.map(normalizeHousehold);
  },

  // Get household details
  getById: async (householdId) => {
    const response = await api.get(`/households/${householdId}`);

    return normalizeHousehold(response.data.household || response.data);
  },

  // Create household
  create: async (householdData) => {
    const response = await api.post("/households", householdData);

    return response.data;
  },

  // Update household
  update: async (householdId, householdData) => {
    const response = await api.put(`/households/${householdId}`, householdData);

    return response.data;
  },

  // Delete household (current owner only)
  delete: async (householdId) => {
    const response = await api.delete(`/households/${householdId}`);

    return response.data;
  },

  // Leave household (does not delete expenses)
  leaveHousehold: async (householdId) => {
    const response = await api.delete(`/households/${householdId}/leave`);

    return response.data;
  },

  // Request to join household
  requestJoin: async (householdId) => {
    const response = await api.post(`/households/${householdId}/join`);

    return response.data;
  },

  // Get join requests
  getJoinRequests: async (householdId) => {
    const response = await api.get(`/households/${householdId}/join-requests`);

    const requests = response.data.requests || response.data;

    return Array.isArray(requests) ? requests : [];
  },
  // Approve join request
  approveJoinRequest: async (householdId, requestId) => {
    const response = await api.put(
      `/households/${householdId}/join-requests/${requestId}/approve`,
    );

    return response.data;
  },

  // Reject join request
  rejectJoinRequest: async (householdId, requestId) => {
    const response = await api.put(
      `/households/${householdId}/join-requests/${requestId}/reject`,
    );

    return response.data;
  },

  // Create invitation
  createInvitation: async (householdId) => {
    const response = await api.post(`/households/${householdId}/invite`);

    return response.data;
  },

  // Accept invitation
  acceptInvitation: async (token) => {
    const response = await api.post(`/households/invite/${token}/accept`);

    return response.data;
  },

  // Get household members
  getMembers: async (householdId) => {
    const response = await api.get(`/households/${householdId}/members`);

    return response.data;
  },

  // Remove household member
  removeMember: async (householdId, memberId) => {
    const response = await api.delete(
      `/households/${householdId}/members/${memberId}`,
    );

    return response.data;
  },

  // Request ownership transfer
  requestOwnershipTransfer: async (householdId, userId) => {
    const response = await api.post(
      `/households/${householdId}/ownership-transfer`,
      { userId },
    );

    return response.data;
  },

  // Accept ownership transfer
  acceptOwnershipTransfer: async (householdId) => {
    const response = await api.post(
      `/households/${householdId}/ownership-transfer/accept`,
    );

    return response.data;
  },

  // Cancel ownership transfer
  cancelOwnershipTransfer: async (householdId) => {
    const response = await api.delete(
      `/households/${householdId}/ownership-transfer`,
    );

    return response.data;
  },
};

export default householdService;
