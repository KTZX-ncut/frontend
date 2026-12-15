<template>
  <div v-loading="generating" class="container">
    <div class="titel" style="font-weight: bold; padding: 10px 0">画像数据管理</div>
    <el-header
      style="
        height: auto;
        padding: 30px 10px;
        width: 100%;
        display: flex;
        justify-content: flex-end;
        border-top: 2px solid #27a5ff;
      "
    >
      <div class="button">
        <el-button
          class="custom-nav-button custom-nav-button-info"
          type="primary"
          @click="handleUpload"
          v-blur-on-click
        >
          <el-icon><Top /></el-icon>
          上传数据</el-button
        >
        <el-button
          class="custom-nav-button custom-nav-button-delete"
          type="primary"
          @click="handleDelete"
          v-blur-on-click
        >
          <el-icon><DeleteFilled /></el-icon>
          删除数据</el-button
        >
        <el-button
          class="custom-nav-button custom-nav-button-success"
          type="primary"
          @click="handleGenerate"
          v-blur-on-click
        >
          <el-icon><SwitchButton /></el-icon>
          生成画像</el-button
        >
      </div>
    </el-header>

    <div class="dragwrapper">
      <el-table
        ref="table"
        row-key="id"
        class="elTable custom-table"
        :data="portraitStore.testLists"
        :border="true"
        style="width: 100%"
        :header-cell-style="{ textAlign: 'center' }"
        :cell-style="{ textAlign: 'center' }"
        @select-all="handleSelectionChange"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" />
        <el-table-column label="序号" width="100%">
          <template #default="scope">{{
            portraitStore.testLists.findIndex(item => item.testId === scope.row.testId) + 1
          }}</template>
        </el-table-column>
        <el-table-column prop="testName" label="名称" />
        <el-table-column prop="operation" label="操作(拖拽改变顺序)">
          <template #default="scope">
            <el-button @click="handleSingleClick(scope)" type="primary">查看</el-button>
          </template>
        </el-table-column>
      </el-table>

      <GraphChart :store="portraitStore">
        <template #title>模拟作答学生名单</template>
        <template #GraphItem>
          <List
            @close="handleClose"
            :titleList="titleList"
            :listData="portraitStore.submitTestsLists"
          />
        </template>
      </GraphChart>
    </div>
    <DynamicStudentList
      :studentListTitle="titles"
      :studentList="portraitStore.testInfo"
      :store="portraitStore"
      :isDefault="false"
      :handleSelectAll="handleSelectionTestChange"
      :handleSelectionChange="handleSelectionTestChange"
    >
      <template #title>模拟试卷总览</template>
      <template #footer>
        <div style="position: absolute; left: 50%; bottom: 5%; transform: translate(-50%, -50%)">
          <el-button type="primary" @click="handleBack">返回</el-button>
          <el-button type="success" @click="handleConfirm">确认</el-button>
        </div>
      </template>
    </DynamicStudentList>
    <el-dialog v-model="studentDialog" title="选择生成画像的学生" width="540px">
      <el-select v-model="studentIds" multiple filterable clearable collapse-tags
        placeholder="按姓名或学号搜索" style="width: 100%">
        <el-option v-for="student in students" :key="String(student.userId)"
          :value="String(student.userId)"
          :label="[student.userName, student.stuNo ?? student.stuno].filter(Boolean).join(' · ')" />
      </el-select>
      <template #footer>
        <el-button @click="studentDialog = false">返回</el-button>
        <el-button type="success" :disabled="!studentIds.length" :loading="generating"
          @click="generatePortrait">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { DeleteFilled, SwitchButton, Top } from '@element-plus/icons-vue';
