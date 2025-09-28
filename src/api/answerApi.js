import apiClient from './apiClient';

const answerApi = {

  userAnswers: (data) => {
    return apiClient.post('/answer/addAnswer', data); 
  },
};

export default answerApi;

/*
{
  "question_id": 1,
  "user_id": 1,
  "answer": "A"
}
*/