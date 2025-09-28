import axios from 'axios';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Automatically switch between web and mobile URLs
const baseURL =
  Platform.OS === 'web'
    ? 'http://localhost:8080/api' // Web simulation
    : 'http://192.168.1.56:8080/api'; // Replace with your computer's local IP for devices/emulators

const apiClient = axios.create({
  baseURL,
  timeout: 5000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add JWT token automatically to all requests if available
apiClient.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('jwtToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (err) {
      console.warn('Error fetching token from storage:', err);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default apiClient;
