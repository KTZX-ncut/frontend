<template>
  <div class="simulation-page">
    <header class="page-header">
      <div><h2>模拟试卷</h2></div>
      <div>
        <input ref="datasetInput" type="file" accept=".csv,text/csv" hidden @change="importDataset" />
        <el-button :disabled="loading || !!loadError || !!busy || exporting" @click="datasetInput?.click()">导入数据集</el-button>
        <el-button :disabled="loading || !!loadError || !!busy || !selectedPaperIds.length" :loading="exporting" @click="exportDataset">导出数据集（{{ selectedPaperIds.length }}）</el-button>
        <el-button type="primary" :disabled="loading || !!loadError || !!busy" @click="openCreate">新建试卷</el-button>
      </div>
    </header>
    <el-alert v-if="loadError" :title="loadError" type="error" :closable="false" show-icon />
    <section class="panel">
      <div class="toolbar"><h3>模拟试卷</h3><span class="muted">当前课堂 · 共 {{ total }} 条</span></div>
      <el-alert v-if="recordError" :title="recordError" type="error" :closable="false" />
      <el-table v-loading="recordsLoading" :data="records" border empty-text="暂无试卷">
        <el-table-column width="55">
          <template #header>
            <el-checkbox aria-label="全选当前页已判卷试卷" :model-value="allExportableSelected" :indeterminate="someExportableSelected && !allExportableSelected" :disabled="exporting || !exportableIds.length" @change="toggleCurrentPage" />
          </template>
          <template #default="{ row }">
            <el-checkbox :aria-label="'选择试卷 ' + row.name" :model-value="selectedPaperIds.includes(row.id)" :disabled="exporting || row.status !== 'graded'" @change="checked => togglePaper(row.id, checked)" />
          </template>
        </el-table-column>
        <el-table-column prop="name" label="试卷名称" min-width="180" />
        <el-table-column prop="questionCount" label="题数" width="70" />
        <el-table-column prop="studentCount" label="人数" width="70" />
        <el-table-column label="状态" width="120"><template #default="{ row }"><el-tag>{{ statusName(row.status) }}</el-tag></template></el-table-column>
        <el-table-column label="操作" min-width="420"><template #default="{ row }">
          <el-button link type="primary" :disabled="!!busy" @click="openDetail(row)">详情</el-button>
          <el-button link type="primary" :disabled="!!busy || !['draft','ready'].includes(row.status)" @click="openConfigure(row)">配置题目</el-button>
          <el-button link type="success" :disabled="!!busy || row.status !== 'ready'" @click="openPublish(row)">发布</el-button>
          <el-button link type="warning" :disabled="!!busy || row.status !== 'answered'" @click="run(row, 'judge')">判卷</el-button>
          <el-button link type="danger" :disabled="!!busy || !['draft','ready','answered','graded'].includes(row.status)" @click="deletePaper(row)">删除</el-button>
        </template></el-table-column>
      </el-table>
      <el-pagination v-model:current-page="page" :page-size="10" :total="total" layout="total, prev, pager, next" :disabled="!!busy || recordsLoading" @current-change="loadRecords" style="margin-top:16px" />
      <p v-if="busy" class="muted">{{ busy }}</p>
    </section>
    <el-dialog v-model="createVisible" title="创建模拟试卷" width="500px" :show-close="!busy" :close-on-click-modal="false" :close-on-press-escape="!busy">
      <el-form label-width="90px"><el-form-item label="试卷名称"><el-input v-model="createTitle" maxlength="80" :disabled="!!busy" @keyup.enter="createRecord" /></el-form-item></el-form>
      <template #footer><el-button :disabled="!!busy" @click="createVisible = false">取消</el-button><el-button type="primary" :loading="!!busy" :disabled="!!busy" @click="createRecord">创建试卷</el-button></template>
    </el-dialog>
    <el-dialog v-model="configureVisible" :title="'配置题目 · ' + draft.title" width="min(1000px, 94vw)" :show-close="!busy" :close-on-click-modal="false" :close-on-press-escape="!busy">
      <div class="toolbar"><strong>共 {{ draft.questions.length }} 题 · 总分 {{ draftTotal }} 分 · 锁定 {{ lockedCount }} 题</strong><el-button :disabled="!!busy || draft.questions.length >= 40" @click="addQuestion">添加题目</el-button></div>
      <el-form label-width="90px">
        <div v-for="(q, index) in draft.questions" :key="q.key" class="question-config">
          <div class="toolbar"><strong>第 {{ index + 1 }} 题</strong><div class="question-settings"><el-switch v-model="q.locked" :disabled="!!busy" active-text="已锁定" inactive-text="未锁定" @change="checkLock(q)" /><el-button link type="danger" :disabled="!!busy || q.locked" @click="removeQuestion(index)">删除本题</el-button></div></div>
          <el-alert v-if="q.generationError" :title="q.generationError" type="warning" :closable="false" />
          <div class="question-settings">
            <el-form-item label="题型"><el-select v-model="q.type" :disabled="!!busy || q.locked" style="width:150px"><el-option v-for="t in questionTypes" :key="t.value" :value="t.value" :label="t.label" /></el-select></el-form-item>
            <el-form-item label="本题满分"><el-input-number v-model="q.fullScore" :min="1" :max="100" :precision="0" :step="1" step-strictly :disabled="!!busy || q.locked" /></el-form-item>
          </div>
          <el-form-item label="本题 KWA"><div><el-button :disabled="!!busy || kwaLoading || q.locked" @click="openKwaDialog(q)">选择 KWA（{{ q.selectedKwaIds.length }}）</el-button><div class="selected-kwas"><el-tag v-for="id in q.selectedKwaIds" :key="id">{{ kwaName(id) }}</el-tag></div></div></el-form-item>
          <el-form-item label="题干"><el-input v-model="q.question" type="textarea" :rows="4" :disabled="!!busy || q.locked" placeholder="请输入题干及选项" /></el-form-item>
          <el-form-item label="参考答案"><el-input v-model="q.standardAnswer" type="textarea" :rows="3" :disabled="!!busy || q.locked" /></el-form-item>
          <el-form-item label="评分标准"><el-input v-model="q.scoringRubric" type="textarea" :rows="3" :disabled="!!busy || q.locked" /></el-form-item>
        </div>
      </el-form>
      <el-empty v-if="!draft.questions.length" description="暂无题目" />
      <template #footer>
        <span class="muted">{{ busy }}</span>
        <el-button :disabled="!!busy || kwaLoading" @click="saveConfiguration(false)">保存</el-button>
        <el-button type="primary" :disabled="!!busy || kwaLoading || !draft.questions.some(q => !q.locked)" @click="saveConfiguration(true)">出题并保存</el-button>
      </template>
    </el-dialog>
    <el-dialog v-model="publishVisible" :title="'发布试卷 · ' + publishPaper?.name" width="min(850px, 94vw)" :show-close="!busy" :close-on-click-modal="false" :close-on-press-escape="!busy">
      <section class="student-picker">
        <div class="toolbar"><strong>作答学生（{{ publishStudentIds.length }} / {{ students.length }}）</strong><el-checkbox :model-value="allStudentsSelected" :indeterminate="publishStudentIds.length > 0 && !allStudentsSelected" :disabled="!!busy" @change="selectAllStudents">全选</el-checkbox><el-input v-model="studentSearch" clearable placeholder="搜索姓名、登录名或班级" style="max-width:280px" /></div>
        <el-checkbox-group v-model="publishStudentIds" :disabled="!!busy">
          <el-table :data="filteredStudents" border max-height="240" empty-text="暂无学生">
            <el-table-column label="选择" width="70"><template #default="{ row }"><el-checkbox :label="String(row.userId)"><span /></el-checkbox></template></el-table-column>
            <el-table-column prop="userName" label="姓名" min-width="120" /><el-table-column prop="loginname" label="登录名" min-width="140" /><el-table-column prop="obsName" label="班级" min-width="160" />
          </el-table>
        </el-checkbox-group>
      </section>
      <template #footer>
        <el-button :disabled="!!busy" @click="publishVisible = false">取消</el-button>
        <el-button type="primary" :loading="!!busy" :disabled="!publishStudentIds.length" @click="run(publishPaper, 'answer')">发布并生成作答</el-button>
      </template>
    </el-dialog>
    <el-dialog v-model="kwaDialogVisible" title="选择本题 KWA" width="min(650px, 94vw)" :close-on-click-modal="false">
      <el-input v-model="kwaSearch" clearable placeholder="搜索 KWA" />
      <div class="kwa-options"><el-checkbox-group v-model="draftKwaIds"><el-checkbox v-for="k in filteredKwas" :key="k.kwaId" :label="String(k.kwaId)">{{ k.kwaName }}</el-checkbox></el-checkbox-group><el-empty v-if="!filteredKwas.length" description="暂无 KWA" /></div>
      <template #footer><el-button @click="kwaDialogVisible = false">取消</el-button><el-button type="primary" @click="confirmKwaSelection">确定</el-button></template>
    </el-dialog>
    <el-dialog v-model="detailVisible" :title="active?.title || '模拟详情'" width="88%" :close-on-click-modal="false" @close="showDetailQuestions = false">
      <template v-if="active">
        <div class="toolbar">
          <span class="muted">共 {{ active.questions.length }} 道题</span>
          <el-button v-if="active.questions.length" :aria-expanded="showDetailQuestions" @click="toggleDetailQuestions">
            {{ showDetailQuestions ? '收起题目' : '查看题目' }}
          </el-button>
        </div>
        <section v-if="showDetailQuestions" class="detail-questions">
          <div v-for="(q, i) in active.questions" :key="q.questionId" class="question"><strong>第 {{ i + 1 }} 题 · {{ questionTypes.find(t => t.value === q.type)?.label }} · {{ q.fullScore }} 分</strong><div class="selected-kwas"><span class="muted">KWA</span><el-tag v-for="kwaId in q.selectedKwaIds" :key="kwaId">{{ kwaName(kwaId) }}</el-tag><span v-if="!q.selectedKwaIds?.length" class="muted">未配置</span></div><el-alert v-if="active.generationErrors?.find(error => error.questionId === q.questionId)" :title="active.generationErrors.find(error => error.questionId === q.questionId).message" type="warning" :closable="false" /><p>{{ q.question || '等待生成题目' }}</p><p v-if="q.standardAnswer">参考答案：{{ q.standardAnswer }}</p></div>
        </section>
        <el-table :data="active.students" border max-height="440">
          <el-table-column prop="userName" label="学生" width="110" />
          <el-table-column prop="obsName" label="班级" width="140" />
          <el-table-column v-for="q in active.questions" :key="q.questionId" :label="`第 ${q.questionId} 题`" min-width="220"><template #default="{ row }"><div class="answer">{{ answerFor(row.userId, q.questionId) }}</div><div class="muted">得分：{{ scoreFor(row.userId, q.questionId) ?? '尚未判卷' }} / {{ q.fullScore }}</div></template></el-table-column>
        </el-table>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as api from '@/api/exam.js'