import Sortable from 'sortablejs';
import DynamicStudentList from '@/components/dynamicEvaluation/PublicCpns/DynamicStudentList.ai数据测试版.vue';
import List from '@/components/dynamicEvaluation/PublicCpns/List.ai数据测试版.vue';
import GraphChart from '@/components/dynamicEvaluation/PublicCpns/GraphChart.ai数据测试版.vue';
import { getAISimulationDetail, getAISimulationList } from '@/api/exam.js';
import request from '@/utils/request.ai数据测试版.js';
import usePortrait from '@/stores/dynamicEvaluation/portraitStore.ai数据测试版.js';
import parseJWT from '@/utils/parseJWT.js';
import { getCourseId } from '@/utils/searchCourseId.ai数据测试版.js';

const portraitStore = ref({
  testLists: [], testInfo: [], submitTestsLists: [],
  chartVisible: false, listVisible: false,
  setChartVisible(value) { this.chartVisible = value; },
  setListVisible(value) { this.listVisible = value; }
}).value;
const titles = [{ prop: 'testName', label: '考试名称' }];
const titleList = [
  { prop: 'userName', label: '姓名' },
  { prop: 'stuNo', label: '学号' },
  { prop: 'obsName', label: '专业' }
];
const taskStore = usePortrait();
const table = ref(null);
const generating = ref(false);
const selectionData = ref([]);
const selectTests = ref([]);
const simulationPapers = ref([]);
const studentDialog = ref(false);
const students = ref([]);
const studentIds = ref([]);
const selectedPaperIds = ref([]);
const classroomId = String(parseJWT(sessionStorage.getItem('token')).obsid);
const storageKey = 'debug-portrait-papers:' + classroomId;
let sortable;

function saveList() {
  localStorage.setItem(storageKey, JSON.stringify(portraitStore.testLists.map(row => row.id)));
}

async function loadPapers() {
  const papers = [];
  const size = 50;
  for (let page = 1; ; page++) {
    const { data } = await getAISimulationList({ page, size });
    if (!Array.isArray(data?.records)) throw new Error('模拟试卷列表格式有误');
    papers.push(...data.records.map(row => ({
      ...row, id: String(row.id), testId: String(row.id), testName: row.name
    })));
    if (!data.records.length || papers.length >= Number(data.total)) break;
  }
  simulationPapers.value = papers;
}

async function handleUpload() {
  generating.value = true;
  try {
    await loadPapers();
    const currentIds = new Set(portraitStore.testLists.map(row => row.id));
    portraitStore.testInfo = simulationPapers.value.filter(row => !currentIds.has(row.id));
    selectTests.value = [];
    portraitStore.setListVisible(true);
  } catch (error) {
    ElMessage.error(error?.message || '读取模拟试卷失败');
  } finally {
    generating.value = false;
  }
}

function handleSelectionTestChange(selection) { selectTests.value = selection; }
function handleSelectionChange(selection) { selectionData.value = selection; }
function handleBack() { portraitStore.setListVisible(false); }
function handleClose() { portraitStore.submitTestsLists = []; }

function handleConfirm() {
  if (!selectTests.value.length) return ElMessage.warning('请先选择模拟试卷');
  portraitStore.testLists.push(...selectTests.value);
  saveList();
  handleBack();
}

async function handleDelete() {
  const ids = new Set(selectionData.value.map(row => row.id));
  if (!ids.size) return ElMessage.warning('请先选择要移除的模拟试卷');
  try {
    await ElMessageBox.confirm('从画像数据管理移除所选试卷？模拟作答会保留。', '删除数据');
  } catch {
    return;
  }
  portraitStore.testLists = portraitStore.testLists.filter(row => !ids.has(row.id));
  saveList();
}

async function handleSingleClick({ row }) {
  try {
    const { data } = await getAISimulationDetail(row.id);
    portraitStore.submitTestsLists = (data?.students || []).map(student => ({
      ...student, stuNo: student.stuNo ?? student.stuno
    }));
    portraitStore.setChartVisible(true);
  } catch (error) {
    ElMessage.error(error?.message || '读取模拟学生名单失败');
  }
}

