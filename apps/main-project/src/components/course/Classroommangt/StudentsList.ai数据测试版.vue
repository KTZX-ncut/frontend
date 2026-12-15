<template>
  <Header title="学生名单" style="text-align: center; border-bottom: 2px solid #27a5ff" />
  <div class="container">
    <el-header
      style="height: auto; padding: 30px 0px; width: 100%; display: flex; justify-content: flex-end"
    >
      <div class="button">
        <el-button
          class="custom-nav-button custom-nav-button-info"
          type="primary"
          @click="exportData"
          v-blur-on-click
        >
          <el-icon><Plus /></el-icon>
          导出到Excel文件</el-button
        >
        <el-button
          class="custom-nav-button custom-nav-button-info"
          type="primary"
          @click="handleInsert"
          v-blur-on-click
        >
          <el-icon><Plus /></el-icon>
          选择学生</el-button
        >
        <el-button
          v-if="MainStore.selectedRoute !== '/homes/courseteacherhome/sizheng/portraitList'"
          class="custom-nav-button custom-nav-button-info"
          type="primary"
          @click="handleUpload"
          v-blur-on-click
        >
          <el-icon><Upload /></el-icon>
          导入Excel文件</el-button
        >
        <el-button
          class="custom-nav-button custom-nav-button-delete"
          type="danger"
          @click="handleDelete"
          v-blur-on-click
        >
          <el-icon><DeleteFilled /></el-icon>
          删除选中学生</el-button
        >
        <el-button
          class="custom-nav-button custom-nav-button-delete"
          type="primary"
          @click="handleDelAll"
          color="#800000"
          v-blur-on-click
        >
          <el-icon><DeleteFilled /></el-icon>
          删除全部学生</el-button
        >
        <el-button
          class="custom-nav-button custom-nav-button-success"
          type="success"
          v-if="roleName === '任课教师'"
          @click="handleCreateReport"
          v-blur-on-click
        >
          <el-icon><SwitchButton /></el-icon>
          生成画像</el-button
        >
      </div>
    </el-header>
    <!-- 列表开始 -->
    <div class="list">
      <el-table
        class="custom-table"
        :data="pagedData"
        :border="true"
        style="width: 100%"
        :header-cell-style="{ textAlign: 'center' }"
        :cell-style="{ textAlign: 'center' }"
        @select-all="handleSelectAll"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" />
        <el-table-column label="序号" width="100%">
          <template #default="scope">{{
            tableData.findIndex(item => item.id === scope.row.id) + 1
          }}</template>
        </el-table-column>

        <el-table-column prop="loginname" label="登录名称" />
        <el-table-column prop="userName" label="姓名" />
        <el-table-column prop="obsName" :label="unitName" />
        <template
          v-if="MainStore.selectedRoute === '/homes/courseteacherhome/sizheng/portraitList'"
        >
          <el-table-column label="参与评价(思政价值)">
            <template #default="scope">
              <el-switch
                @change="value => handleChange(value, scope, 2)"
                :active-value="1"
                :inactive-value="0"
                size="large"
                v-model="
                  tableData[tableData.findIndex(item => item.id === scope.row.id)].ideologyState
                "
              />
            </template>
          </el-table-column>
        </template>
        <template v-else>
          <el-table-column
            v-if="route.name !== 'attainmentGraphListai数据测试版'"
            label="参与评价(形成性)"
          >
            <template #default="scope">
              <el-switch
                @change="value => handleChange(value, scope, 0)"
                :active-value="1"
                :inactive-value="0"
                size="large"
                v-model="
                  tableData[tableData.findIndex(item => item.id === scope.row.id)].dynamicState
                "
              />
            </template>
          </el-table-column>
          <el-table-column
            v-if="route.name !== 'GraphListai数据测试版'"
            label="参与评价(达成性)"
          >
            <template #default="scope">
              <el-switch
                :active-value="1"
                :inactive-value="0"
                @change="value => handleChange(value, scope, 1)"
                size="large"
                v-model="tableData[scope.$index].reachState"
              />
            </template>
          </el-table-column>
        </template>
      </el-table>
      <!-- 分页器 -->
      <el-footer
        style="display: flex; justify-content: center; align-items: center; padding-bottom: 15px"
      >
        <el-pagination
          style="margin-top: 20px; text-align: center"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
          :current-page="currentPage"
          :page-sizes="[10, 20, 30, 40]"
          :page-size="pageSize"
          layout="total, sizes, prev, pager, next, jumper"
          :total="total"
        >
        </el-pagination>
      </el-footer>
      <!-- 分页器结束 -->
    </div>
    <!-- 列表结束 -->

    <!-- 导入学生信息开始 -->
    <el-dialog
      :destroy-on-close="true"
      :show-close="false"
      :close-on-click-modal="false"
      style="width: 20vw; padding-top: 0"
      v-model="importdialogViaible"
    >
      <h2 style="margin-top: 0">导入Excel文件</h2>
      <el-upload
        class="upload-demo"
        ref="uploadRef"
        auto-upload="false"
        show-file-list="false"
        :before-upload="beforeUpload"
        style="margin-bottom: 20px"
      >
        <!-- 使用输入框作为上传的触发器 -->
        <el-input
          slot="trigger"
          v-model="fileName"
          placeholder="未选择文件"
          readonly
          style="cursor: pointer; text-align: center"
        ></el-input>
      </el-upload>

      <div style="text-align: center; margin-bottom: 20px">
        <!-- 添加内联样式 -->
        <!-- 下载链接 -->
        <a href="/file/任课教师-导入学生名单模板.xlsx" download>点击下载模板文件</a>
      </div>

      <div>
        <!-- 添加内联样式 -->
        <!-- 上传按钮 -->
        <el-button style="margin-right: 10px" @click="closeimportdialogViable">关闭</el-button>
        <!-- 添加内联样式 -->
        <el-button type="success" @click="submitUpload">上传</el-button>
      </div>
    </el-dialog>
    <!-- 导入学生结束 -->

    <!-- 插入学生开始 -->
    <el-dialog
      :destroy-on-close="true"
      :show-close="false"
      :close-on-click-modal="false"
      style="padding-top: 0"
      v-model="insertStudentVisible"
    >
      <InsertStudent :parse-Token="parseToken" @close-tab="handleCloseTab" />
    </el-dialog>
    <!-- 插入学生结束 -->

    <!-- 生成学生报告开始 -->

    <el-dialog
      :destroy-on-close="true"
      :show-close="true"
      :close-on-click-modal="true"
      style="width: 50vw; padding-top: 0; height: 78vh"
      @close="handleBack"
      :before-close="closeReport"
      v-model="createReport"
    >
      <div style="height: 100%" v-loading="creating">
        <div class="wrapper">
          <template v-if="isFormative">
            <h2 style="margin-top: 0">生成形成性画像</h2>
            <el-form label-position="top">
              <el-form-item label="参与计算的模拟试卷">
                <el-select v-model="paperIds" multiple filterable clearable collapse-tags
                  :loading="loadingPapers" :disabled="creating" placeholder="选择试卷" style="width: 100%">
                  <el-option v-for="paper in papers" :key="String(paper.paperId)"
                    :value="String(paper.paperId)" :label="paper.testName || paper.paperName" />
                </el-select>
              </el-form-item>
              <el-form-item label="参与计算的学生">
                <el-select v-model="stuIdList" multiple filterable clearable collapse-tags
                  :disabled="creating" placeholder="按姓名或学号搜索" style="width: 100%">
                  <el-option v-for="student in tableData" :key="String(student.userId)"
                    :value="String(student.userId)" :label="[student.userName, student.stuno].filter(Boolean).join(' · ')" />
                </el-select>
              </el-form-item>
            </el-form>
            <el-alert v-if="paperError" :title="paperError" type="warning" :closable="false" />
            <p>本次选中 {{ paperIds.length }} 份试卷、{{ stuIdList.length }} 名学生。课堂画像按本次选中的范围重算。</p>
            <el-button :disabled="creating" @click="handleBack">返回</el-button>
            <el-button type="primary" :loading="creating"
              :disabled="loadingPapers || !paperIds.length || !stuIdList.length"
              @click="handleConfirm">生成画像</el-button>
          </template>
          <template v-else>
          <h2 style="margin-top: 0">学生列表</h2>
          <div
            style="
              display: flex;
              width: 80%;
              justify-content: space-around;
              margin: 0 auto;
              margin-bottom: 15px;
            "
          >
            <template
              v-if="MainStore.selectedRoute === '/homes/courseteacherhome/sizheng/portraitList'"
            >
              <el-button type="success" @click="handleIdealogy">思政价值</el-button>
            </template>
            <template v-else>
              <el-button
                v-if="route.name !== 'attainmentGraphListai数据测试版'"
                type="success"
                @click="handleDynamic"
                >形成性评价</el-button
              >
              <el-button
                v-if="route.name !== 'GraphListai数据测试版'"
                type="success"
                @click="handleEnd"
                >达成性评价</el-button
              >
            </template>
          </div>
          <List :titleList="titleList" :listData="attendList" />
          <el-button type="primary" @click="handleBack">返回</el-button>
          <el-popconfirm @confirm="handleConfirm" title="您确定选择以上学生生成评价吗？">
            <template #reference>
              <el-button type="success">确认</el-button>
            </template>
          </el-popconfirm>
          </template>
        </div>
      </div>
    </el-dialog>

    <!-- 生成学生报告结束 -->
  </div>
