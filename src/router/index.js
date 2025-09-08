import { createRouter, createWebHistory } from "vue-router";
import MainLayout from "../components/Layout/MainLayout.vue"; // ← 路徑檢查

import Course from "../views/business/Course/CourseManager.vue";
import CourseSchedule from "../views/business/Course/CourseSchedule.vue";
import StudentEnroll from "../views/business/Course/StudentEnroll.vue";
import EnrollManager from "../views/business/Course/EnrollManager.vue";
import NoticeManager from "../views/business/Course/NoticeManager.vue";
import StudentDashboard from "../views/business/Course/StudentDashboard.vue";
import TeacherDashboard from "../views/business/Course/TeacherDashboard.vue";
import PersonApproval from "../views/admin/log/personApproval.vue";

import myAttendance from "../views/business/Attendance/myAttendance.vue";
import teacherSearch from "../views/business/Attendance/teacherSearch.vue";
import teacherRollCall from "../views/business/Attendance/teacherRollCall.vue";
import attendanceAnalyticsView from "../views/business/Attendance/attendanceAnalyticsView.vue";

import adminWallet from "../views/business/Wallet/adminWallet.vue";
import AdminOverview from "../views/business/Payment/AdminOverview.vue";
import payment from "../views/business/Payment/payment.vue";
import frontendpayment from "../views/business/Payment/frontendpayment.vue";
import PaymentResultPage from "../views/business/Payment/PaymentResultPage.vue";
import StudentPayment from "../views/business/Payment/StudentPayment.vue";
import login from "../components/Common/login.vue"; // 登入頁面

import scholarship from '../views/business/scholarship/frontendScholarshipView.vue'
import wallet from '../views/business/Wallet/studentWallet.vue'



import Exam from "../views/business/score/Exam.vue";
import InsertScore from "@/views/business/score/InsertScore.vue";
import ExamResult from "@/views/business/score/ExamResult.vue";
import QuestionBank from "../views/business/score/QuestionBank.vue";
import ExamAttemptRunner from "@/views/business/score/ExamAttemptRunner.vue";
import StudentMyPapers from "@/views/business/score/StudentMyPapers.vue";

import profile from "../views/business/Member/MemberProfile.vue";
import MemberList from "../views/business/Member/MemberList.vue";
import ResetPassword from "../views/business/Member/ResetPassword.vue";
import ChangePassword from "../views/business/Member/ChangePassword.vue";
import VerifyResult from "../views/business/Member/VerifyResult.vue";
import StudentList from "../views/business/Member/StudentList.vue";
import TeacherList from "../views/business/Member/TeacherList.vue";

import UserPermissionManagement from "../views/admin/security/UserPermissionManagement.vue";
import log from "../views/admin/log/log.vue";
import systemSetting from "../views/admin/system/systemSetting.vue";
import approval from "../views/admin/log/approval.vue";
import systemEvents from "../views/admin/system/SystemEvents.vue";
import systemDashboard from "../views/admin/system/SystemDashboard.vue";
import SystemAdministration from "../views/admin/system/SystemAdministration.vue";
import ReportGenerator from "../views/business/Course/ReportGenerator.vue";

import ChatPage from "../views/business/Chat/ChatPage.vue";
// ...其它頁面import

import adminMainLayout from "../components/Layout/adminMainLayout.vue";

const routes = [
  { path: "/login", component: login },
  // { path: "/jwt-login", component: loginJWT },
  { path: "/verify-result", component: VerifyResult },
  { path: "/reset-password", component: ResetPassword },
  {
    path: "/verifyEmail",
    redirect: (to) =>
      `/verify-result?id=${to.query.id}&token=${to.query.token}`,
  },
  {
    path: "/resetPassword",
    redirect: (to) =>
      `/reset-password?id=${to.query.id}&token=${to.query.token}`,
  },
  {
    path: "/",
    component: MainLayout, // ← 這個是你包住全站 header/sidebar 的 layout
    children: [
      {
        path: "",
        name: "Home",
        beforeEnter: (to, from, next) => {
          try {
            const userInfo = JSON.parse(localStorage.getItem("userInfo"));
            const role = userInfo.role;

            switch (role) {
              case "student":
                next("/student-dashboard");
                break;
              case "teacher":
                next("/teacher-dashboard");
                break;
              default:
                next("/login");
            }
          } catch (error) {
            console.error("解析使用者資訊失敗:", error);
            next("/login");
          }
        },
      },

      { path: "course/manage", component: Course },
      { path: "course/schedule", component: CourseSchedule },
      { path: "course/enroll", component: StudentEnroll },
      { path: "course/enroll-manager", component: EnrollManager },
      { path: "report-generator", component: ReportGenerator },
      { path: "student-dashboard", component: StudentDashboard },
      { path: "teacher-dashboard", component: TeacherDashboard },
      { path: "person-approval", component: PersonApproval },

      { path: "notice-manager", component: NoticeManager },

      { path: "attendance/myAttendance", component: myAttendance },
      { path: "attendance/teacherSearch", component: teacherSearch },
      { path: "attendance/teacherRollCall", component: teacherRollCall },
      {
        path: "attendance/attendanceAnalyticsView",
        component: attendanceAnalyticsView,
      },

      { path: 'AdminRevenueview', component: AdminOverview },
      { path: 'payment', component: payment },
      { path: 'payment/frontendpayment', component: frontendpayment },
      { path: 'payment/success', component: PaymentResultPage },
      { path: 'payment/StudentPayment', component: StudentPayment },
      { path: 'scholarship', component: scholarship },
      { path: 'wallet/student', component: wallet },
      { path: 'wallet/backend', component: adminWallet },
      
      
      { path: "score/exam", component: Exam },
{ path: "score/input", component: ExamResult },
{ path: "score/batch-insert", component: InsertScore },
{ path: "/question-bank", component: QuestionBank },
{ path: "/student/my-papers", component: StudentMyPapers },
{ path: "/exam/attempt", component: ExamAttemptRunner },


      { path: "profile", component: profile },

      { path: "reset-password", component: ResetPassword },
      { path: "change-password", component: ChangePassword },
      { path: "student-management", component: StudentList },
      { path: "teacher-management", component: TeacherList },

      {
        path: "/notices",
        name: "NoticeList",
        component: () => import("@/views/business/Notice/NoticeList.vue"),
      },
      {
        path: "/notice/:id",
        name: "NoticeDetail",
        component: () => import("@/views/business/Notice/NoticeDetail.vue"),
      },
      {
        path: "/chat",
        name: "Chat",
        component: ChatPage,
        meta: { requiresAuth: true },
      },
    ],
  },
  {
    path: "/admin",
    component: adminMainLayout,
    children: [
      { path: "", component: systemDashboard },
      { path: "log", component: log },
      { path: "system/setting", component: systemSetting },
      { path: "approval", component: approval },
      { path: "userpermissions", component: UserPermissionManagement },
      { path: "system/events", component: systemEvents },
      { path: "system/administration", component: SystemAdministration },
      { path: "member/list", component: MemberList },
    ],
  },
  // 其它路徑...
];
export default createRouter({
  history: createWebHistory(),
  routes,
});
