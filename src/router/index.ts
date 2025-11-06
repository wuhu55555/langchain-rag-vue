import { createRouter, createWebHistory } from 'vue-router'
import ChatBot from '@/components/ChatBot.vue'
import DocumentManage from '@/views/DocumentManage.vue'
import QuestionRegistration from '@/views/QuestionRegistration.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'chat',
      component: ChatBot,
      meta: {
        title: '聊天问答',
      },
    },
    {
      path: '/documents',
      name: 'documents',
      component: DocumentManage,
      meta: {
        title: '文档管理',
      },
    },
    {
      path: '/registrations',
      name: 'registrations',
      component: QuestionRegistration,
      meta: {
        title: '问题登记',
      },
    },
  ],
})

// 路由守卫 - 设置页面标题
router.beforeEach((to, _from, next) => {
  if (to.meta.title) {
    document.title = `${to.meta.title} - 公司制度问答助手`
  }
  next()
})

export default router