</template>

<script setup>
 defineOptions({ name: 'StudentsListai数据测试版' });
import { useRoute } from 'vue-router';
import useMain from '@/stores/useMain.js';
import usePortrait from '@/stores/dynamicEvaluation/portraitStore.ai数据测试版.js';
import request from '@/utils/request.ai数据测试版.js';
import Header from '@/views/page/components/header/index.ai数据测试版.vue';
import List from '@/components/dynamicEvaluation/PublicCpns/List.ai数据测试版.vue';
import { storeToRefs } from 'pinia';
import useTeacherInClass from '@/stores/useTeacherInClass.ai数据测试版.js';
import parseJWT from '../../../utils/parseJWT';
import InsertStudent from '@/components/course/Classroommangt/StudentsListCpns/InsertStudent.ai数据测试版.vue';
import { listDebugSimulationPapers } from '@/api/exam.js';
import { getSimulationStudentIds } from '@/api/dynamic.ai数据测试版.js';
import simulationRequest from '@/utils/request.ai数据测试版.js';
import { ElMessage, ElMessageBox } from 'element-plus';
import { getCourseId } from '@/utils/searchCourseId.ai数据测试版.js';
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { exportTableToCSV } from '../../../utils/exportTableToCSV';
import useTeacherStuGra from '@/stores/dynamicEvaluation/TeacherStuGraStore.ai数据测试版.js';
import useLabel from '@/stores/useLabel.ai数据测试版.ts';
import useIdealogyNew from '@/stores/idealogyNewStore.ai数据测试版.ts';

