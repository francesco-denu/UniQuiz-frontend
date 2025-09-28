import apiClient from './apiClient';

const feedbackApi = {

  addFeedback: (data) => {
    return apiClient.post('/feedback/addFeedback', data); 
  },
};

export default feedbackApi;