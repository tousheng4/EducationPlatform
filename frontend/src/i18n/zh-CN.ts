/**
 * Chinese (Simplified) UI text resource.
 * All user-visible Chinese strings should be referenced from here.
 * Do NOT hardcode Chinese strings directly in TSX component files.
 */

export const zhCN = {
  common: {
    loading: '加载中...',
    save: '保存',
    cancel: '取消',
    confirm: '确认',
    delete: '删除',
    edit: '编辑',
    submit: '提交',
    search: '搜索',
    reset: '重置',
    back: '返回',
    next: '下一步',
    prev: '上一步',
    close: '关闭',
    refresh: '刷新',
    export: '导出',
    import: '导入',
    upload: '上传',
    download: '下载',
    view: '查看',
    detail: '详情',
    status: '状态',
    action: '操作',
    success: '成功',
    failed: '失败',
    unknown: '未知',
    noData: '暂无数据',
    required: '必填项',
  },

  auth: {
    login: '登录',
    logout: '退出登录',
    loginTitle: '课程思政智能教学辅助平台',
    loginSubtitle: '请使用您的账号登录',
    username: '用户名',
    password: '密码',
    usernamePlaceholder: '请输入用户名',
    passwordPlaceholder: '请输入密码',
    loginBtn: '登录',
    loginFailed: '用户名或密码错误',
    sessionExpired: '登录已过期，请重新登录',
    unauthorized: '无权访问此页面',
  },

  nav: {
    home: '首页',
    dashboard: '仪表板',
    courses: '课程',
    resources: '资源',
    chat: '智能问答',
    surveys: '问卷',
    reviews: '审核',
    users: '用户管理',
    systemHealth: '系统状态',
    settings: '设置',
  },

  role: {
    STUDENT: '学生',
    TEACHER: '教师',
    COURSE_ADMIN: '课程管理员',
    SYS_ADMIN: '系统管理员',
  },

  student: {
    home: '学习首页',
    myCourses: '我的课程',
    chatTitle: '智能问答',
    chatPlaceholder: '请输入您的问题...',
    chatSend: '发送',
    chatNewSession: '新对话',
    citations: '参考来源',
    noEvidence: '未找到相关依据，该问题暂无资料支撑。',
    outOfScope: '该问题超出课程范围，请提问与课程相关的内容。',
    answerFailed: '问答服务暂时不可用，请稍后重试。',
  },

  teacher: {
    dashboard: '教学工作台',
    uploadResource: '上传资源',
    resourceTitle: '资源标题',
    resourceFile: '选择文件',
    resourceCourse: '所属课程',
    resourceSection: '所属章节',
    resourceDescription: '资源说明',
    uploadSuccess: '上传成功，等待审核',
    uploadFailed: '上传失败，请重试',
    supportedFormats: '支持格式：PDF、Word、PowerPoint、TXT、Markdown',
  },

  review: {
    title: '资源审核',
    pending: '待审核',
    approved: '已通过',
    rejected: '已拒绝',
    approve: '通过',
    reject: '拒绝',
    comment: '审核意见',
    commentPlaceholder: '请输入审核意见（拒绝时必填）',
    approveSuccess: '审核通过',
    rejectSuccess: '已拒绝',
    processingStatus: 'AI处理状态',
  },

  processingStatus: {
    NOT_PROCESSED: '未处理',
    PROCESSING: '处理中',
    SUCCESS: '处理成功',
    FAILED: '处理失败',
  },

  reviewStatus: {
    PENDING: '待审核',
    APPROVED: '已通过',
    REJECTED: '已拒绝',
  },

  survey: {
    title: '问卷调查',
    create: '创建问卷',
    publish: '发布',
    close: '关闭',
    draft: '草稿',
    published: '已发布',
    closed: '已关闭',
    anonymous: '匿名问卷',
    submit: '提交问卷',
    submitSuccess: '问卷提交成功',
    alreadySubmitted: '您已提交过此问卷',
  },

  system: {
    healthTitle: '系统状态',
    database: '数据库',
    aiService: 'AI 服务',
    backend: '后端服务',
    connected: '连接正常',
    disconnected: '连接异常',
    degraded: '部分降级',
    unknown: '状态未知',
    lastChecked: '最后检查',
  },

  error: {
    '403': '您没有权限访问此页面',
    '404': '页面不存在',
    '500': '服务器内部错误，请稍后重试',
    networkError: '网络连接错误，请检查网络后重试',
    unknown: '发生未知错误',
  },
};

export type I18nKeys = typeof zhCN;
export default zhCN;