/* ********************变量定义******************** */
const unitName = ref('默认专业');

const selectedData = ref([]);

const resetList = ref(new Map());

const classroomId = ref('');

const courseId = ref('');

const attendList = ref([]);

const stuIdList = ref([]);

const roleName = JSON.parse(sessionStorage.getItem('users')).rolename;

const creating = ref(false);

const TeacherStuGraStore = useTeacherStuGra();

const portraitStore = usePortrait();

const MainStore = useMain();
const route = useRoute();

const { fetchExternalAssessmenCalc } = useLabel();

// 思政价值
const idealogyNewStore = useIdealogyNew();
const { fetchStudentState, fetchCalc } = idealogyNewStore;

const titleList = [
  { prop: 'stuno', label: '学号' },
  { prop: 'userName', label: '姓名' },
  { prop: 'obsName', label: '专业' }
];

const createReport = ref(false);

const isFormative = computed(() => route.name === 'GraphListai数据测试版');
const papers = ref([]);
const paperIds = ref([]);
const loadingPapers = ref(false);
const paperError = ref('');

const handleCreateReport = async () => {
  createReport.value = true;
  if (!isFormative.value) return;

  const selected = selectedData.value.length
    ? selectedData.value
    : tableData.value.filter(student => student.dynamicState);
  stuIdList.value = [...new Set(selected.map(student => String(student.userId)))];
  paperIds.value = [];
  papers.value = [];
  paperError.value = '';
  loadingPapers.value = true;
  const currentClassroom = classroomId.value;
  try {
    const data = await listDebugSimulationPapers();
    if (currentClassroom !== classroomId.value) return;
    papers.value = data.filter(paper => String(paper.classroomId) === String(currentClassroom))
      .map(paper => ({ ...paper, paperId: String(paper.id), testName: paper.name }));
    if (!papers.value.length) paperError.value = '当前课堂暂无已判卷的模拟试卷';
  } catch (error) {
    paperError.value = error.message || '试卷加载失败';
  } finally {
    loadingPapers.value = false;
  }
};

