import { defineStore } from 'pinia';
import {
  formatStudentReportGraphchartF,
  formatStudentReportGraphchartS,
  formatStudentReportGraphchartT
} from '../../assets/js/dynamicEvaluationPresets/StudentGraphPresets/Format';
import { getReportEvaluation } from '@/api/dynamic.ai数据测试版.js';
import { getAISimulationDetail, getAISimulationList } from '@/api/exam.js';

const useStudentReport = defineStore('StudentReportai数据测试版', {
  state: () => ({
    // 学生列表是否打开
    listVisible: false,
    // 图表是否打开
    chartVisible: false,

    //  该模块下所有组件数据
    charts: [
      { timelineData: [], options: [], response: [] || {}, indicators: [], xData: [], values: [] },
      {
        timelineData: [],
        options: [],
        response: [] || {},
        indicators: [],
        expected: [],
        expectdValue: []
      },
      { timelineData: [], options: [], response: [] || {}, indicators: [], xData: [], values: [] }
    ],
    courseList: [],
    studentlist: []
  }),
  // 此处用于定义异步请求函数与state状态管理
  actions: {
    setListVisible(payload) {
      this.listVisible = payload;
    },
    setChartVisible(payload) {
      this.chartVisible = payload;
    },
    setChart(
      index,
      timelineData = [],
      options = [],
      indicators = [],
      response = [],
      xData = [],
      values = []
    ) {
      if (index > 2) return;
      this.charts[index].response = response;
      this.charts[index].timelineData = timelineData;
      this.charts[index].options = options;
      this.charts[index].indicators = indicators;
      this.charts[index].xData = xData;
      (this.charts[index].expected = xData), (this.charts[index].expectdValue = values);
      this.charts[index].values = values;
    }, // 定义获取图表数据异步函数
    updateCharts() {
      // 获取数据后进行数据标准化
      formatStudentReportGraphchartF(
        this.charts[0].response,
        null,
        null,
        null,
        this.charts[0].xData,
        this.charts[0].values
      );

      formatStudentReportGraphchartS(
        null,
        this.charts[1].response,
        this.charts[1].options,
        this.charts[1].indicators,
        this.charts[1].expected,
        this.charts[1].expectdValue
      );

      formatStudentReportGraphchartT(
        this.charts[2].response,
        null,
        null,
        null,
        this.charts[2].xData,
        this.charts[2].values
      );
    },
    async fetchStuRepCourseList(courseId, classroomId) {
      return this.fetchSearchList(courseId, '', classroomId);
    },
    async fetchStuRepStudnetList(testId) {
      this.studentlist = [];
      try {
        const { data } = await getAISimulationDetail(testId);
        const scored = new Set((data?.scores || []).map(row => String(row.studentId)));
        this.studentlist = (data?.students || [])
          .filter(row => scored.has(String(row.userId)))
          .map(row => ({ ...row, stuNo: row.stuNo ?? row.stuno }));
        return { code: 200, msg: 'success' };
      } catch (error) {
        return { code: 500, msg: error?.message || '读取模拟学生失败' };
      }
    },
    async fetchSearchList(courseId, search, classroomId) {
      const rows = [];
      try {
        const size = 50;
        for (let page = 1; ; page++) {
          const { data } = await getAISimulationList({ page, size, keyword: search.trim(), status: 'graded' });
          if (!Array.isArray(data?.records)) throw new Error('模拟试卷列表格式有误');
          rows.push(...data.records);
          if (!data.records.length || rows.length >= Number(data.total)) break;
        }
        this.courseList = rows
          .filter(row => !classroomId || String(row.classroomId) === String(classroomId))
          .map(row => ({ ...row, testId: row.id, paperId: row.id, testName: row.name, paperName: row.name }));
        return { code: 200, msg: 'success' };
      } catch (error) {
        this.courseList = [];
        return { code: 500, msg: error?.message || '读取模拟试卷失败' };
      }
    },
    // 获取评价
    async fetchReportEvaluation(classroomId, stuId, courseId, paperId) {
      const { code, msg, data } = await getReportEvaluation(classroomId, stuId, courseId, paperId);
      if (code === 200 && msg === 'success') {
        this.charts[0].response = data.keyword;
        this.charts[1].response = data.ability;
        this.charts[1].expected = data.classAbility;
        this.charts[2].response = data.kwa;
      }
      return { code, msg };
    }
  }
});

export default useStudentReport;
