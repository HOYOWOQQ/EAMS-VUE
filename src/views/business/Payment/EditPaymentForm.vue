<template>
  <form @submit.prevent="submitForm">
    <div
      style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px"
    >
      <div>
        <label style="display: block; margin-bottom: 6px; font-weight: 500">
          學生姓名 *
        </label>
        <BaseInput
          :modelValue="paymentData?.studentName"
          type="text"
          :readonly="true"
        />
      </div>

      <div>
        <label style="display: block; margin-bottom: 6px; font-weight: 500">
          課程名稱 *
        </label>
        <BaseInput
          :modelValue="paymentData?.courseName"
          type="text"
          :readonly="true"
        />
      </div>

      <div>
        <label style="display: block; margin-bottom: 6px; font-weight: 500">
          預定繳費日期 *
        </label>
        <BaseInput v-model="form.due_date" type="date" />
      </div>

      <div>
        <label style="display: block; margin-bottom: 6px; font-weight: 500">
          課程開始日期 *
        </label>
        <BaseInput
          :modelValue="paymentData?.startDate ?? 'N/A'"
          type="date"
          :readonly="true"
        />
      </div>
      <div>
        <label style="display: block; margin-bottom: 6px; font-weight: 500">
          課程結束日期 *
        </label>
        <BaseInput
          :modelValue="paymentData?.endDate ?? 'N/A'"
          type="date"
          :readonly="true"
        />
      </div>

      <div>
        <label style="display: block; margin-bottom: 6px; font-weight: 500">
          課程費用 *
        </label>
        <BaseInput
          :modelValue="paymentData?.netAmount"
          type="text"
          :readonly="true"
        />
      </div>

      <div v-if="paymentItems.length">
        <label style="display: block; margin-bottom: 6px; font-weight: 500">
          課程科目 *
        </label>
        <ul style="list-style-type: none; padding-left: 0">
          <li
            v-for="(item, index) in paymentItems"
            :key="index"
            style="
              display: flex;
              justify-content: space-between;
              padding: 4px 0;
              border-bottom: 1px dashed #ccc;
            "
          >
            <span>{{ item.subjectName }}</span>
            <span>NT$ {{ item.amount }}</span>
          </li>
        </ul>
      </div>

      <div>
        <label style="display: block; margin-bottom: 6px; font-weight: 500">
          繳費狀態 *
        </label>
        <BaseSelect
          v-model="form.pay_status"
          :options="payStatusOptions"
          placeholder="請選擇繳費狀態"
        />
      </div>

      <section>
        <div>
          <label style="display: block; margin-bottom: 6px; font-weight: 500">
            折扣 *
          </label>
        </div>
        <div>
          <label style="display: block; margin-bottom: 6px; font-weight: 500">
            學費優惠</label
          >
          <BaseInput v-model="form.discount_scholar" type="number" />
        </div>
        <div>
          <label style="display: block; margin-bottom: 6px; font-weight: 500">
            兄弟姊妹折扣</label
          >
          <BaseInput v-model="form.discount_sibling" type="number" />
        </div>
        <div>
          <label style="display: block; margin-bottom: 6px; font-weight: 500">
            實收金額</label
          >
          <BaseInput v-model="form.net_amount" type="number" :readonly="true" />
        </div>
      </section>

      <div style="grid-column: 1 / -1">
        <label style="display: block; margin-bottom: 6px; font-weight: 500">
          備註</label
        >
        <BaseInput v-model="form.remark" placeholder="其他備註事項" />
      </div>

      <div class="form-actions">
        <BaseButton type="button" variant="secondary" @click="emit('close')">
          取消
        </BaseButton>
        <BaseButton type="submit" variant="primary">
          <template #icon><i class="bi bi-check-circle" /></template>
          確認修改
        </BaseButton>
      </div>
    </div>
  </form>
</template>

<script setup>
import { ref, watch, computed } from "vue";
import BaseInput from "@/components/base/BaseInput.vue";
import BaseButton from "@/components/base/BaseButton.vue";
import BaseSelect from "@/components/base/BaseSelect.vue"; // 確保你已經匯入 BaseSelect
import api from "@/api/fee/axios.js";

const props = defineProps({
  paymentData: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(["submitted", "close"]);

const form = ref({
  id: null,
  due_date: "",
  discount_scholar: "",
  discount_sibling: "",
  net_amount: "",
  remark: "",
  pay_status: "unpaid",
});

const paymentItems = ref([]);

const payStatusOptions = ref([
  { label: "未繳費", value: "unpaid" },
  { label: "部分繳費", value: "partial" },
  { label: "已繳費", value: "paid" },
  { label: "已退費", value: "refunded" },
]);

// 監聽父元件傳來的 paymentData 變動，並更新表單
watch(
  () => props.paymentData,
  (newData) => {
    if (newData) {
      form.value.id = newData.id;
      form.value.due_date = newData.payDate;
      form.value.due_date = newData.startDate;
      form.value.due_date = newData.endDate;
      form.value.discount_scholar = newData.discountScholar;
      form.value.discount_sibling = newData.discountSibling;
      form.value.net_amount = newData.netAmount;
      form.value.remark = newData.remark;

      // 預填 pay_status
      form.value.pay_status = newData.payStatus;

      // 假設 paymentData 裡面包含了 paymentItems 陣列
      paymentItems.value = newData.paymentItems || [];
    }
  },
  { immediate: true }
);

// 監聽折扣欄位變化，並計算實收金額
const originalAmount = computed(
  () => Number(props.paymentData?.netAmount) || 0
);
watch(
  [() => form.value.discount_scholar, () => form.value.discount_sibling],
  () => {
    const discount =
      Number(form.value.discount_scholar) + Number(form.value.discount_sibling);
    form.value.net_amount = Math.max(originalAmount.value - discount, 0);
  }
);

function submitForm() {
  // 1. 準備要發送的 DTO 物件
  //    這裡的欄位名稱和資料型態必須與後端 EditPaymentNoticeDTO 完全一致
  const dtoPayload = {
    id: form.value.id,
    payDate: form.value.due_date, // 前端 due_date 對應後端 payDate
    payStatus: form.value.pay_status, // 這裡假設編輯時狀態仍為 "unpaid"
    netAmount: form.value.net_amount,
    remark: form.value.remark,
  };

  // 3. 組合完整的 URL，包含路徑變數和查詢參數
  api
    .put(
      `/apiEditPayment/${form.value.id}`,
      dtoPayload // PUT 的 body
    )
    .then((result) => {
      console.log("完整 response:", result);

      if (result.success) {
        emit("submitted");
        emit("close");
        window.dispatchEvent(
          new CustomEvent("toast", {
            detail: { message: "編輯成功！", type: "success" },
          })
        );
      } else {
        throw new Error(result.message || "編輯失敗");
      }
    })
    .catch((err) => {
      console.log("編輯失敗", err);
      window.dispatchEvent(
        new CustomEvent("toast", {
          detail: { message: result.message, type: "error" },
        })
      );
    });
}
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