const closeReport = done => {
  if (!creating.value && !loadingPapers.value) done();
};

const handleDynamic = () => {
  attendList.value = tableData.value.filter(item => {
    stuIdList.value.push(item.userId);
    return item.dynamicState;
  });
};

const handleEnd = () => {
  attendList.value = tableData.value.filter(item => item.reachState);
  console.log(attendList.value);
};

const handleIdealogy = () => {
  attendList.value = tableData.value.filter(item => item.ideologyState);
};

const handleBack = () => {
  createReport.value = false;
  attendList.value = [];
};

/* 
flag == 0:形成性
flag == 1:达成性
flag == 2:思政价值
*/
const handleChange = async (value, scope, flag) => {
  console.log(scope);
  console.log(scope.row.reachState);
  console.log(scope.row.id);
  // TODO:在此处将选择退出评价的学生id插入到一个数组中，评价后统一更改状态

  if (flag === 2) {
    resetList.value.set(scope.row.id, {
      classroomStudentId: scope.row.id,
      ideologyState: scope.row.ideologyState
    });
    return;
  }

  if (flag === 1) {
    resetList.value.set(scope.row.id, {
      classroomStudentId: scope.row.id,
      reachState: scope.row.reachState
    });
    return;
  }

  resetList.value.set(scope.row.id, {
    classroomStudentId: scope.row.id,
    dynamicState: scope.row.dynamicState
  });
  // const { code, msg, data } = await TeacherInClassStore.putAttendEvaluation(
  //   scope.row.id,
  //   scope.row.dynamicState
  // );
  // if (!(code === 200 && msg === 'success' && data)) {
  //   ElMessage({
  //     type: 'error',
  //     message: msg
  //   });
  // }
  // if (flag === 0) {
  //   tableData.value[scope.$index].attendDynamic = value;
  // } else if (flag === 1) {
  //   tableData.value[scope.$index].attendEnd = value;
  // }
};

