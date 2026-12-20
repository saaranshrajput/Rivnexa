import api from "./api";

const normalizeHousehold = (household) => ({
  ...household,
  id: household.id || household._id,
});

const householdService = {
  getAll: async () => {
    const response = await api.get("/households");
    const households = response.data.households || response.data;
    return households.map(normalizeHousehold);
  },

  create: async (data) => {
    const response = await api.post("/households", data);
    return normalizeHousehold(response.data.household || response.data);
  },

  generateInvitation: async (householdId) => {
    const response = await api.post(`/households/${householdId}/invitation`);
    return response.data.invitation;
  },

  requestToJoin: async (householdId, token) => {
    const response = await api.post(`/households/${householdId}/join`, { token });
    return response.data;
  },
};

export default householdService;
