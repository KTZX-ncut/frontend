import { defineStore } from 'pinia';
import { ref } from 'vue';
import { listDebugSimulationPapers } from '@/api/exam.js';
import { bindTypeAim, delbindType, getbindType, getCourseId } from '@/api/evaluationNew.ai数据测试版.js';
import { updateAim } from '@/api/evaluationNew.ai数据测试版.js';

const useItem = defineStore('itemai数据测试版', () => {

const testList = ref({ testPaper: [], practice: [] });
  const currentClassroom = ref('');
  const courseId = ref();
  const isShow = ref(false);
  const categoryId = ref();
  const objectiveId = ref('');
  const isItemShow = ref(false);
  const bindList = ref([]);

  const setCourseId = value => {
    courseId.value = value;
  };

  const setItemShow = value => {
    isItemShow.value = value;
  };
  const setShow = value => {
    isShow.value = value;
  };

  const setCategoryId = value => {
    categoryId.value = value;
  };

  const setObjectiveId = value => {
    objectiveId.value = value;
  };

  const fetchTest = async ({ classroomId }) => {
    currentClassroom.value = classroomId || '';
    testList.value = { testPaper: [], practice: [] };
    if (!classroomId) return;
    const papers = await listDebugSimulationPapers();
    testList.value.testPaper = papers
      .filter(paper => String(paper.classroomId) === String(classroomId))
      .map(paper => ({
        typeId: String(paper.id), itemName: paper.name, itemType: '考试',
        classroomId, courseId: courseId.value, source: 0
      }));
  };

  const fetchCourseId = async classroomId => {
    const { data } = await getCourseId(classroomId);
    courseId.value = data;
  };

  const fetchBind = async inputList => {
    const { code, msg } = await bindTypeAim(inputList);
    return { code, msg };
  };

  const fetchGetBind = async (courseId, size, current, categoryId, objectiveId) => {
    const { data } = await getbindType(courseId, size, current, categoryId, objectiveId, currentClassroom.value);
    bindList.value = data.records;
  };

  const fetchDelBind = async delList => {
    const data = await delbindType(delList, currentClassroom.value);
    return data;
  };

  return {
    fetchTest,
    testList,
    fetchCourseId,
    courseId,
    isShow,
    setShow,
    categoryId,
    setCategoryId,
    objectiveId,
    setObjectiveId,
    fetchBind,
    isItemShow,
    setItemShow,
    fetchGetBind,
    bindList,
    fetchDelBind,
    setCourseId
  };
});

export default useItem;
