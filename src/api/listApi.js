import apiClient from './apiClient';

const listApi = {
  createList: (data) => {
    return apiClient.post('/list/addList', data);
  },
  getLists: (userId) => {
    return apiClient.get(`/list/getListsByUser/${userId}`); 
  },
  deleteList: (listId) => {
    return apiClient.delete(`/list/deleteList/${listId}`);
  }
};

export default listApi;