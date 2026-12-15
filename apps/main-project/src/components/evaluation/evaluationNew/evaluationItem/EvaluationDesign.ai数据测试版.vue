<template>
  <el-table :data="items" border>
    <el-table-column prop="name" label="考核项" />
    <el-table-column prop="weight" label="总评占比" />
  </el-table>
</template>

<script setup>
const items = [{ name: '考试', weight: '100%' }];
</script>
