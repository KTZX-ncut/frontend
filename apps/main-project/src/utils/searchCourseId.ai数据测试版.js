import request from '@/utils/request.ai数据测试版.js';
export const getCourseId = classroomId => {
  return request.evaluation.get('/dynamic/portrait/getCourseId?classroomId=' + classroomId);
};
