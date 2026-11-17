<template>
  <div class="ai-judge-page">
    <div class="page-header">
      <h2 class="page-title">AI智能判题</h2>

    </div>

    <!-- 题目信息 -->
    <section class="panel question-panel">
      <h3 class="panel-title">题目信息</h3>
      <div class="kwa-toolbar">
        <label class="count-setting">
          <span>生成客观题数量</span>
          <el-input-number v-model="objectiveCount" :min="0" :step="1" step-strictly :precision="0" :disabled="busy" />
        </label>
        <label class="count-setting">
          <span>生成主观题数量</span>
          <el-input-number v-model="subjectiveCount" :min="0" :step="1" step-strictly :precision="0" :disabled="busy" />
        </label>
        <el-button type="primary" :loading="questionGenerating" :disabled="busy" @click="generateQuestions">AI出题</el-button>
        <el-button :disabled="busy" @click="applyQuestionCounts">按数量配置题目</el-button>
      </div>
      <p class="kwa-hint">先按数量配置题目，再为每题选择一个或多个KWA。全部所选KWA都应包含在同一道题中；无法同时覆盖时保留原题并提示原因。</p>
      <div
          v-for="(q, index) in form.questions"
          :key="questionId(index)"
          class="question-block"
      >
        <div class="block-title">第 {{ index + 1 }} 道题</div>
        <div class="kwa-toolbar">
          <el-button :disabled="busy" @click="openKwaDialog(index)">选择本题KWA</el-button>
          <span>已选择 {{ q.selectedKwaIds.length }} 个KWA</span>
        </div>
        <div class="selected-kwas">
          <el-tag v-for="id in q.selectedKwaIds" :key="id">{{ kwaName(id) }}</el-tag>
        </div>
        <el-alert v-if="q.generationError" :title="q.generationError" type="warning" :closable="false" show-icon class="generation-warning" />
        <el-form label-width="72px" :disabled="busy">
          <div class="question-settings">
            <el-form-item label="题型" class="setting-item">
              <el-select v-model="q.questionType" style="width: 180px">
                <el-option label="单选题" :value="1" />
                <el-option label="多选题" :value="2" />
                <el-option label="判断题" :value="3" />
                <el-option label="填空题" :value="4" />
                <el-option label="简答题" :value="5" />
              </el-select>
            </el-form-item>
            <el-form-item label="满分" class="setting-item">
              <el-input-number v-model="q.fullScore" :min="1" :max="100" />
            </el-form-item>
          </div>
          <el-form-item label="题目" class="question-content">
            <el-input
                v-model="q.question"
                type="textarea"
                :rows="4"
                resize="vertical"
                :placeholder="`请输入第 ${index + 1} 道题的题目`"
            />
          </el-form-item>
          <div class="answer-rubric-row">
            <el-form-item label="标答" class="reference-answer-item">
              <el-input
                  v-model="q.standardAnswer"
                  type="textarea"
                  :rows="3"
                  resize="vertical"
                  placeholder="标准答案"
              />
            </el-form-item>

            <el-form-item label="给分说明" class="scoring-rubric-item">
              <el-input
                  v-model="q.scoringRubric"
                  type="textarea"
                  :rows="3"
                  resize="vertical"
                  placeholder="请输入给分说明"
              />
            </el-form-item>
          </div>
        </el-form>
      </div>
    </section>

    <!-- 学生一、学生二作答 -->
    <div class="students-row">
      <section
          v-for="student in students"
          :key="student.id"
          class="panel student-panel"
      >
        <h3 class="panel-title">{{ student.name }}</h3>
        <div
            v-for="(q, questionIndex) in form.questions"
            :key="questionId(questionIndex)"
            class="answer-block"
        >
          <div class="answer-heading">
            <span>第 {{ questionIndex + 1 }} 道题作答</span>
            <span class="score-text">
              得分：{{ getScore(student.scoreKey, questionIndex) }} / {{ q.fullScore }}
            </span>
          </div>
          <el-input
              v-model="q[student.answerKey]"
              :disabled="busy"
              type="textarea"
              :rows="5"
              resize="vertical"
              :placeholder="`${student.name}的第 ${questionIndex + 1} 道题答案`"
          />
        </div>
      </section>
    </div>

    <div class="button-area">
      <el-button
          type="success"
          size="large"
          :loading="answerLoading"
          :disabled="judgeLoading || studentLoading || questionGenerating"
          @click="generateAnswer"
      >
        AI生成作答
      </el-button>
      <el-button
          type="primary"
          size="large"
          :loading="judgeLoading"
          :disabled="answerLoading || studentLoading || questionGenerating"
          @click="handleJudge"
      >
        开始AI判题
      </el-button>
      <el-button
          size="large"
          :disabled="busy"
          @click="handleReset"
      >
        重置
      </el-button>
      <el-button
          type="warning"
          size="large"
          :loading="studentLoading"
          :disabled="answerLoading || judgeLoading || questionGenerating"
          @click="showAllStudents"
      >
        查看{{ CNT }}名学生作答
      </el-button>
    </div>
    <el-dialog v-model="kwaDialogVisible" :title="`选择第 ${activeQuestionIndex + 1} 题的KWA（可多选）`" width="600px" :close-on-click-modal="false">
      <div v-loading="kwaLoading" class="kwa-options">
        <el-empty v-if="!kwaLoading && !kwaList.length" description="暂无KWA数据" />
        <el-checkbox-group v-else v-model="draftKwaIds" class="kwa-grid">
          <el-checkbox v-for="kwa in kwaList" :key="kwa.kwaId" :label="kwa.kwaId">{{ kwa.kwaName }}</el-checkbox>
        </el-checkbox-group>
      </div>
      <template #footer>
        <el-button @click="kwaDialogVisible = false">取消</el-button>
        <el-button type="primary" :disabled="kwaLoading || !kwaLoadSucceeded" @click="confirmKwaSelection">确定</el-button>
      </template>
    </el-dialog>
    <el-dialog
        v-model="studentDialogVisible"
        :title="`${CNT}名学生AI作答结果`"
        width="90%"
    >

      <el-table
          :data="studentList"
          border
          height="600"
      >

        <el-table-column
            prop="studentId"
            label="学生编号"
            width="100"
        />


        <template v-for="(_, index) in form.questions" :key="questionId(index)">
          <el-table-column :label="`第${index + 1}题作答`" min-width="300">
            <template #default="{ row }">
              <div v-if="row.answers[index]" class="student-answer-content">{{ row.answers[index] }}</div>
              <span v-else class="waiting-text">{{ studentLoading ? '作答生成中...' : '暂无作答' }}</span>
            </template>
          </el-table-column>
          <el-table-column :label="`第${index + 1}题得分`" width="100">
            <template #default="{ row }">{{ row.scores[index] }}</template>
          </el-table-column>
        </template>

        <el-table-column
            prop="total"
            label="总分"
            width="100"
        />

      </el-table>


    </el-dialog>
  </div>