const students = ref([]), records = ref([]), loading = ref(false), loadError = ref('')
const recordsLoading = ref(false), recordError = ref(''), total = ref(0), page = ref(1)
const busy = ref(''), createVisible = ref(false), detailVisible = ref(false), active = ref(null)
const datasetInput = ref(null)
async function importDataset(event) {
  const file = event.target.files?.[0]
  event.target.value = ''
  if (!file || busy.value || loading.value) return
  busy.value = '正在导入数据集'
  try {
    if (tokenContext().key !== contextKey) throw new Error('课堂已切换，请刷新试卷列表')
    const res = await api.importAISimulationDataset(file)
    page.value = 1
    await loadRecords()
    ElMessage.success(`已导入 ${res.data.paperCount} 份试卷、${res.data.questionCount} 道题和 ${res.data.answerCount} 条作答`)
  } catch (error) {
    if (error?.message) ElMessage.error(error.message)
  } finally {
    busy.value = ''
  }
}
const selectedPaperIds = ref([])
const exporting = ref(false)
const exportableIds = computed(() => records.value.filter(row => row.status === 'graded').map(row => row.id))
const someExportableSelected = computed(() => exportableIds.value.some(id => selectedPaperIds.value.includes(id)))
const allExportableSelected = computed(() => exportableIds.value.length > 0 && exportableIds.value.every(id => selectedPaperIds.value.includes(id)))

