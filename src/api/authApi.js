import apiClient from './apiClient'; // make sure apiClient is axios or similar

const authApi = {
  // payload should be { name, surname, username, email, password }
  registerUser: (payload) => {
    return apiClient.post('/auth/register', payload); // send JSON
  },

  // Login user
  loginUser: (credentials) => {
    // credentials should be { username, password }
    return apiClient.post('/auth/login', credentials);
  },
};

export default authApi;
