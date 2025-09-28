import apiClient from './apiClient';

const questionApi = {
  getRandomQuestion: (courseId) => {
    return apiClient.get(`/question/course/${courseId}/random`);
  },
  getMistakenQuestions: (courseId, userId) => {
    return apiClient.get(`/question/mistaken/${courseId}/${userId}`);
  },
  getUnseenQuestions: (courseId, userId) => {
    return apiClient.get(`/question/unseen/${courseId}/${userId}`);
  },
};

export default questionApi;