function togglePaper(id, checked) {
  selectedPaperIds.value = checked
    ? [...new Set([...selectedPaperIds.value, id])]
    : selectedPaperIds.value.filter(selectedId => selectedId !== id)
}

function toggleCurrentPage(checked) {
  exportableIds.value.forEach(id => togglePaper(id, checked))
}

async function exportDataset() {
  if (exporting.value || !selectedPaperIds.value.length) return
  exporting.value = true
  try {
    const file = await api.exportAISimulationDataset(selectedPaperIds.value)
    if (!file.type.startsWith('text/csv')) {
      const error = JSON.parse(await file.text())
      throw new Error(error.msg || error.message || '导出失败')
    }
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = 'ai-simulation-dataset.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (error) {
    ElMessage.error(error?.message || '导出数据集失败')
  } finally {
    exporting.value = false
  }
}

const showDetailQuestions = ref(false)
let detailKwaLoading = false
const kwas = ref([]), kwaLoading = ref(false)
const questionTypes = [{ value: 1, label: '单选题' }, { value: 2, label: '多选题' }, { value: 3, label: '判断题' }, { value: 4, label: '填空题' }, { value: 5, label: '简答题' }]
const newQuestion = () => ({ key: crypto.randomUUID(), id: '', type: 1, fullScore: 5, selectedKwaIds: [], question: '', standardAnswer: '', scoringRubric: '', locked: false, generationError: '' })
const createTitle = ref(''), configureVisible = ref(false), editorId = ref('')
const draft = reactive({ title: '', questions: [] })
const publishVisible = ref(false), publishPaper = ref(null), publishStudentIds = ref([])
const studentSearch = ref(''), kwaSearch = ref(''), kwaDialogVisible = ref(false), kwaQuestionKey = ref(''), draftKwaIds = ref([])
const filteredStudents = computed(() => students.value.filter(s => [s.userName, s.loginname, s.obsName].some(value => String(value || '').toLowerCase().includes(studentSearch.value.toLowerCase()))))
const filteredKwas = computed(() => kwas.value.filter(k => String(k.kwaName || '').toLowerCase().includes(kwaSearch.value.toLowerCase())))
const allStudentsSelected = computed(() => students.value.length > 0 && students.value.every(s => publishStudentIds.value.includes(String(s.userId))))
function selectAllStudents(checked) { publishStudentIds.value = checked ? students.value.map(s => String(s.userId)) : [] }
function openKwaDialog(q) {
  if (busy.value || q.locked) return
  kwaQuestionKey.value = q.key; draftKwaIds.value = [...q.selectedKwaIds]; kwaSearch.value = ''; kwaDialogVisible.value = true
}
function confirmKwaSelection() {
  const q = draft.questions.find(q => q.key === kwaQuestionKey.value)
  if (!q || busy.value || q.locked) return
  q.selectedKwaIds = [...draftKwaIds.value]; q.generationError = ''; kwaDialogVisible.value = false
}
const kwaName = id => kwas.value.find(k => String(k.kwaId) === String(id))?.kwaName || id
async function toggleDetailQuestions() {
  showDetailQuestions.value = !showDetailQuestions.value
  if (!showDetailQuestions.value || kwas.value.length || detailKwaLoading) return

  const classroomKey = contextKey
  detailKwaLoading = true
  try {
    const res = await api.getKwaList()
    if (contextKey === classroomKey && Array.isArray(res.data)) kwas.value = res.data
  } catch {
    // The question's stored KWA IDs remain visible.
  } finally {
    detailKwaLoading = false
  }
}
const lockedCount = computed(() => draft.questions.filter(q => q.locked).length)
const draftTotal = computed(() => draft.questions.reduce((sum, q) => sum + (Number(q.fullScore) || 0), 0))
function addQuestion() { if (!busy.value && draft.questions.length < 40) draft.questions.push(newQuestion()) }
function removeQuestion(index) { if (!busy.value && draft.questions[index] && !draft.questions[index].locked) draft.questions.splice(index, 1) }
let contextKey = '', contextClassroom = ''
const statusName = s => ({ draft: '待配置/出题', ready: '题目已就绪', answered: '待判卷', graded: '已完成', configuring: '正在保存配置', generating: '正在出题', answering: '正在作答', grading: '正在判卷' }[s] || s)

