import apiClient from './apiClient';

const listquestionApi = {
  addQuestionToList: (data) => {
    return apiClient.post('/listquestion/addQuestionToList', data);
  },
  getQuestionsByList: (listId) => {
    return apiClient.get(`listquestion/getQuestionsByList/${listId}`);
  }
};

export default listquestionApi;
