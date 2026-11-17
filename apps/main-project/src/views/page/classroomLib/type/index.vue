<template>
  <div class="course-type">
    <Header title="题库设定" :pathData="pathData" />
    <div style="margin-top: 20px" class="flex-end">
      <el-button type="primary" @click="save()" v-if="privilege === 'write'">保存</el-button>
    </div>
    <el-table class="custom-table" ref="multipleTableRef" :data="typeList" style="width: 100%;margin-top: 20px;" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" />
      <el-table-column property="name" label="题型" show-overflow-tooltip />
      <el-table-column property="status" label="状态" show-overflow-tooltip>
        <template #default="scope">{{ scope.row.status === 1 ? '开启' : '关闭' }}</template>
      </el-table-column>
    </el-table>
    <!-- 无权限显示 -->
    <NoAccessPermission v-if="privilege === 'none'" />
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { ElTable, ElMessage, ElMessageBox  } from 'element-plus'
import { classroomLibTypeSettings as classroomLibTypeList, classroomLibTypeSave as classroomLibTypeSetStatus, classroomLibTypePrivilege as classroomLibWR } from '@/api/classroomLib.js'
import Header from '../../components/header/index.vue'
import NoAccessPermission from '@/views/page/components/noAccessPermission/index.vue'
onMounted(() => {
  getClassroomLibTypeList()
  getWR()
})

const multipleTableRef = ref()
const multipleSelection = ref([])
const typeList = ref([])
const privilege = ref('')

const pathData = [
  {
    name: '题库设定',
    path: ''
  }
]

const getWR = () => {
  classroomLibWR().then(res => {
    if (Number(res.code) === 200) {
      privilege.value = res.data
    }
  })
}

const toggleSelection = (rows) => {
  if (rows) {
    rows.forEach((row) => {
      if (row.status) {
        multipleTableRef.value?.toggleRowSelection(row, undefined)
      }
    })
  } else {
    multipleTableRef.value?.clearSelection()
  }
}
const handleSelectionChange = (val) => {
  console.log('val', val)
  multipleSelection.value = val
}

const getClassroomLibTypeList = () => {
  classroomLibTypeList().then(res => {
    if (Number(res.code) === 200) {
      typeList.value = res?.data
      console.log('multipleTableRef', multipleTableRef)
      nextTick(() => {
        toggleSelection(typeList.value)
      })
    }
  })
}

const save = () => {
  ElMessageBox.confirm(
    '确定保存吗?',
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    }
  ).then(() => {
    const selectionRows = multipleTableRef.value?.getSelectionRows()
    const queTypeIds = selectionRows.map((item) => item.queTypeId)
    const params = typeList.value.map((item) => {
      const { queTypeId } = item
      const flag = queTypeIds.indexOf(item.queTypeId) !== -1
      return {
        queTypeId,
        status: flag ? 1 : 0
      }
    })
    classroomLibTypeSetStatus(params).then(res => {
      if (Number(res.code) === 200) {
        ElMessage.success('设置成功')
        getClassroomLibTypeList()
      }
    })
  }).catch(() => { })
}
</script>
<style scoped>
.course-type {
  background: #fff;
  padding: 0 10px 10px 10px;
  position: relative;
  box-sizing: border-box;
  height: 100%;
}
</style>
