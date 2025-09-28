import apiClient from './apiClient';

const degreeApi = {
  getDegrees: () => apiClient.get('/degree/getDegrees'),
};

export default degreeApi;
