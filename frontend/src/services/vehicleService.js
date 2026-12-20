import api from "./api";

const vehicleService = {
  getAll: async (householdId) => {
    const response = await api.get(`/vehicles/${householdId}`);
    return response.data;
  },

  create: async (householdId, data) => {
    const response = await api.post(`/vehicles/${householdId}`, data);
    return response.data;
  },

  update: async (householdId, vehicleId, data) => {
    const response = await api.put(
      `/vehicles/${householdId}/${vehicleId}`,
      data,
    );
    return response.data;
  },

  addFuelEntry: async (householdId, vehicleId, data) => {
    const response = await api.post(
      `/vehicles/${householdId}/${vehicleId}/fuel`,
      data,
    );
    return response.data;
  },

  addMaintenanceRecord: async (householdId, vehicleId, data) => {
    const response = await api.post(
      `/vehicles/${householdId}/${vehicleId}/maintenance`,
      data,
    );
    return response.data;
  },

  addDocument: async (householdId, vehicleId, data) => {
    const response = await api.post(
      `/vehicles/${householdId}/${vehicleId}/documents`,
      data,
    );
    return response.data;
  },

  delete: async (householdId, vehicleId) => {
    const response = await api.delete(`/vehicles/${householdId}/${vehicleId}`);
    return response.data;
  },
};

export default vehicleService;
