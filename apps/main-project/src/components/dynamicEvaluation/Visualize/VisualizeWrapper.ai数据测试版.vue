<template>
  <el-tabs v-model="activeName" class="demo-tabs" @tab-click="handleClick">
    <el-tab-pane label="图谱" name="first">
      <Flat />
    </el-tab-pane>
    <el-tab-pane label="成长核心" name="second">
      <div style="" class="w-[100%] overflow-auto flex items-center justify-center">
        <Universe />
      </div>
    </el-tab-pane>
    <el-tab-pane label="学习金字塔" name="third">
      <div style="" class="w-[100%] overflow-auto flex items-center justify-center">
        <PyramidComp />
      </div>
    </el-tab-pane>
    <el-tab-pane label="能力映射" name="forth">
      <div style="" class="w-[100%] overflow-auto flex items-center justify-center">
        <AbilityMapping />
      </div>
    </el-tab-pane>
    <el-tab-pane label="KWA" name="fivth">
      <div style="" class="w-[100vw] overflow-auto flex items-center justify-center">
        <KGraph />
      </div>
    </el-tab-pane>
    <el-tab-pane label="workflow" name="sixth" class="h-[800px]">
      <StageOne class="h-full" />
    </el-tab-pane>
  </el-tabs>
</template>

<script setup lang="ts">
 defineOptions({ name: 'VisualizeWrapperai数据测试版' });
import '../../../assets/css/taildwind.css';
import Flat from '@/components/dynamicEvaluation/Visualize/Flat.ai数据测试版.vue';
import Universe from '@/components/dynamicEvaluation/Visualize/Universe.ai数据测试版.vue';
import PyramidComp from '@/components/dynamicEvaluation/Visualize/PyramidComp.ai数据测试版.vue';
import { ref } from 'vue';
import { TabsPaneContext } from 'element-plus';
import AbilityMapping from '@/components/evaluation/subcomponents/AbilityMapping.ai数据测试版.vue';
import KGraph from '@/components/evaluation/subcomponents/KWAGraphNew.ai数据测试版.vue';
import StageOne from '@/components/dynamicEvaluation/Visualize/AI/StageOne.ai数据测试版.vue';

const activeName = ref('first');
const handleClick = (tab: TabsPaneContext) => {
  activeName.value = tab.paneName as string;
};
</script>

<style lang="less"></style>
