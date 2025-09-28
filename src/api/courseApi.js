import apiClient from './apiClient';

const courseApi = {
  getCoursesByDegreeId: (degreeId) => {
    return apiClient.get(`/course/getCoursesByDegreeId/${degreeId}`);
  },
};

export default courseApi;
