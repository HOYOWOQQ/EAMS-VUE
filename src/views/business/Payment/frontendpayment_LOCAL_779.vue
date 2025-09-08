<template>
  <div class="container">
    <PageHeader title="繳費通知單" />

    <div v-if="loading" class="loading-spinner"></div>
    <p v-if="errorMessage" class="text-red-500 text-sm mt-4">
      {{ errorMessage }}
    </p>

    <BaseSection v-if="!loading && paymentDetails" title="繳費資訊">
      <p class="text-sm text-gray-600 mb-4">
        請確認以下繳費資訊，並點擊按鈕進行付款。
      </p>

      <div class="bg-gray-50 p-4 rounded-lg mb-6 border border-gray-200">
        <p class="text-gray-700 mb-2">
          <strong>通知單編號：</strong>
          <span id="noticeNo" class="font-medium text-gray-900">{{
            paymentDetails.noticeNo
          }}</span>
        </p>
        <p class="text-gray-700 mb-2">
          <strong>學生 姓名：</strong>
          <span id="studentId" class="font-medium text-gray-900">{{
            paymentDetails.studentName
          }}</span>
        </p>
        <p class="text-gray-700 mb-2">
          <strong>應繳金額：</strong>
          <span id="amount" class="font-medium text-red-600 text-lg"
            >NT$ {{ paymentDetails.netAmount }}</span
          >
        </p>
      </div>

      <BaseButton
        id="payButton"
        @click="initiateEcpayPayment"
        :disabled="payButtonDisabled"
        class="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg"
      >
        {{ payButtonText }}
      </BaseButton>
    </BaseSection>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import PageHeader from "@/components/base/PageTitleBar.vue";
import BaseButton from "@/components/base/BaseButton.vue";
import BaseSection from "@/components/base/BaseSection.vue";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/EAMS";

const loading = ref(true);
const errorMessage = ref("");
const paymentDetails = ref(null);
const payButtonDisabled = ref(false);
const payButtonText = ref("前往綠界付款");
let currentPaylink = "";

const fetchPaymentDetails = async (paylink) => {
  loading.value = true;
  errorMessage.value = "";
  paymentDetails.value = null;
  try {
    const res = await fetch(
      `${API_BASE}/api/payment/details?paylink=${encodeURIComponent(paylink)}`
    );
    if (!res.ok) {
      const msg = await res.json().catch(() => ({}));
      throw new Error(msg.error || `載入失敗 (${res.status})`);
    }
    const data = await res.json();
    paymentDetails.value = data;
  } catch (e) {
    errorMessage.value = e.message || "連結無效或已過期。";
  } finally {
    loading.value = false;
  }
};

const initiateEcpayPayment = async () => {
  if (!currentPaylink) return;
  payButtonDisabled.value = true;
  payButtonText.value = "處理中...";
  try {
    const res = await fetch(
      `${API_BASE}/payment/ecpayhtmlform?noticeNo=${encodeURIComponent(
        paymentDetails.value.noticeNo
      )}`
    );
    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(
        `啟動綠界付款失敗 (${res.status}): ${errorText || "未知錯誤"}`
      );
    }

    const htmlFormContent = await res.text();
    document.open();
    document.write(htmlFormContent);
    document.close();
  } catch (e) {
    errorMessage.value = e.message || "網路或伺服器錯誤，無法啟動付款。";
  } finally {
    payButtonDisabled.value = false;
    payButtonText.value = "前往綠界付款";
  }
};

onMounted(() => {
  const urlParams = new URLSearchParams(window.location.search);
  const paylink = urlParams.get("paylink");
  currentPaylink = paylink || "";
  if (currentPaylink) {
    fetchPaymentDetails(currentPaylink);
  } else {
    loading.value = false;
    errorMessage.value = "連結無效，請重新索取繳費連結。";
  }
});
</script>

<style scoped>
/* Scoped styles for this component */

body {
  font-family: "Inter", sans-serif;
  background-color: #f0f2f5;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  margin: 0;
}

.container {
  background-color: #ffffff;
  padding: 2.5rem;
  border-radius: 1rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 500px;
  text-align: center;
}

.loading-spinner {
  border: 4px solid rgba(0, 0, 0, 0.1);
  border-left: 4px solid #3b82f6;
  width: 30px;
  height: 30px;
  animation: spin 1s linear infinite;
  margin: 20px auto;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
</style>