async function handleGenerate() {
  const checked = new Set(selectionData.value.map(row => row.id));
  const papers = portraitStore.testLists.filter(row => checked.has(row.id));
  if (!papers.length) return ElMessage.warning('请先选择参与评价的模拟试卷');
  if (papers.some(row => row.status !== 'graded')) return ElMessage.warning('请先完成所选试卷的判卷');
  generating.value = true;
  try {
    const details = await Promise.all(papers.map(row => getAISimulationDetail(row.id)));
    const roster = new Map();
    for (const { data } of details) {
      const scored = new Set((data.scores || []).map(row => String(row.studentId)));
      for (const student of data.students || []) {
        if (scored.has(String(student.userId))) roster.set(String(student.userId), student);
      }
    }
    if (!roster.size) return ElMessage.warning('所选试卷没有已评分的模拟作答');
    students.value = [...roster.values()];
    studentIds.value = [...roster.keys()];
    selectedPaperIds.value = papers.map(row => row.id);
    studentDialog.value = true;
  } catch (error) {
    ElMessage.error(error?.message || '读取模拟学生失败');
  } finally {
    generating.value = false;
  }
}

async function generatePortrait() {
  generating.value = true;
  try {
    const course = await getCourseId(classroomId);
    if (!course.data) throw new Error('无法获取当前课堂对应的课程');
    const result = await request.evaluation.post('/dynamic/portrait/calculate', {
      courseId: course.data, classroomId, simulationOnly: true,
      stuIdList: studentIds.value, paperIdList: selectedPaperIds.value
    });
    if (!result?.data) throw new Error('提交画像计算失败');
    taskStore.setTaskId(result.data);
    studentDialog.value = false;
    ElMessage.success('已提交模拟画像计算');
  } catch (error) {
    ElMessage.error(error?.message || '提交画像计算失败');
  } finally {
    generating.value = false;
  }
}

onMounted(async () => {
  generating.value = true;
  try {
    await loadPapers();
    const saved = localStorage.getItem(storageKey);
    const byId = new Map(simulationPapers.value.map(row => [row.id, row]));
    portraitStore.testLists = saved === null
      ? simulationPapers.value.slice()
      : JSON.parse(saved).map(id => byId.get(id)).filter(Boolean);
    await nextTick();
    const body = table.value?.$el.querySelector('.el-table__body-wrapper tbody');
    if (!body) return;
    sortable = Sortable.create(body, {
      animation: 150,
      ghostClass: 'sortable-ghost',
      onEnd({ oldIndex, newIndex, item, from }) {
        if (oldIndex === newIndex) return;
        item.remove();
        from.insertBefore(item, from.children[oldIndex] || null);
        const reordered = portraitStore.testLists.slice();
        const [row] = reordered.splice(oldIndex, 1);
        reordered.splice(newIndex, 0, row);
        portraitStore.testLists = reordered;
        saveList();
      }
    });
  } catch (error) {
    ElMessage.error(error?.message || '读取模拟试卷失败');
  } finally {
    generating.value = false;
  }
});
onBeforeUnmount(() => sortable?.destroy());
</script>



<style lang="less" scoped>
.container {
  height: 92vh;
  display: flex;
  flex-direction: column;
  overflow: auto;

  /* 整个滚动条 */
  .container::-webkit-scrollbar {
    display: none !important;
    width: 8px; /* 垂直滚动条宽度 */
    height: 8px; /* 水平滚动条高度 */
  }

  /* 滚动条轨道（背景） */
  .container::-webkit-scrollbar-track {
    background: transparent !important;
    border-radius: 4px;
  }

  /* 滚动条滑块 */
  .container::-webkit-scrollbar-thumb {
    display: none !important;
    background-color: #888;
    border-radius: 4px;
    border: 2px solid transparent;
    background-clip: content-box;
  }
  .title {
    display: flex;
    height: 15vh;
    flex-direction: row;
    flex-shrink: 0;
    .item {
      flex: 1;
    }
  }
}
</style>
