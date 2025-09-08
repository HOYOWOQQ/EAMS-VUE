<template>
  <form @submit.prevent="submitForm">
    <div
      style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px"
    >
      <!-- 基本資料 -->

      <div>
        <label style="display: block; margin-bottom: 6px; font-weight: 500"
          >學生姓名 *</label
        >

        <BaseSelect
          v-model="form.student_id"
          :options="students"
          placeholder="請選擇學生"
        />
      </div>

      <div>
        <label style="display: block; margin-bottom: 6px; font-weight: 500"
          >課程名稱 *</label
        >

        <BaseSelect
          v-model="form.course_id"
          :options="courses"
          placeholder="請選擇課程"
        />
      </div>
      <div>
        <label style="display: block; margin-bottom: 6px; font-weight: 500"
          >預定繳費日期 *</label
        >
        <BaseInput v-model="form.due_date" type="date" />
      </div>

      <div>
        <label style="display: block; margin-bottom: 6px; font-weight: 500"
          >課程開始日期 *</label
        >
        <BaseInput
          :modelValue="selectedCourse?.startDate ?? '尚未選擇課程'"
          type="date"
        />
      </div>
      <div>
        <label style="display: block; margin-bottom: 6px; font-weight: 500"
          >課程結束日期 *</label
        >

        <BaseInput
          :modelValue="selectedCourse?.endDate ?? '尚未選擇課程'"
          type="date"
        />
      </div>

      <!-- 課程科目與費用 -->
      <div>
        <label style="display: block; margin-bottom: 6px; font-weight: 500"
          >課程費用 *</label
        >
        <BaseInput
          :modelValue="selectedCourse?.fee ?? '尚未選擇課程'"
          type="text"
        />
      </div>

      <div v-if="courseSubjects.length">
        <label style="display: block; margin-bottom: 6px; font-weight: 500"
          >課程科目 *</label
        >
        <ul style="list-style-type: none; padding-left: 0">
          <li
            v-for="subject in courseSubjects"
            :key="subject.subjectId"
            style="
              display: flex;
              justify-content: space-between;
              padding: 4px 0;
              border-bottom: 1px dashed #ccc;
            "
          >
            <span>{{ subject.subjectName }}</span>
          </li>
        </ul>
      </div>

      <!-- 折扣 -->
      <section>
        <div>
          <label style="display: block; margin-bottom: 6px; font-weight: 500"
            >折扣 *</label
          >
        </div>

        <div>
          <label style="display: block; margin-bottom: 6px; font-weight: 500"
            >學費優惠</label
          >
          <BaseInput v-model="form.discount_scholar" type="number" />
        </div>

        <div>
          <label style="display: block; margin-bottom: 6px; font-weight: 500"
            >兄弟姊妹折扣</label
          >
          <BaseInput v-model="form.discount_sibling" type="number" />
        </div>

        <div>
          <label style="display: block; margin-bottom: 6px; font-weight: 500"
            >實收金額</label
          >

          <BaseInput v-model="form.net_amount" type="number" :readonly="true" />
        </div>
      </section>

      <!-- 備註 -->
      <div style="grid-column: 1 / -1">
        <label style="display: block; margin-bottom: 6px; font-weight: 500"
          >備註</label
        >
        <BaseInput v-model="form.remark" placeholder="其他備註事項" />
      </div>

      <!-- 按鈕 -->
      <div class="form-actions">
        <BaseButton type="button" variant="secondary" @click="emit('close')"
          >取消</BaseButton
        >
        <BaseButton type="submit" variant="primary">
          <template #icon><i class="bi bi-check-circle" /></template>
          確認創建
        </BaseButton>
      </div>
    </div>
  </form>
</template>

<script setup>
import { ref, reactive, watch, computed } from "vue";
import BaseInput from "@/components/base/BaseInput.vue";
import BaseButton from "@/components/base/BaseButton.vue";
import BaseSelect from "@/components/base/BaseSelect.vue";
import api from "@/api/fee/axios.js";

const emit = defineEmits(["submitted", "close"]);

//這是for 新增表單
const form = ref({
  student_id: "",
  course_id: "",
  due_date: "",
  start_date: "",
  end_date: "",
  discount_scholar: "",
  discount_sibling: "",
  net_amount: "",
  remark: "",
});

const students = ref([]);
const courses = ref([]);
const subjects = ref([]);

const selectedSubject = ref("");
const amount = ref("");
const feeItems = ref([]);
const courseSubjects = ref([]);