const handleConfirm = async () => {
  if (creating.value || (isFormative.value &&
      (loadingPapers.value || !paperIds.value.length || !stuIdList.value.length))) return;
  creating.value = true;

  // 思政价值
  if (MainStore.selectedRoute === '/homes/courseteacherhome/sizheng/portraitList') {
    if (resetList.value.size > 0) {
      await fetchStudentState(Array.from(resetList.value.values()));
    }
    const { code, msg } = await fetchCalc(classroomId.value);
    if (code === 200) {
      ElMessage.success('评价成功');
    } else {
      ElMessage.error(msg);
    }
    handleBack();
    creating.value = false;
    return;
  }

  // 达成性评价
  if (route.name !== 'GraphListai数据测试版') {
    const { code, msg } = await fetchExternalAssessmenCalc(classroomId.value);
    if (code === 200) {
      ElMessage.success('评价成功');
    } else {
      ElMessage.error(msg);
    }

    handleBack();
    creating.value = false;
    return;
  }

  try {
    const { code, msg, data } = await simulationRequest.evaluation.post('/dynamic/portrait/calculate', {
      courseId: courseId.value, classroomId: classroomId.value, simulationOnly: true,
      stuIdList: stuIdList.value, paperIdList: paperIds.value
    });
    if (code !== 200 || !data) throw new Error(msg || '提交形成性画像任务失败');
    portraitStore.setTaskId(data);
    handleBack();
    ElMessage.success('已提交形成性画像计算');
  } catch (error) {
    ElMessage.error(error.message || '提交形成性画像任务失败');
  } finally {
    creating.value = false;
  }
};

const handleSelectAll = selection => {
  selectedData.value = selection;
};

const handleSelectionChange = selection => {
  selectedData.value = selection;
};

const insertStudentVisible = ref(false);

const handleInsert = () => {
  insertStudentVisible.value = true;
};

const handleCloseTab = value => {
  insertStudentVisible.value = value;
};

const currentPage = ref(1);

const pageSize = ref(10);

const total = ref(0);

const filteredData = ref([]);
/* ********************变量定义******************** */

/* ********************文件上传逻辑******************** */
const fileToUpload = ref(null); // 要上传的文件对象

const importdialogViaible = ref(false);

const fileName = ref(''); //文件名

const uploadRef = ref(null);

const handleUpload = () => {
  importdialogViaible.value = true;
};

const handleFileChange = file => {
  if (file) {
    fileName.value = file.name; // 显示文件名
    fileToUpload.value = file; // 保存文件对象
  }
};

const beforeUpload = file => {
  handleFileChange(file); // 在上传前处理文件变化
  return false; // 阻止默认上传行为
};

const submitUpload = async () => {
  if (fileToUpload.value) {
    const formData = new FormData();
    formData.append('file', fileToUpload.value);
    formData.append('classroomId', parseToken.obsid);
    const res = await TeacherInClassStore.importExcel(formData);
    if (res.code === 200) {
      ElMessage.success('文件上传成功！');
      importdialogViaible.value = false;
      location.reload();
      // getPeopleList();
    } else {
      ElMessage.error(res.message || '上传失败！');
    }
  } else {
    ElMessage.warning('请先选择一个文件！');
  }
};

const closeimportdialogViable = () => {
  importdialogViaible.value = false;
  fileName.value = '';
  fileToUpload.value = null;
};

/* ********************文件上传逻辑******************** */

/* ********************文件导出逻辑******************** */
const columns = ref([
  {
    prop: 'stuno',
    label: '学号'
  },
  {
    prop: 'userName',
    label: '姓名'
  },
  {
    prop: 'obsName',
    label: '专业'
  }
]);
const exportData = () => {
  // 获取选中的行
  const dataToExport = selectedData.value.length > 0 ? selectedData.value : tableData.value;
  // 检查是否有数据可导出
  if (dataToExport.length === 0) {
    ElMessage({
      type: 'info',
      message: '没有需要导出的内容'
    });
    return; // 退出函数，不再继续执行
  }

  ElMessageBox.confirm(
    selectedData.value.length > 0
      ? `是否要导出所勾选的 ${selectedData.value.length} 行记录？`
      : '是否要导出当前的全部记录？',
    '提示',
    {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'info'
    }
  )
    .then(() => {
      console.log(dataToExport);
      exportTableToCSV(dataToExport, columns.value);
    })
    .catch(() => {
      ElMessage({
        type: 'info',
        message: '取消导出'
      });
    });
};
/* ********************文件导出逻辑******************** */

