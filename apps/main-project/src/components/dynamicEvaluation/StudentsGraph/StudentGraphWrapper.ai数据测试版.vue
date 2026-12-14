<template>
  <StudentGraph v-if="currentRole === '课程负责人'" />
  <TeacherStudentGraph v-if="currentRole === '任课教师'" />
</template>

<script setup>
 defineOptions({ name: 'StudentGraphWrapperai数据测试版' });
import { onMounted, ref } from 'vue';
import StudentGraph from '@/components/dynamicEvaluation/StudentsGraph/StudentsGraph.ai数据测试版.vue';
import TeacherStudentGraph from '@/components/dynamicEvaluation/StudentsGraph/TeacherStudentsGraph.ai数据测试版.vue';
/* ********************变量定义******************** */
const currentRole = ref('');
// props定义
// 普通变量
// pinia状态管理

/* ********************方法定义******************** */
onMounted(() => {
  currentRole.value = JSON.parse(sessionStorage.getItem('users')).rolename;
});
</script>

<style lang="less" scoped></style>
