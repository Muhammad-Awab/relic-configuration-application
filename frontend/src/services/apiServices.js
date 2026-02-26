import axios from 'axios';

// Use environment variable for API URL, fallback to /api for Vercel rewrites
const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

const getAuthHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem('token')}`
});

/* Item API Service */
export const itemService = {
  addItem: (data) =>
    axios.post(`${API_BASE_URL}/items/add`, data, {
      headers: getAuthHeader()
    }),

  getItems: (shopId, type = null, category = null) => {
    let url = `${API_BASE_URL}/items/list?shop=${shopId}`;
    if (type) url += `&type=${type}`;
    if (category) url += `&category=${category}`;
    return axios.get(url, { headers: getAuthHeader() });
  },

  getItem: (id) =>
    axios.get(`${API_BASE_URL}/items/${id}`, {
      headers: getAuthHeader()
    }),

  updateItem: (id, data) =>
    axios.put(`${API_BASE_URL}/items/${id}`, data, {
      headers: getAuthHeader()
    }),

  deleteItem: (id) =>
    axios.delete(`${API_BASE_URL}/items/${id}`, {
      headers: getAuthHeader()
    }),

  updateStock: (id, data) =>
    axios.post(`${API_BASE_URL}/items/${id}/stock`, data, {
      headers: getAuthHeader()
    }),

  searchByBarcode: (barcode, shopId) =>
    axios.get(`${API_BASE_URL}/items/search/barcode?barcode=${barcode}&shop=${shopId}`, {
      headers: getAuthHeader()
    }),

  searchByCode: (code, shopId) =>
    axios.get(`${API_BASE_URL}/items/search/code?code=${code}&shop=${shopId}`, {
      headers: getAuthHeader()
    }),

  getLowStockItems: (shopId) =>
    axios.get(`${API_BASE_URL}/items/search/low-stock?shop=${shopId}`, {
      headers: getAuthHeader()
    }),

  getItemsByCategory: (shopId, category) =>
    axios.get(`${API_BASE_URL}/items/search/category?shop=${shopId}&category=${category}`, {
      headers: getAuthHeader()
    })
};

/* Ingredient API Service */
export const ingredientService = {
  addIngredient: (data) =>
    axios.post(`${API_BASE_URL}/ingredients/add`, data, {
      headers: getAuthHeader()
    }),

  getIngredients: (shopId, category = null) => {
    let url = `${API_BASE_URL}/ingredients/list?shop=${shopId}`;
    if (category) url += `&category=${category}`;
    return axios.get(url, { headers: getAuthHeader() });
  },

  getIngredient: (id) =>
    axios.get(`${API_BASE_URL}/ingredients/${id}`, {
      headers: getAuthHeader()
    }),

  updateIngredient: (id, data) =>
    axios.put(`${API_BASE_URL}/ingredients/${id}`, data, {
      headers: getAuthHeader()
    }),

  deleteIngredient: (id) =>
    axios.delete(`${API_BASE_URL}/ingredients/${id}`, {
      headers: getAuthHeader()
    }),

  updateStock: (id, data) =>
    axios.post(`${API_BASE_URL}/ingredients/${id}/stock`, data, {
      headers: getAuthHeader()
    }),

  getLowStockIngredients: (shopId) =>
    axios.get(`${API_BASE_URL}/ingredients/search/low-stock?shop=${shopId}`, {
      headers: getAuthHeader()
    })
};

/* Recipe API Service */
export const recipeService = {
  createRecipe: (data) =>
    axios.post(`${API_BASE_URL}/recipes/create`, data, {
      headers: getAuthHeader()
    }),

  getRecipes: (shopId) =>
    axios.get(`${API_BASE_URL}/recipes/list?shop=${shopId}`, {
      headers: getAuthHeader()
    }),

  getRecipe: (id) =>
    axios.get(`${API_BASE_URL}/recipes/${id}`, {
      headers: getAuthHeader()
    }),

  updateRecipe: (id, data) =>
    axios.put(`${API_BASE_URL}/recipes/${id}`, data, {
      headers: getAuthHeader()
    }),

  deleteRecipe: (id) =>
    axios.delete(`${API_BASE_URL}/recipes/${id}`, {
      headers: getAuthHeader()
    }),

  produceProduct: (recipeId, quantity) =>
    axios.post(`${API_BASE_URL}/recipes/${recipeId}/produce`, { quantity }, {
      headers: getAuthHeader()
    }),

  getRecipeWithIngredientCheck: (recipeId, quantity) =>
    axios.get(`${API_BASE_URL}/recipes/${recipeId}/ingredient-check?quantity=${quantity}`, {
      headers: getAuthHeader()
    })
};

/* Service API Service */
export const serviceService = {
  createService: (data) =>
    axios.post(`${API_BASE_URL}/services/create`, data, {
      headers: getAuthHeader()
    }),

  getServices: (shopId, category = null) => {
    let url = `${API_BASE_URL}/services/list?shop=${shopId}`;
    if (category) url += `&category=${category}`;
    return axios.get(url, { headers: getAuthHeader() });
  },

  getService: (id) =>
    axios.get(`${API_BASE_URL}/services/${id}`, {
      headers: getAuthHeader()
    }),

  updateService: (id, data) =>
    axios.put(`${API_BASE_URL}/services/${id}`, data, {
      headers: getAuthHeader()
    }),

  deleteService: (id) =>
    axios.delete(`${API_BASE_URL}/services/${id}`, {
      headers: getAuthHeader()
    }),

  addVariant: (id, data) =>
    axios.post(`${API_BASE_URL}/services/${id}/variant`, data, {
      headers: getAuthHeader()
    }),

  removeVariant: (id, variantIndex) =>
    axios.delete(`${API_BASE_URL}/services/${id}/variant/${variantIndex}`, {
      headers: getAuthHeader()
    }),

  addStaff: (id, staffId) =>
    axios.post(`${API_BASE_URL}/services/${id}/staff`, { staffId }, {
      headers: getAuthHeader()
    }),

  removeStaff: (id, staffId) =>
    axios.delete(`${API_BASE_URL}/services/${id}/staff`, {
      data: { staffId },
      headers: getAuthHeader()
    }),

  addRequiredItem: (id, data) =>
    axios.post(`${API_BASE_URL}/services/${id}/required-item`, data, {
      headers: getAuthHeader()
    }),

  removeRequiredItem: (id, itemIndex) =>
    axios.delete(`${API_BASE_URL}/services/${id}/required-item/${itemIndex}`, {
      headers: getAuthHeader()
    })
};

/* Expense API Service */
export const expenseService = {
  recordExpense: (data) =>
    axios.post(`${API_BASE_URL}/expenses/record`, data, {
      headers: getAuthHeader()
    }),

  getExpenses: (shopId, category = null, startDate = null, endDate = null) => {
    let url = `${API_BASE_URL}/expenses/list?shop=${shopId}`;
    if (category) url += `&category=${category}`;
    if (startDate) url += `&startDate=${startDate}`;
    if (endDate) url += `&endDate=${endDate}`;
    return axios.get(url, { headers: getAuthHeader() });
  },

  getExpense: (id) =>
    axios.get(`${API_BASE_URL}/expenses/${id}`, {
      headers: getAuthHeader()
    }),

  updateExpense: (id, data) =>
    axios.put(`${API_BASE_URL}/expenses/${id}`, data, {
      headers: getAuthHeader()
    }),

  deleteExpense: (id) =>
    axios.delete(`${API_BASE_URL}/expenses/${id}`, {
      headers: getAuthHeader()
    }),

  getExpensesByCategory: (shopId, startDate = null, endDate = null) => {
    let url = `${API_BASE_URL}/expenses/analytics/by-category?shop=${shopId}`;
    if (startDate) url += `&startDate=${startDate}`;
    if (endDate) url += `&endDate=${endDate}`;
    return axios.get(url, { headers: getAuthHeader() });
  },

  getDailyExpenseSummary: (shopId, month, year) =>
    axios.get(`${API_BASE_URL}/expenses/analytics/daily-summary?shop=${shopId}&month=${month}&year=${year}`, {
      headers: getAuthHeader()
    }),

  getTotalExpenses: (shopId, startDate = null, endDate = null) => {
    let url = `${API_BASE_URL}/expenses/analytics/total?shop=${shopId}`;
    if (startDate) url += `&startDate=${startDate}`;
    if (endDate) url += `&endDate=${endDate}`;
    return axios.get(url, { headers: getAuthHeader() });
  }
};

/* Shop Configuration API Service */
export const shopConfigService = {
  createShopWithBusinessType: (data) =>
    axios.post(`${API_BASE_URL}/auth/shop/create-with-type`, data, {
      headers: getAuthHeader()
    }),

  updateShopBusinessType: (shopId, businessType) =>
    axios.put(`${API_BASE_URL}/auth/shop/${shopId}/business-type`, { businessType }, {
      headers: getAuthHeader()
    }),

  updateShopFeatures: (shopId, featuresToUpdate) =>
    axios.put(`${API_BASE_URL}/auth/shop/${shopId}/features`, { featuresToUpdate }, {
      headers: getAuthHeader()
    }),

  getShopConfig: (shopId) =>
    axios.get(`${API_BASE_URL}/auth/shop/config?shopId=${shopId}`, {
      headers: getAuthHeader()
    })
};

export default {
  itemService,
  ingredientService,
  recipeService,
  serviceService,
  expenseService,
  shopConfigService
};