function tokenContext() {
  // 仅检测课堂是否切换；Token 签名及课堂权限由后端验证。
  const token = sessionStorage.getItem('token') || ''
  const segment = token.split('.')[1]
  if (!segment) throw new Error('请先登录并选择课堂')
  const raw = segment.replace(/-/g, '+').replace(/_/g, '/')
  const bytes = Uint8Array.from(atob(raw.padEnd(Math.ceil(raw.length / 4) * 4, '=')), c => c.charCodeAt(0))
  const payload = JSON.parse(new TextDecoder().decode(bytes))
  if (!payload.obsid) throw new Error('登录信息缺少课堂 ID')
  return { classroom: String(payload.obsid), key: String(payload.obsid) }
}
async function loadRecords() {
  recordsLoading.value = true; recordError.value = ''
  try {
    if (tokenContext().key !== contextKey) throw new Error('课堂已切换，请刷新学生名单')
    const res = await api.getAISimulationList({ page: page.value, size: 10 })
    if (!Array.isArray(res.data?.records)) throw new Error('试卷列表格式无效')
    records.value = res.data.records; total.value = Number(res.data.total)
  } catch (e) { records.value = []; total.value = 0; recordError.value = e?.message || '试卷查询失败，请检查后端响应' }
  finally { recordsLoading.value = false }
}
async function openDetail(row) {
  if (busy.value) return
  try {
    const res = await api.getAISimulationDetail(row.id)
    active.value = res.data; detailVisible.value = true
  } catch { ElMessage.error('获取试卷详情失败') }
}
async function loadStudents() {
  if (busy.value || loading.value) return
  loading.value = true; loadError.value = ''; students.value = []
  try {
    const context = tokenContext()
    const res = await api.getAIAnswerStudents()
    if (!Array.isArray(res.data)) throw new Error('学生列表返回格式错误')
    if (res.data.some(s => !s.userId || String(s.classroomId) !== context.classroom)) throw new Error('名单与当前课堂不匹配')
    if (new Set(res.data.map(s => String(s.userId))).size !== res.data.length) throw new Error('课堂名单存在重复学生，请先检查数据')
    if (context.key !== contextKey) {
      contextKey = context.key; contextClassroom = context.classroom; active.value = null; detailVisible.value = false; configureVisible.value = false; publishVisible.value = false
      selectedPaperIds.value = []; kwas.value = []; records.value = []; page.value = 1
    }
    students.value = res.data
    await loadRecords()
  } catch (e) { loadError.value = e?.message || '学生名单查询失败，请检查登录状态、当前课堂及后端响应' }
  finally { loading.value = false }
}
function openCreate() {
  if (busy.value) return
  createTitle.value = ''; createVisible.value = true
}
async function createRecord() {
  if (busy.value) return
  if (!createTitle.value.trim()) return ElMessage.warning('请填写试卷名称')
  busy.value = '正在创建试卷'
  try {
    if (tokenContext().key !== contextKey) throw new Error('课堂已切换，请刷新名单')
    await api.createAISimulation({ title: createTitle.value.trim() })
    createVisible.value = false; page.value = 1; await loadRecords()
    ElMessage.success('试卷已创建，点击配置题目开始')
  } catch (e) { ElMessage.error(e?.message || '创建试卷失败，请查看后端响应') }
  finally { busy.value = '' }
}
function fillEditor(detail) {
  draft.title = detail.title
  draft.questions = detail.questions.map(q => ({ ...newQuestion(), ...q, key: q.id || crypto.randomUUID(), fullScore: Number(q.fullScore), type: Number(q.type), selectedKwaIds: (q.selectedKwaIds || []).map(String), locked: q.locked === true || Number(q.locked) === 1, generationError: q.generationError || '' }))
  for (const error of detail.generationErrors || []) {
    const q = draft.questions.find(q => q.questionId === error.questionId)
    if (q) q.generationError = error.message
  }
}
async function openConfigure(row) {
  if (busy.value) return
  busy.value = '正在加载题目配置'; kwaLoading.value = true
  try {
    const [res, kwa] = await Promise.all([api.getAISimulationDetail(row.id), api.getKwaList()])
    if (!['draft', 'ready'].includes(res.data.status)) throw new Error('当前阶段不能编辑题目')
    if (!Array.isArray(kwa.data)) throw new Error('KWA 格式错误')
    kwas.value = kwa.data; editorId.value = row.id; fillEditor(res.data); configureVisible.value = true
  } catch (e) { ElMessage.error(e?.message || '加载题目配置失败') }
  finally { busy.value = ''; kwaLoading.value = false }
}
function checkLock(q) {
  if (q.locked && (!q.question.trim() || !q.standardAnswer.trim())) {
    q.locked = false; ElMessage.warning('锁定前请填写题干和参考答案')
  }
}
async function saveConfiguration(generate) {
  if (busy.value) return
  for (const [index, q] of draft.questions.entries()) {
    if (!q.selectedKwaIds.length) return ElMessage.warning(`请为第 ${index + 1} 题选择 KWA`)
    if (!questionTypes.some(t => t.value === q.type) || !Number.isInteger(q.fullScore) || q.fullScore < 1 || q.fullScore > 100) return ElMessage.warning(`第 ${index + 1} 题的题型或满分无效`)
    if (q.locked && (!q.question.trim() || !q.standardAnswer.trim())) return ElMessage.warning(`第 ${index + 1} 题未填写完整，无法锁定`)
  }
  busy.value = '正在保存配置'
  try {
    if (tokenContext().key !== contextKey) throw new Error('课堂已切换，请刷新学生名单')
    const saved = await api.saveAISimulationQuestions(editorId.value, { questions: draft.questions.map(q => ({ id: q.id || null, type: q.type, fullScore: q.fullScore, selectedKwaIds: [...q.selectedKwaIds], question: q.question, standardAnswer: q.standardAnswer, scoringRubric: q.scoringRubric, locked: q.locked })) })
    active.value = saved.data; fillEditor(saved.data)
    if (!generate) {
      configureVisible.value = false
      ElMessage.success('题目配置已保存')
      return
    }
    if (tokenContext().key !== contextKey) throw new Error('课堂已切换，请重新打开配置')
    busy.value = '正在生成题目'
    const result = await api.runAISimulation(editorId.value, 'generate')
    active.value = result.data
    fillEditor(result.data)
    if (result.data.generationErrors?.length) ElMessage.warning('部分题目无法生成，请查看题目下方的提示')
    else ElMessage.success('出题完成，结果已保存')
  } catch (e) { ElMessage.error(e?.message || (generate ? '保存或出题失败，请重试' : '保存配置失败，请重试')) }
  finally { busy.value = ''; await loadRecords() }
}
async function deletePaper(row) {
  if (busy.value) return
  try {
    await ElMessageBox.confirm('确定删除试卷“' + row.name + '”？题目、学生作答和评分将一并删除。', '删除试卷', { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消', closeOnClickModal: false })
  } catch { return }
  if (busy.value) return
  busy.value = '正在删除试卷'
  try {
    if (tokenContext().key !== contextKey) throw new Error('课堂已切换，请刷新试卷列表')
    await api.deleteAISimulation(row.id)
    if (active.value?.id === row.id) { active.value = null; detailVisible.value = false }
    if (editorId.value === row.id) { editorId.value = ''; configureVisible.value = false; kwaDialogVisible.value = false }
    togglePaper(row.id, false)
    if (records.value.length === 1 && page.value > 1) page.value--
    await loadRecords(); ElMessage.success('试卷已删除')
  } catch (e) { ElMessage.error(e?.message || '删除试卷失败，请重试') }
  finally { busy.value = '' }
}
async function openPublish(row) {
  if (busy.value || loading.value) return
  busy.value = '正在加载课堂学生'
  try {
    const context = tokenContext()
    if (context.key !== contextKey) throw new Error('课堂已切换，请刷新试卷列表')
    const roster = await api.getAIAnswerStudents()
    if (tokenContext().key !== context.key || !Array.isArray(roster.data) ||
        roster.data.some(student => !student.userId || String(student.classroomId) !== context.classroom)) {
      throw new Error('名单与当前课堂不匹配')
    }
    students.value = roster.data
    publishPaper.value = row
    publishStudentIds.value = []
    studentSearch.value = ''
    publishVisible.value = true
  } catch (e) { ElMessage.error(e?.message || '加载课堂学生失败') }
  finally { busy.value = '' }
}
async function run(row, action) {
  if (busy.value || loading.value) return
  busy.value = { answer: '正在模拟学生作答', judge: '正在判卷' }[action]
  try {
    if (tokenContext().key !== contextKey) throw new Error('课堂已切换，请刷新学生名单')
    const res = await api.runAISimulation(row.id, action, action === 'answer' ? publishStudentIds.value : undefined)
    if (action === 'answer') publishVisible.value = false
    active.value = res.data; detailVisible.value = true
    
    ElMessage.success('操作完成，结果已保存到数据库')
  } catch (e) {
    ElMessage.error(e?.message || '执行失败，请刷新详情查看原因')
    if (action !== 'answer') {
      try { const res = await api.getAISimulationDetail(row.id); active.value = res.data; detailVisible.value = true } catch { /* 请求失败保留现有详情 */ }
    }
  } finally { busy.value = ''; await loadRecords() }
}
const answerFor = (id, qid) => active.value?.answers.find(s => String(s.studentId) === String(id))?.answers.find(a => String(a.questionId) === qid)?.answer
const scoreFor = (id, qid) => active.value?.scores.find(s => String(s.studentId) === String(id))?.scores.find(a => String(a.questionId) === qid)?.score
onMounted(loadStudents)
</script>

<style scoped>
.simulation-page { padding:24px; background:#f5f7fa; min-height:100%; color:#303133; }
.page-header,.toolbar { display:flex; justify-content:space-between; align-items:center; gap:16px; }
h2 { margin:0 0 8px; } h3 { margin:0; font-size:16px; } .page-header { margin-bottom:20px; }
.muted { color:#909399; font-size:13px; } .panel { background:white; border:1px solid #e4e7ed; border-radius:8px; padding:20px; margin-top:20px; }
.toolbar, .detail-questions { margin-bottom:16px; } .question { border-bottom:1px solid #ebeef5; padding:16px 0; } .question p,.answer { white-space:pre-wrap; line-height:1.7; } .detail-alert { margin-top:16px; }
@media(max-width:760px) { .simulation-page { padding:12px; } .page-header,.toolbar { align-items:flex-start; flex-wrap:wrap; } .panel { padding:12px; } }
.question-config { margin:16px 0; padding:16px; border:1px solid #e4e7ed; border-radius:6px; }
.question-settings { display:flex; flex-wrap:wrap; gap:16px; }
.selected-kwas { display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }
.student-picker { margin-bottom:24px; }
.kwa-options { max-height:380px; overflow:auto; padding-top:16px; }
.kwa-options .el-checkbox-group { display:flex; flex-direction:column; align-items:flex-start; }
.kwa-options :deep(.el-checkbox__label) { white-space:normal; }
</style>
