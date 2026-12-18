<route lang="yaml">
name: StatisticTaskFailures
meta:
  title: 任务失败详情
</route>

<script lang="ts" setup>
import { ref, reactive, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import apiDashboard from "@/api/modules/dashboard";

const loading = ref(false);
const tableData = ref<any[]>([]);
const total = ref(0);

const taskTypeOptions = [
  { label: "全部", value: "" },
  { label: "生图", value: "image" },
  { label: "视频", value: "video" },
  { label: "图片处理", value: "imageproc" },
  { label: "音乐", value: "music" },
  { label: "3D", value: "3d" },
];

const queryParams = reactive({
  dateRange: [] as string[],
  taskType: "" as string,
  model: "" as string,
  reasonKeyword: "" as string,
  page: 1,
  size: 20,
});

async function loadList() {
  loading.value = true;
  try {
    const params: any = {
      taskType: queryParams.taskType || undefined,
      model: queryParams.model || undefined,
      reasonKeyword: queryParams.reasonKeyword || undefined,
      page: queryParams.page,
      size: queryParams.size,
    };
    if (queryParams.dateRange && queryParams.dateRange.length === 2) {
      params.startDate = queryParams.dateRange[0];
      params.endDate = queryParams.dateRange[1];
    }
    const res = await apiDashboard.getTaskFailures(params);
    tableData.value = res.data.rows;
    total.value = res.data.count;
  } catch (e: any) {
    ElMessage.error(e?.message || "查询失败");
  } finally {
    loading.value = false;
  }
}

function handleQuery() {
  queryParams.page = 1;
  loadList();
}
function handleReset() {
  queryParams.dateRange = [];
  queryParams.taskType = "";
  queryParams.model = "";
  queryParams.reasonKeyword = "";
  queryParams.page = 1;
  loadList();
}
function handlePageChange(p: number) {
  queryParams.page = p;
  loadList();
}
function handleSizeChange(s: number) {
  queryParams.size = s;
  queryParams.page = 1;
  loadList();
}
function viewReason(row: any) {
  ElMessageBox.alert(row.reason || "（无失败原因记录）", `${row.label} #${row.id} 失败原因`, {
    confirmButtonText: "关闭",
    customClass: "failure-reason-box",
  });
}

onMounted(() => {
  loadList();
});
</script>

<template>
  <div style="padding: 15px">
    <el-card class="mb-3">
      <el-form :inline="true" :model="queryParams">
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="queryParams.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            :clearable="true"
            style="width: 260px"
          />
        </el-form-item>
        <el-form-item label="任务类型">
          <el-select v-model="queryParams.taskType" clearable style="width: 120px">
            <el-option v-for="o in taskTypeOptions" :key="o.value" :label="o.label" :value="o.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="模型">
          <el-input v-model="queryParams.model" placeholder="模型名模糊" clearable style="width: 140px" />
        </el-form-item>
        <el-form-item label="失败原因">
          <el-input v-model="queryParams.reasonKeyword" placeholder="原因关键字" clearable style="width: 160px" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card>
      <el-alert
        v-if="!queryParams.taskType"
        title="未选择任务类型时，分页为近似结果（跨多表合并）。如需精确分页，请先选择一个任务类型。"
        type="info"
        :closable="false"
        show-icon
        class="mb-2"
      />
      <el-table v-loading="loading" :data="tableData" stripe border>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="label" label="任务类型" width="110" />
        <el-table-column prop="model" label="模型" width="160" show-overflow-tooltip />
        <el-table-column label="失败原因" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.reason">{{ row.reason }}</span>
            <span v-else style="color: #909399">—</span>
          </template>
        </el-table-column>
        <el-table-column prop="userId" label="用户ID" width="90" />
        <el-table-column prop="createdAt" label="时间" width="170">
          <template #default="{ row }">
            {{ row.createdAt ? new Date(row.createdAt).toLocaleString("zh-CN") : "" }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="110" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" size="small" link @click="viewReason(row)">查看完整原因</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        class="mt-3"
        v-model:current-page="queryParams.page"
        v-model:page-size="queryParams.size"
        :total="total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handlePageChange"
      />
    </el-card>
  </div>
</template>

<style lang="scss" scoped>
.failure-reason-box {
  max-width: 720px;
}
</style>