//確定選擇到的courseid 存在
const selectedCourse = computed(() =>
  courses.value.find((c) => c.value === Number(form.value.course_id))
);

watch(
  [
    () => selectedCourse.value?.fee,
    () => form.value.discount_scholar,
    () => form.value.discount_sibling,
  ],

  () => {
    const fee = Number(selectedCourse.value?.fee) || 0;
    const discount =
      Number(form.value.discount_scholar) + Number(form.value.discount_sibling);
    form.value.net_amount = Math.max(fee - discount, 0);
  }
);

watch(
  () => form.value.course_id,
  (newCourseID) => {
    if (newCourseID) {
      fetchCourseSubjects(newCourseID);
    } else {
      courseSubjects.value = [];
    }
  }
);

function fetchCourseSubjects(courseId) {
  fetch(
    `http://localhost:8080/EAMS/api/course/subjectByCourse?courseId=${courseId}`
  )
    .then((res) => res.json())
    .then((data) => {
      console.log("課程科目資料: ", data.data);
      courseSubjects.value = data.data.map((s) => ({
        subjectName: s.name,
        subjectId: s.id,
      }));
    })
    .catch((err) => {
      console.error("取得課程科目失敗", err);
      courseSubjects.value = [];
      window.dispatchEvent(
        new CustomEvent("toast", {
          detail: { message: "取得課程科目失敗", type: "error" },
        })
      );
    });
}

// function addItem() {
//   const subject = subjects.value.find((s) => s.value === selectedSubject.value);
//   if (!subject || !amount.value) return;
//   feeItems.value.push({
//     subjectId: subject.value,
//     subjectName: subject.label,
//     amount: amount.value,
//   });
//   selectedSubject.value = "";
//   amount.value = "";
// }

// function removeItem(index) {
//   feeItems.value.splice(index, 1);
// }

function submitForm() {
  if (!courseSubjects.value.length) {
    window.dispatchEvent(
      new CustomEvent("toast", {
        detail: { message: "請至少添加一個費用項目", type: "error" },
      })
    );
    return;
  }

  const payload = {
    student_id: Number(form.value.student_id),
    course_id: Number(form.value.course_id),
    start_date: selectedCourse.value?.startDate,
    end_date: selectedCourse.value?.endDate,
    due_date: form.value.due_date,
    discount_scholar: form.value.discount_scholar,
    discount_sibling: form.value.discount_sibling,
    net_amount: Number(form.value.net_amount),
    remark: form.value.remark,
    paymentItems: courseSubjects.value.map((item) => ({
      subjectId: Number(item.subjectId),
      amount: "",
      payStatus: "unpaid",
      remark: "",
      paydate: form.value.due_date,
    })),
  };

  api
    .post(`apicreatePayment`, payload)
    .then((result) => {
      if (result.success) {
        emit("submitted");
        emit("close");
        window.dispatchEvent(
          new CustomEvent("toast", {
            detail: { message: "創建成功！", type: "success" },
          })
        );
      } else {
        throw new Error(result.message || "創建失敗");
      }
    })
    .catch((err) => {
      console.error("創建失敗", err);
      window.dispatchEvent(
        new CustomEvent("toast", {
          detail: { message: err.message, type: "error" },
        })
      );
    });
}

// 初始化資料

fetch("http://localhost:8080/EAMS/api/member/student/all")
  .then((res) => res.json())
  .then((data) => {
    console.log("學生資料 :", data);
    students.value = data.data.map((s) => ({
      label: s.name,
      value: s.id,
    }));
  });

fetch("http://localhost:8080/EAMS/api/course/all")
  .then((res) => res.json())
  .then((data) => {
    console.log("課程資料 :", data);
    courses.value = data.data.map((c) => ({
      label: c.name,
      value: c.id,
      fee: c.fee,
      startDate: c.startDate,
      endDate: c.endDate,
    }));
  });

fetch("http://localhost:8080/EAMS/api/course/subject/all")
  .then((res) => res.json())
  .then((data) => {
    console.log("科目資料 :", data);
    subjects.value = data.data.map((s) => ({ label: s.name, value: s.id }));
  });
</script>

<style scoped>
.form-section-title {
  font-weight: 600;
  margin: 1.5rem 0 0.5rem;
}
.form-row {
  display: flex;
  gap: 1rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
}
.fee-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #f3f4f6;
  padding: 0.75rem 1rem;
  margin-bottom: 0.5rem;
  border-radius: 8px;
}
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
  margin-top: 2rem;
}
</style>
