import axios from 'axios';

const API_BASE_URL = '/api';

// Save insurance provider token to localStorage
export const setProviderToken = (token) => {
  localStorage.setItem('providerToken', token);
};

// Get insurance provider token
export const getProviderToken = () => {
  return localStorage.getItem('providerToken');
};

// Remove insurance provider token
export const removeProviderToken = () => {
  localStorage.removeItem('providerToken');
};

// Check if insurance provider is authenticated
export const isProviderAuthenticated = () => {
  return !!getProviderToken();
};

// Get current insurance provider information
export const getCurrentProvider = () => {
  const providerStr = localStorage.getItem('provider');
  return providerStr ? JSON.parse(providerStr) : null;
};

// Save insurance provider information
export const setCurrentProvider = (provider) => {
  localStorage.setItem('provider', JSON.stringify(provider));
};

// Insurance provider login
export const providerLogin = async (username, password) => {
  const response = await axios.post(`${API_BASE_URL}/provider-auth/login`, {
    username,
    password
  });

  if (response.data.success) {
    setProviderToken(response.data.data.token);
    setCurrentProvider(response.data.data.provider);
  }

  return response.data;
};

// Insurance provider register
export const providerRegister = async (username, password, email, companyName) => {
  const response = await axios.post(`${API_BASE_URL}/provider-auth/register`, {
    username,
    password,
    email,
    companyName
  });

  if (response.data.success) {
    setProviderToken(response.data.data.token);
    setCurrentProvider(response.data.data.provider);
  }

  return response.data;
};

// Insurance provider logout
export const providerLogout = () => {
  removeProviderToken();
  localStorage.removeItem('provider');
};
