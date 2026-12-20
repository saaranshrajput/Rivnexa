import api from "./api";

const expenseService = {
  getAll: async (householdId) => {
    const response = await api.get(`/expenses/${householdId}`);
    return response.data;
  },

  create: async (householdId, data) => {
    const response = await api.post(`/expenses/${householdId}`, data);
    return response.data;
  },
};

export default expenseService;
