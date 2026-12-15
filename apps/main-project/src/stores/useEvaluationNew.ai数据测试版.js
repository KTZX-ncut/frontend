import { defineStore } from 'pinia';
import { ref } from 'vue';
import { addType, delType, fuzzyType, getType } from '@/api/evaluationNew.ai数据测试版.js';
import { updateType } from '@/api/evaluationNew.ai数据测试版.js';

const useEvaluationNew = defineStore('evaluationNewai数据测试版', () => {
  const typeList = ref([]);

  const fetchType = async ({ courseId, current, size }) => {
    const { data, code, msg } = await getType(courseId, current, size);
    if (code === 200 && msg === 'success') {
      const exam = data.records.find(item => item.categoryName?.trim() === '考试')
        ?? data.records.find(item => item.categoryName?.trim() === '期末考试');
      typeList.value = exam ? [{ ...exam, categoryName: '考试', percent: 1 }] : [];
    }
  };

  const fetchAddType = async ({ courseId, categoryName, categoryDescription, score, percent }) => {
    const data = await addType(courseId, categoryName, categoryDescription, score, percent);
    return data;
  };

  const fetchDelList = async ({ idList }) => {
    const data = await delType(idList);
    return data;
  };

  const fuzzyQuery = async payload => {
    const { data } = await fuzzyType(payload);
    typeList.value = data.records;
  };

  const fetchUpdateType = async payload => {
    const data = await updateType(payload);
    return data;
  };

  return {
    typeList,
    fetchType,
    fetchAddType,
    fetchDelList,
    fuzzyQuery,
    fetchUpdateType
  };
});

export default useEvaluationNew;
