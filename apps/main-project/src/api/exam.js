import request from '../utils/request.js'

/** 获取当前用户的课程ID */
export const getCourseId = () => request.exam.get('/exam/meta/courseId')

export const getKwaList = (courseId) => request.exam.get('/exam/questiongen/kwa', { params: courseId ? { courseId } : {} })
export const generateQuestions = (data) => request.exam.post('/exam/questiongen/generate', data)
export const getGenerateProgress = (taskId) => request.exam.get('/exam/questiongen/generate/progress', { params: { taskId } })
export const getQuestionGenPage = (params = {}) => request.exam.get('/exam/questiongen/page', { params })
export const deleteQuestions = (data) => request.exam.post('/exam/questiongen/delete', data)
export const autoGeneratePaper = (data) => request.exam.post('/exam/paper/autoGenerate', data)
export const manualGeneratePaper = (data) => request.exam.post('/exam/paper/manualGenerate', data)
export const getPaperList = () => request.exam.get('/exam/paper/list')
export const getPaperQuestions = (paperId) => request.exam.get('/exam/paper/questions', { params: { paperId } })
export const publishPaper = (paperId, classroomId) => request.exam.post('/exam/paper/publish', null, { params: { paperId, classroomId } })
export const deletePaper = (paperId) => request.exam.post('/exam/paper/delete', null, { params: { paperId } })
export const simulateScores = (data) => request.exam.post('/exam/scoresim/simulate', data)
export const getSimResult = (params = {}) => request.exam.get('/exam/scoresim/result', { params })
export const aiJudge = (data = {}) => request.exam.post('/exam/question/aiJudge', data)
export const aiAnswer = (data = {}) => request.exam.post('/exam/question/aiAnswer', data)
export const questionGenTest = (data = {}) => request.exam.post('/exam/questionGenTest/generate', data)
/** 获取 Token 当前课堂的真实学生名单 */
export const getAIAnswerStudents = () => request.exam.get('/exam/question/students')

/** AI 模拟试卷记录：由后端持久保存题目、学生作答与评分 */
export function importAISimulationDataset(file) {
  const form = new FormData()
  form.append('file', file)
  return request.exam.post('/exam/ai-simulations/dataset-import', form)
}
export const exportAISimulationDataset = (ids) => request.exam.post('/exam/ai-simulations/dataset-export', ids, { responseType: 'blob' })
export const getAISimulationList = (params = {}) => request.exam.get('/exam/ai-simulations', { params })
export async function listDebugSimulationPapers(status = 'graded') {
  const papers = [];
  const size = 50;
  for (let page = 1; ; page++) {
    const { data } = await getAISimulationList({ page, size, status });
    if (!Array.isArray(data?.records)) throw new Error('模拟试卷列表格式有误');
    papers.push(...data.records);
    if (!data.records.length || papers.length >= Number(data.total)) return papers;
  }
}
export const createAISimulation = (data) => request.exam.post('/exam/ai-simulations', data)
export const getAISimulationDetail = (id) => request.exam.get(`/exam/ai-simulations/${encodeURIComponent(id)}`)
export const runAISimulation = (id, action, studentIds) => request.exam.post(`/exam/ai-simulations/${encodeURIComponent(id)}/${action}`, studentIds)
export const saveAISimulationQuestions = (id, data) => request.exam.put(`/exam/ai-simulations/${encodeURIComponent(id)}/questions`, data)
export const deleteAISimulation = (id) => request.exam.delete(`/exam/ai-simulations/${encodeURIComponent(id)}`)
