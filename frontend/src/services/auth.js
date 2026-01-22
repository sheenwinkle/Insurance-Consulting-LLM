import axios from 'axios';

const API_BASE_URL = '/api';

// Save token to localStorage
export const setToken = (token) => {
  localStorage.setItem('token', token);
};

// Get token
export const getToken = () => {
  return localStorage.getItem('token');
};

// Remove token
export const removeToken = () => {
  localStorage.removeItem('token');
};

// Check if authenticated
export const isAuthenticated = () => {
  return !!getToken();
};

// Get current user information
export const getCurrentUser = () => {
  const userStr = localStorage.getItem('user');
  return userStr ? JSON.parse(userStr) : null;
};

// Save user information
export const setCurrentUser = (user) => {
  localStorage.setItem('user', JSON.stringify(user));
};

// Login
export const login = async (username, password) => {
  const response = await axios.post(`${API_BASE_URL}/auth/login`, {
    username,
    password
  });

  if (response.data.success) {
    setToken(response.data.data.token);
    setCurrentUser(response.data.data.user);
  }

  return response.data;
};

// Register
export const register = async (username, password, email) => {
  const response = await axios.post(`${API_BASE_URL}/auth/register`, {
    username,
    password,
    email
  });

  if (response.data.success) {
    setToken(response.data.data.token);
    setCurrentUser(response.data.data.user);
  }

  return response.data;
};

// Logout
export const logout = () => {
  removeToken();
  localStorage.removeItem('user');
};

// --- Medical Staff Authentication ---

// Save medical staff token to localStorage
export const setMedicalToken = (token) => {
  localStorage.setItem('medical_token', token);
};

// Get medical staff token
export const getMedicalToken = () => {
  return localStorage.getItem('medical_token');
};

// Remove medical staff token
export const removeMedicalToken = () => {
  localStorage.removeItem('medical_token');
};

// Get current medical staff information
export const getCurrentMedicalStaff = () => {
  const medicalStaffStr = localStorage.getItem('medical_staff');
  return medicalStaffStr ? JSON.parse(medicalStaffStr) : null;
};

// Save medical staff information
export const setCurrentMedicalStaff = (medicalStaff) => {
  localStorage.setItem('medical_staff', JSON.stringify(medicalStaff));
};

// Medical staff login
export const medicalLogin = async (username, password) => {
  const response = await axios.post(`${API_BASE_URL}/medical-auth/login`, {
    username,
    password
  });

  if (response.data.success) {
    setMedicalToken(response.data.data.token);
    setCurrentMedicalStaff(response.data.data.medicalStaff);
  }

  return response.data;
};

// Medical staff register
export const medicalRegister = async (username, password, organization, email) => {
  const response = await axios.post(`${API_BASE_URL}/medical-auth/register`, {
    username,
    password,
    organization,
    email
  });

  if (response.data.success) {
    setMedicalToken(response.data.data.token);
    setCurrentMedicalStaff(response.data.data.medicalStaff);
  }

  return response.data;
};

// Medical staff logout
export const medicalLogout = () => {
  removeMedicalToken();
  localStorage.removeItem('medical_staff');
};
