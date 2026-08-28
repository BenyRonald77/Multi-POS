import client from './client';

export const login = (email, password) =>
  client.post('/auth/login', { email, password });

export const getUsers = () => client.get('/users');

export const createUser = (data) => client.post('/users', data);

export const updateUser = (id, data) => client.put(`/users/${id}`, data);

export const deleteUser = (id) => client.delete(`/users/${id}`);

export const getOutlets = () => client.get('/outlets');

export const getProducts = (params = {}) => client.get('/products', { params });

export const createProduct = (data) => client.post('/products', data);

export const updateProduct = (id, data) => client.put(`/products/${id}`, data);

export const deleteProduct = (id) => client.delete(`/products/${id}`);

export const getCategories = () => client.get('/categories');

export const createCategory = (data) => client.post('/categories', data);

export const getOutletStock = (outletId) => client.get(`/outlets/${outletId}/stock`);

export const updateStock = (outletId, productId, data) =>
  client.put(`/outlets/${outletId}/stock/${productId}`, data);

export const createTransaction = (data) => client.post('/transactions', data);

export const getTransaction = (id) => client.get(`/transactions/${id}`);

export const getDailyReport = (outletId, date) =>
  client.get('/reports/daily', { params: { outlet_id: outletId, report_date: date } });

export const getConsolidatedReport = (date) =>
  client.get('/reports/consolidated', { params: { report_date: date } });
