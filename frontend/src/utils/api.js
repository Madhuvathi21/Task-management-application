// Determine API Base URL dynamically:
// If accessed directly on unified port (e.g. localhost:5000), use relative '/api'
// If accessed on Vite dev server (localhost:3000), use 'http://localhost:5000/api' or proxy
const getBaseUrl = () => {
  if (typeof window !== 'undefined') {
    if (window.location.port === '3000') {
      return 'http://localhost:5000/api';
    }
    return '/api';
  }
  return 'http://localhost:5000/api';
};

const BASE_URL = getBaseUrl();

const getHeaders = () => {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

const handleResponse = async (response) => {
  if (!response.ok) {
    let errorMessage = 'An error occurred';
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorMessage;
    } catch (e) {
      // response might not be JSON
    }
    
    // If unauthorized, clear token
    if (response.status === 401) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('auth_change'));
    }
    
    throw new Error(errorMessage);
  }
  
  if (response.status === 204) {
    return null;
  }
  
  return response.json();
};

export const api = {
  get: async (endpoint) => {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'GET',
      headers: getHeaders(),
    });
    return handleResponse(response);
  },
  
  post: async (endpoint, data) => {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
  
  put: async (endpoint, data) => {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
    return handleResponse(response);
  },
  
  delete: async (endpoint) => {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'DELETE',
      headers: getHeaders(),
    });
    return handleResponse(response);
  },
  
  logout: async () => {
    try {
      await fetch(`${BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: getHeaders(),
      });
    } catch (e) {
      // ignore network errors on logout
    } finally {
      api.removeToken();
    }
  },

  setToken: (token) => {
    localStorage.setItem('token', token);
    window.dispatchEvent(new Event('auth_change'));
  },
  
  removeToken: () => {
    localStorage.removeItem('token');
    try {
      sessionStorage.clear();
    } catch (e) {
      // ignore
    }
    window.dispatchEvent(new Event('auth_change'));
  },
  
  getToken: () => {
    return localStorage.getItem('token');
  }
};
