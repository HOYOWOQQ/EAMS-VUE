<script setup>
import { onMounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import api from "@/api/fee/axios.js";

const route = useRoute();
const router = useRouter(); // ✅ 補上這行
const noticeNo = route.query.noticeNo;

const paymentStatus = ref("loading");
const paymentInfo = ref(null);

onMounted(async () => {
  const token = localStorage.getItem("jwtToken");
  if (token) {
    // 使用者已登入，導回個人繳費紀錄頁
    router.push("/Payment/StudentPayment");
  }

  console.log("👉 noticeNo = ", noticeNo);

  if (!noticeNo) {
    paymentStatus.value = "missing";
    return;
  }

  try {
    const response = await api.get(`/ecpay/check-payment-status`, {
      params: { noticeNo },
    });

    console.log(response);

    if (response.success) {
      paymentStatus.value = response.status; // paid / unpaid
      paymentInfo.value = response;
    } else {
      paymentStatus.value = "notfound";
    }
  } catch (err) {
    console.error("查詢錯誤", err);
    paymentStatus.value = "error";
  }
});
</script>

<template>
  <div class="container mt-5">
    <h2>付款結果</h2>

    <div v-if="paymentStatus === 'loading'">載入中...</div>
    <div v-else-if="paymentStatus === 'paid'">
      ✅ 付款成功！<br />
      感謝 {{ paymentInfo.studentName }} 完成繳費！金額：${{
        paymentInfo.amount
      }}
    </div>
    <div v-else-if="paymentStatus === 'unpaid'">
      ⚠️ 尚未付款完成，請洽管理員
    </div>
    <div v-else-if="paymentStatus === 'notfound'">❌ 查無此繳費單</div>
    <div v-else-if="paymentStatus === 'missing'">❗ 缺少付款編號</div>
    <div v-else-if="paymentStatus === 'error'">❌ 查詢失敗，請稍後再試</div>
  </div>
</template>