/* ********************初始化页面数据******************** */
const tableData = ref([]);
// 解构token拿到obsid
const token = sessionStorage.getItem('token');
// 得到obsid
const parseToken = parseJWT(token);
const TeacherInClassStore = useTeacherInClass();
const { stuList } = storeToRefs(TeacherInClassStore);
onMounted(async () => {
  Promise.all([
    TeacherInClassStore.fetchStudentList(parseToken),
    getSimulationStudentIds(parseToken.obsid)
  ]).then(([, simulation]) => {
    const ids = new Set((simulation.data || []).map(String));
    tableData.value = stuList.value.filter(student => ids.has(String(student.userId)));
    filteredData.value = tableData.value;
    total.value = tableData.value.length;
  }).catch(error => ElMessage.error(error?.message || '读取模拟学生名单失败'));
  await request.course
    .get('/coursemangt/classroommangt/student/getStudentLevel')
    .then(res => {
      // 登录成功
      if (res.code === 200 && res.msg === '成功') {
        unitName.value = res.data;
      } else {
        ElMessage({
          type: 'error',
          message: '获取学生所在层级失败'
        });
      }
    })
    .catch(() => {});
  classroomId.value = parseJWT(sessionStorage.getItem('token')).obsid;
  const { code, msg, data } = await getCourseId(classroomId.value);
  if (code === 200 && msg === 'success') {
    courseId.value = data;
  }
});
// tableData.value = stuList.value;
// filteredData.value = stuList.value;
// total.value = tableData.value.length;
/* ********************初始化页面数据******************** */

/* ********************删除选中数据******************** */
const stuids = ref([]);
const handleDelete = async () => {
  stuids.value = selectedData.value.map(item => {
    console.log(item);
    return item.stuId;
  });
  console.log(stuids.value);
  await TeacherInClassStore.delStudentOne(parseToken.obsid, stuids.value);
  const res = await TeacherInClassStore.delStudentOne(parseToken.obsid, stuids.value);
  if (res.code === 200) {
    // 更新现有列表
    location.reload();
    ElMessage({
      type: 'success',
      message: '删除成功'
    });
    location.reload();
  } else {
    ElMessage({
      type: 'error',
      message: '删除失败'
    });
  }
};
/* ********************删除选中数据******************** */

/* ********************删除所有数据******************** */
const handleDelAll = async () => {
  const res = await TeacherInClassStore.delStudentAll(parseToken.obsid);
  if (res.code === 200) {
    ElMessage({
      type: 'success',
      message: '删除成功'
    });
    location.reload();
  } else {
    ElMessage({
      type: 'error',
      message: '删除失败'
    });
  }
};
/* ********************删除所有数据******************** */

/* ********************分页器******************** */
// 处理每页显示条目数改变
const handleSizeChange = newSize => {
  pageSize.value = newSize;
  // 重置当前页到第一页
  currentPage.value = 1;
};

// 处理当前页改变
const handleCurrentChange = newPage => {
  currentPage.value = newPage;
};

// 计算分页数据
const pagedData = computed(() => {
  return filteredData.value.slice(
    (currentPage.value - 1) * pageSize.value,
    currentPage.value * pageSize.value
  );
});

/* ********************分页器******************** */
</script>

<style lang="less" scoped>
.container {
  overflow: auto;
  height: 92vh;
  display: flex;
  flex-direction: column;
  -ms-overflow-style: none; /* IE 和 Edge */
  scrollbar-width: none; /* Firefox */
  .button {
    display: flex;
    padding-left: 10px;
  }
  .list {
    text-align: center;
  }
  .wrapper {
    overflow: auto;
    height: 67vh;
  }
}
</style>