</template>

<script setup>
import { reactive, ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as examApi from '@/api/exam.js'
// 查看学生作答弹窗
const studentDialogVisible = ref(false)


// ${CNT}名学生数据
const studentList = ref([])

const studentLoading = ref(false)

const CNT=10
// 这里通过 examApi.aiAnswer 调用，不存在旧接口名的命名导入。
// 如果 exam.js 未导出 aiAnswer，会在点击按钮时提示，而不会让整个页面加载失败。
const students = [
  { id: '0001', name: '学生一', answerKey: 'answer1', scoreKey: 'score1' },
  { id: '0002', name: '学生二', answerKey: 'answer2', scoreKey: 'score2' }
]

function defaultQuestions() {
  return [
    {
      selectedKwaIds: [],
      generationError: '',
      standardAnswer: '',
      questionType: 1,
      fullScore: 5,
      question: '学生和课程之间的联系类型是（）\nA. 一对一  B. 一对多  C. 多对多  D. 无关联',
      scoringRubric: '',
      answer1: 'A',
      answer2: 'B',

    },
    {
      selectedKwaIds: [],
      generationError: '',
      standardAnswer: '',
      questionType: 5,
      fullScore: 10,
      question: '请简述数据库事务的ACID特性，并说明每个特性的含义。',
      scoringRubric: '',
      answer1: '',
      answer2: '',

    }
  ]
}

const subjectiveCount = ref(1)
const objectiveCount = ref(1)

const form = reactive({ questions: defaultQuestions() })
const scores = ref(form.questions.map(() => ({ score1: null, score2: null })))
const answerLoading = ref(false)
const judgeLoading = ref(false)

const questionId = (index) => String(index + 1).padStart(2, '0')
const normalizeId = (value) => String(value ?? '').padStart(2, '0')

const buildQuestions = () => form.questions.map((q, index) => ({
  questionId: questionId(index),
  question: q.question,
  type: q.questionType,
  fullScore: q.fullScore,

  // 参考答案和评分标准
  standardAnswer: q.standardAnswer || '',
  scoringRubric: q.scoringRubric || ''
}))

function validateQuestions() {
  for (let index = 0; index < form.questions.length; index++) {
    const q = form.questions[index]
    if (!q.questionType || !q.question?.trim() || !Number.isFinite(q.fullScore) || q.fullScore < 1) {
      ElMessage.warning(`请填写第 ${index + 1} 道题的题型、题目和分值`)
      return false
    }
  }
  return true
}

// 项目里的 request.exam.post 应返回 Result 对象：{ code: 200, data: [...] }
const isSuccess = (res) => String(res?.code) === '200'
const getScore = (scoreKey, questionIndex) => scores.value[questionIndex]?.[scoreKey] ?? '--'
const resetScores = () => {
  scores.value = form.questions.map(() => ({ score1: null, score2: null }))
}

// AI答题 Python 的返回结构：
// [{ studentId: '0001', answers: [{ questionId: '01', answer: '...' }, ...] }, ...]
async function generateAnswer() {
  if (busy.value) return
  if (!validateQuestions()) return

  if (typeof examApi.aiAnswer !== 'function') {
    ElMessage.error('请在 src/api/exam.js 中导出 aiAnswer 接口')
    return
  }

  answerLoading.value = true
  try {
    const requestData = {
      questions: buildQuestions(),
      students: students.map(student => ({ studentId: student.id }))
    }

    const res = await examApi.aiAnswer(requestData)
    console.log('AI生成作答返回：', res)

    if (!isSuccess(res)) {
      ElMessage.error(res?.msg || res?.message || 'AI生成作答失败')
      return
    }
    if (!Array.isArray(res.data) || res.data.length === 0) {
      ElMessage.error('AI生成作答返回格式不正确：data 应当是学生列表')
      return
    }

    let updated = 0
    for (const studentResult of res.data) {
      const student = students.find(s => s.id === String(studentResult?.studentId))
      if (!student || !Array.isArray(studentResult.answers)) continue

      for (const item of studentResult.answers) {
        const index = form.questions.findIndex((_, i) => questionId(i) === normalizeId(item.questionId))
        if (index < 0 || item.answer === null || item.answer === undefined) continue

        form.questions[index][student.answerKey] = String(item.answer)
        updated++
      }
    }

    if (updated === 0) {
      ElMessage.error('AI结果已返回，但未匹配到学生ID或题目ID，请查看控制台')
      return
    }

    resetScores() // 作答发生变化，旧的判题分数作废
    if (updated === students.length * form.questions.length) {
      ElMessage.success('AI生成作答完成，已填入两名学生的答案')
    } else {
      ElMessage.warning(`成功填入 ${updated} 项答案，部分作答未返回`)
    }
  } catch (error) {
    console.error('AI生成作答失败：', error)
    ElMessage.error('AI生成作答请求失败，请查看控制台或 Network 响应')
  } finally {
    answerLoading.value = false
  }
}

async function handleJudge() {
  if (busy.value) return
  if (!validateQuestions()) return

  for (let i = 0; i < form.questions.length; i++) {
    if (!form.questions[i].answer1?.trim() || !form.questions[i].answer2?.trim()) {
      ElMessage.warning(`请先填写第 ${i + 1} 道题的两名学生作答`)
      return
    }
  }

  if (typeof examApi.aiJudge !== 'function') {
    ElMessage.error('请检查 src/api/exam.js 是否导出 aiJudge 接口')
    return
  }

  judgeLoading.value = true
  resetScores()
  try {
    const requestData = {
      questions: buildQuestions(),
      students: students.map(student => ({
        studentId: student.id,
        answers: form.questions.map((q, index) => ({
          questionId: questionId(index),
          answer: q[student.answerKey]
        }))
      }))
    }

    const res = await examApi.aiJudge(requestData)
    console.log('AI判题返回：', res)

    if (!isSuccess(res)) {
      ElMessage.error(res?.msg || res?.message || 'AI判题失败')
      return
    }
    if (!Array.isArray(res.data)) {
      ElMessage.error('AI判题返回格式不正确：data 应当是评分列表')
      return
    }

    let updated = 0
    for (const studentResult of res.data) {
      const student = students.find(s => s.id === String(studentResult?.studentId))
      if (!student || !Array.isArray(studentResult.scores)) continue

      for (const item of studentResult.scores) {
        const index = form.questions.findIndex((_, i) => questionId(i) === normalizeId(item.questionId))
        if (index < 0 || item.score === null || item.score === undefined) continue

        scores.value[index][student.scoreKey] = item.score
        updated++
      }
    }

    if (updated === students.length * form.questions.length) {
      ElMessage.success('AI判题完成')
    } else if (updated > 0) {
      ElMessage.warning(`已显示 ${updated} 项评分，但部分评分未返回`)
    } else {
      ElMessage.error('AI判题已返回，但未匹配到学生ID或题目ID')
    }
  } catch (error) {
    console.error('AI判题失败：', error)
    ElMessage.error('AI判题请求失败，请查看控制台或 Network 响应')
  } finally {
    judgeLoading.value = false
  }
}

function handleReset() {
  if (busy.value) return
  studentList.value = []
  kwaDialogVisible.value = false
  activeQuestionIndex.value = -1
  subjectiveCount.value = 1
  objectiveCount.value = 1
  form.questions = defaultQuestions()
  resetScores()
}
const showAllStudents = async () => {
  if (busy.value || !validateQuestions()) return
  if (typeof examApi.aiAnswer !== 'function' || typeof examApi.aiJudge !== 'function') {
    ElMessage.error('请检查aiAnswer和aiJudge接口是否已导出')
    return
  }
  studentDialogVisible.value = true
  studentLoading.value = true
  studentList.value = Array.from({ length: CNT }, (_, i) => ({
    studentId: String(i + 1).padStart(4, '0'),
    answers: form.questions.map(() => ''),
    scores: form.questions.map(() => '等待评分'),
    total: '--'
  }))
  try {
    const questions = buildQuestions()
    const students = studentList.value.map(row => ({ studentId: row.studentId }))
    ElMessage.info(`正在生成${CNT}名学生作答...`)
    const answerRes = await examApi.aiAnswer({ questions, students })
    if (!isSuccess(answerRes) || !Array.isArray(answerRes.data)) {
      ElMessage.error('AI生成作答失败')
      return
    }
    const answerData = answerRes.data
    for (const student of answerData) {
      const row = studentList.value.find(item => item.studentId === String(student.studentId))
      if (!row || !Array.isArray(student.answers)) continue
      for (const answer of student.answers) {
        const index = questions.findIndex(q => q.questionId === normalizeId(answer.questionId))
        if (index >= 0) row.answers[index] = String(answer.answer ?? '')
      }
    }
    ElMessage.success(`${CNT}名学生作答生成完成，开始评分`)
    const judgeRes = await examApi.aiJudge({ questions, students: answerData })
    if (!isSuccess(judgeRes) || !Array.isArray(judgeRes.data)) {
      ElMessage.error('AI评分失败')
      return
    }
    for (const student of judgeRes.data) {
      const row = studentList.value.find(item => item.studentId === String(student.studentId))
      if (!row || !Array.isArray(student.scores)) continue
      for (const score of student.scores) {
        const index = questions.findIndex(q => q.questionId === normalizeId(score.questionId))
        if (index >= 0 && score.score !== null && score.score !== undefined && Number.isFinite(Number(score.score))) {
          row.scores[index] = Number(score.score)
        }
      }
      row.total = row.scores.every(score => typeof score === 'number')
          ? row.scores.reduce((sum, score) => sum + score, 0)
          : '--'
    }
    ElMessage.success(`${CNT}名学生评分完成`)
  } catch (error) {
    console.error(error)
    ElMessage.error('AI处理失败')
  } finally {
    studentLoading.value = false
  }
}
// 沿用课程题库的getKwaList；出题使用同步接口questionGenTest。
const kwaDialogVisible = ref(false)
const kwaLoading = ref(false)
const kwaList = ref([])
const activeQuestionIndex = ref(-1)
const kwaLoadSucceeded = ref(false)
const draftKwaIds = ref([])
const questionGenerating = ref(false)
const busy = computed(() => questionGenerating.value || answerLoading.value || judgeLoading.value || studentLoading.value)
const kwaName = id => kwaList.value.find(k => String(k.kwaId) === String(id))?.kwaName || String(id)

async function applyQuestionCounts() {
  if (busy.value) return
  const objective = objectiveCount.value
  const subjective = subjectiveCount.value
  if (![objective, subjective].every(n => Number.isSafeInteger(n) && n >= 0) || objective + subjective < 1) {
    return ElMessage.warning('数量必须为非负整数，且总数大于0')
  }
  const oldObjective = form.questions.filter(q => q.questionType !== 5)
  const oldSubjective = form.questions.filter(q => q.questionType === 5)
  const removed = [...oldObjective.slice(objective), ...oldSubjective.slice(subjective)]
  if (removed.length) {
    try {
      await ElMessageBox.confirm('减少题数会删除多余题目的内容、KWA和作答，是否继续？', '调整题数', { type: 'warning' })
    } catch { return }
  }
  const empty = type => ({ selectedKwaIds: [], generationError: '', questionType: type,
    fullScore: type === 5 ? 10 : 5, question: '', standardAnswer: '', scoringRubric: '', answer1: '', answer2: '' })
  form.questions = [
    ...Array.from({ length: objective }, (_, i) => oldObjective[i] || empty(1)),
    ...Array.from({ length: subjective }, (_, i) => oldSubjective[i] || empty(5))
  ]
  resetScores()
  studentList.value = []
  studentDialogVisible.value = false
}


async function openKwaDialog(index) {
  if (busy.value) return
  kwaDialogVisible.value = true
  activeQuestionIndex.value = index
  draftKwaIds.value = [...form.questions[index].selectedKwaIds]
  kwaLoadSucceeded.value = false
  if (typeof examApi.getKwaList !== 'function') {
    ElMessage.error('请在exam.js中导出getKwaList接口')
    return
  }
  kwaLoading.value = true
  try {
    const res = await examApi.getKwaList()
    if (!isSuccess(res) || !Array.isArray(res.data)) {
      ElMessage.error(res?.msg || '获取KWA失败')
      return
    }
    kwaList.value = res.data.map(k => ({ ...k, kwaId: String(k.kwaId) }))
    kwaLoadSucceeded.value = true
  } catch (error) {
    console.error(error)
    ElMessage.error('获取KWA失败')
  } finally {
    kwaLoading.value = false
  }
}
function confirmKwaSelection() {
  const question = form.questions[activeQuestionIndex.value]
  if (!question || !kwaLoadSucceeded.value) return
  question.selectedKwaIds = [...draftKwaIds.value]
  question.generationError = ''
  kwaDialogVisible.value = false
}
function normalizeQuestionType(value) {
  const map = { '0201': 1, '0202': 2, '0203': 3, '0204': 4, '0205': 5,
    '单选': 1, '单选题': 1, '多选': 2, '多选题': 2, '判断': 3, '判断题': 3,
    '填空': 4, '填空题': 4, '简答': 5, '简答题': 5 }
  return map[String(value)] || ([1, 2, 3, 4, 5].includes(Number(value)) ? Number(value) : 5)
}
async function generateQuestions() {
  if (busy.value) return
  if (!form.questions.length) return ElMessage.warning('请先配置题目')
  const missing = form.questions.findIndex(q => !q.selectedKwaIds.length)
  if (missing >= 0) return ElMessage.warning(`请先为第 ${missing + 1} 题选择KWA`)
  if (typeof examApi.questionGenTest !== 'function') {
    ElMessage.error('请在exam.js中导出questionGenTest接口')
    return
  }
  const objective = form.questions.filter(q => q.questionType !== 5).length
  const subjective = form.questions.length - objective
  if (objective !== objectiveCount.value || subjective !== subjectiveCount.value) {
    return ElMessage.warning('题目数量与当前配置不同，请先点击“按数量配置题目”，或检查各题题型')
  }
  const questionConfigs = form.questions.map((q, index) => ({
    questionId: questionId(index),
    type: q.questionType,
    selectedKwaIds: [...q.selectedKwaIds],
    kwaCoveragePolicy: 'REQUIRE_ALL_IN_ONE_QUESTION'
  }))
  questionGenerating.value = true
  try {
    // 新接口约定：后端逐题返回questionId、status及覆盖情况，不能按数组位置猜测对应关系。
    const res = await examApi.questionGenTest({
      objectiveQuestionCount: objective,
      subjectiveQuestionCount: subjective,
      questionCount: questionConfigs.length,
      questionConfigs
    })
    if (!isSuccess(res)) return ElMessage.error(res?.msg || res?.message || 'AI出题失败')
    if (!Array.isArray(res.data)) return ElMessage.error('接口应返回逐题生成结果数组')
    let generated = 0
    for (let index = 0; index < form.questions.length; index++) {
      const q = form.questions[index]
      const matches = res.data.filter(item => item && String(item.questionId) === questionId(index))
      const item = matches[0]
      if (matches.length !== 1) {
        q.generationError = '未返回唯一的本题结果，请检查后端是否已支持逐题配置'
        continue
      }
      if (item.status !== 'success') {
        const missingNames = Array.isArray(item.missingKwaIds) ? item.missingKwaIds.map(kwaName).join('、') : ''
        q.generationError = String(item.reason || '无法在同一道题中覆盖全部所选KWA，请调整选择后重试')
            + (missingNames ? `；未覆盖：${missingNames}` : '')
        continue
      }
      const covered = Array.isArray(item.coveredKwaIds) ? item.coveredKwaIds.map(String) : []
      const missingIds = q.selectedKwaIds.filter(id => !covered.includes(String(id)))
      const type = normalizeQuestionType(item.type)
      const score = Number(item.score)
      if (missingIds.length || (Array.isArray(item.missingKwaIds) && item.missingKwaIds.length)) {
        q.generationError = '所选KWA未全部覆盖或缺少覆盖信息，本题未替换，请调整KWA后重试'
        continue
      }
      if (!item.question?.trim() || type !== q.questionType || !Number.isFinite(score) || score < 1 || score > 100) {
        q.generationError = '返回的题目内容、题型或分值不符合本题配置，本题未替换'
        continue
      }
      Object.assign(q, {
        question: item.question,
        fullScore: score,
        standardAnswer: String(item.referenceAnswer ?? ''),
        scoringRubric: String(item.scoringRubric ?? ''),
        generationError: '', answer1: '', answer2: ''
      })
      scores.value[index] = { score1: null, score2: null }
      generated++
    }
    if (generated) {
      studentList.value = []
      studentDialogVisible.value = false
    }
    if (generated === form.questions.length) ElMessage.success(`已生成 ${generated} 道题目`)
    else ElMessage.warning(`成功生成 ${generated} 道题，其余题目保留原内容，请查看各题提示`)
  } catch (error) {
    console.error('AI出题失败：', error)
    ElMessage.error('AI出题失败，请检查接口和请求超时设置')
  } finally {
    questionGenerating.value = false
  }
}

</script>

<style scoped>
.kwa-hint { color: #909399; font-size: 13px; line-height: 1.6; }
.generation-warning { margin-bottom: 16px; }
.student-answer-content {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  line-height: 1.6;
  padding: 6px 0;
}

.ai-judge-page {
  width: 100%;
  padding: 20px;
  box-sizing: border-box;
}
.page-header { margin-bottom: 22px; }
.page-title { margin: 0; font-size: 22px; font-weight: 600; color: #303133; }
.page-subtitle { margin: 8px 0 0; font-size: 14px; color: #909399; }
.panel {
  background: #fafafa;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 20px;
  box-sizing: border-box;
}
.panel-title { margin: 0 0 18px; font-size: 18px; font-weight: 600; }
.question-panel { margin-bottom: 20px; }
.question-block, .answer-block {
  padding: 16px;
  margin-bottom: 16px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  background: #fff;
}
.question-block:last-child, .answer-block:last-child { margin-bottom: 0; }
.block-title { font-size: 15px; font-weight: 600; margin-bottom: 16px; }
.question-settings { display: flex; flex-wrap: wrap; gap: 0 22px; }
.setting-item { margin-bottom: 12px; }
.question-content { margin-bottom: 0; }
.students-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 20px;
  align-items: stretch;
}
.student-panel { min-width: 0; }
.answer-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  font-weight: 500;
  margin-bottom: 12px;
}
.score-text { color: #409eff; }
.button-area {
  margin-top: 24px;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.button-area .el-button { margin-left: 0; }
@media (max-width: 720px) {
  .ai-judge-page { padding: 12px; }
  .students-row { grid-template-columns: minmax(0, 1fr); }
  .panel { padding: 14px; }
}
.el-table{

  font-size:14px;

}
.waiting-text {
  color: #909399;
}

.detail-title {
  font-weight: 600;
  margin-bottom: 10px;
}

.detail-content {
  white-space: pre-wrap;
  line-height: 1.8;
  background: #f5f7fa;
  padding: 16px;
  border-radius: 6px;
  margin-bottom: 20px;
  overflow-wrap: anywhere;
}
.kwa-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; margin-bottom: 16px; }
.count-setting { display: flex; align-items: center; gap: 8px; }
.kwa-toolbar .el-button { margin-left: 0; }
.kwa-toolbar span { color: #909399; font-size: 14px; }
.selected-kwas { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
.kwa-options { min-height: 100px; }
.kwa-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; max-height: 350px; overflow-y: auto; }
.kwa-grid .el-checkbox { height: auto; margin-right: 0; white-space: normal; }
@media (max-width: 600px) { .kwa-grid { grid-template-columns: 1fr; } }
.answer-rubric-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: 16px;
  margin-top: 16px;
}

.reference-answer-item,
.scoring-rubric-item {
  min-width: 0;
  margin-bottom: 0;
}

@media (max-width: 720px) {
  .answer-rubric-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
