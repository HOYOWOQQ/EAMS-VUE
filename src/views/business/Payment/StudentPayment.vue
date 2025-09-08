<template>
  <section class="scholarship-page">
    <div class="wallet-summary">
      可用錢包餘額：<b>${{ wallet.balance.toLocaleString() }}</b>
      <button class="link-btn" @click="goWallet">查看錢包明細</button>
    </div>
    <div class="payment-container">
      <h2 class="title">🧾 我的繳費紀錄</h2>

      <div v-if="paymentList.length === 0" class="empty">尚無繳費紀錄</div>

      <div v-else>
        <table class="payment-table">
          <thead>
            <tr>
              <th>通知單編號</th>
              <th>課程名稱</th>
              <th>應繳金額</th>
              <th>繳費狀態</th>
              <th>繳費期限</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in pagedData" :key="item.id">
              <td>{{ item.noticeNo }}</td>
              <td>{{ item.courseName }}</td>
              <td>
                ${{ formatCurrency(item.netAmount) }}
                <!-- 已付款：顯示折抵與實付 -->
                <div
                  v-if="
                    Number(item.walletUsedAmount) > 0 &&
                    item.payStatus === 'paid'
                  "
                  class="sub-line"
                >
                  折抵 ${{ formatCurrency(item.walletUsedAmount) }}
                  <span class="sep">→</span>
                  實付 ${{
                    formatCurrency(
                      Number(item.netAmount) - Number(item.walletUsedAmount)
                    )
                  }}
                </div>

                <!-- 未付款（當次有打開折抵 modal 並輸入金額）：顯示本次應付 -->
                <div
                  v-else-if="
                    plannedDeduct[item.noticeNo] > 0 &&
                    item.payStatus === 'unpaid'
                  "
                  class="sub-line"
                >
                  本次應付 ${{
                    formatCurrency(
                      Number(item.netAmount) - plannedDeduct[item.noticeNo]
                    )
                  }}
                </div>
              </td>
              <td :class="statusClass(item.payStatus)">
                {{ translateStatus(item.payStatus) }}
              </td>
              <td>{{ item.payDate }}</td>
              <td>
                <button @click="viewDetail(item)">查看</button>
                <a
                  v-if="item.payStatus === 'unpaid'"
                  href="#"
                  @click.prevent="onPayNow(item)"
                >
                  立即繳費
                </a>
              </td>
            </tr>
          </tbody>
        </table>

        <div class="pagination">
          <button :disabled="page === 1" @click="page--">上一頁</button>
          <span>第 {{ page }} / {{ totalPages }} 頁</span>
          <button :disabled="page >= totalPages" @click="page++">下一頁</button>
        </div>
      </div>

      <!-- 詳細資料 Modal -->
      <div
        v-if="selectedItem"
        class="modal-overlay"
        @click.self="selectedItem = null"
      >
        <div class="modal">
          <h3>🔍 詳細資料</h3>
          <p><strong>學生：</strong>{{ selectedItem.studentName }}</p>
          <p><strong>課程：</strong>{{ selectedItem.courseName }}</p>
          <p><strong>通知單編號：</strong>{{ selectedItem.noticeNo }}</p>
          <p>
            <strong>金額：</strong> ${{
              formatCurrency(selectedItem.netAmount)
            }}
          </p>
          <p>
            <strong>狀態：</strong>{{ translateStatus(selectedItem.payStatus) }}
          </p>
          <p><strong>期限：</strong>{{ selectedItem.payDate }}</p>
          <p><strong>備註：</strong>{{ selectedItem.remark || "無" }}</p>
          <button @click="selectedItem = null">關閉</button>
        </div>
      </div>

      <!-- 錢包折抵 Modal -->
      <div
        v-if="showWalletModal"
        class="modal-overlay"
        @click.self="closeWalletModal"
      >
        <div class="modal">
          <h3>💰 使用錢包折抵</h3>
          <p class="mb-1">
            錢包餘額：<b>${{ formatCurrency(wallet.balance) }}</b>
          </p>
          <p class="mb-3">
            帳單金額：<b
              >${{ formatCurrency(currentNotice?.amountPayable || 0) }}</b
            >
          </p>

          <label class="block mb-1">折抵金額（不得超過餘額與帳單金額）</label>
          <input
            type="number"
            min="0"
            :max="maxDeduct"
            v-model.number="walletDeduct"
            @input="onDeductInput"
            class="border rounded w-full p-2 mb-2"
            placeholder="輸入欲折抵金額"
          />

          <small class="text-gray-600 block mb-3">
            可折抵上限：${{ formatCurrency(maxDeduct) }}
          </small>

          <div class="mb-4">
            折抵後應付：<b>${{ formatCurrency(finalToPay) }}</b>
          </div>

          <div class="flex justify-end gap-2">
            <button @click="closeWalletModal">取消</button>
            <button @click="confirmWalletDeduct" :disabled="loading">
              {{ finalToPay === 0 ? "確認扣款" : "前往付款" }}
            </button>
          </div>

          <p v-if="errorMsg" class="text-red-600 mt-3">{{ errorMsg }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import api from "@/api/fee/axios";

const paymentList = ref([]);
const page = ref(1);
const pageSize = 8;
const selectedItem = ref(null);

const router = useRouter();

function goWallet() {
  router.push("/wallet/student");
}

// ---- 錢包折抵相關 ----
const showWalletModal = ref(false);
const wallet = ref({ balance: 0 });
const walletDeduct = ref(0);
const currentNotice = ref(null); // { noticeNo, amountPayable }
const finalToPay = ref(0);
const loading = ref(false);
const errorMsg = ref("");
const plannedDeduct = ref({});

// 分頁
const pagedData = computed(() => {
  const start = (page.value - 1) * pageSize;
  return paymentList.value.slice(start, start + pageSize);
});
const totalPages = computed(() =>
  Math.ceil(paymentList.value.length / pageSize)
);

// 狀態顯示
function translateStatus(status) {
  return (
    {
      unpaid: "待繳中",
      partial: "部分繳納",
      paid: "已繳清",
      refunded: "已退費",
    }[status] || status
  );
}
function statusClass(status) {
  return {
    unpaid: "status-unpaid",
    paid: "status-paid",
    partial: "status-partial",
    refunded: "status-refunded",
  }[status];
}
function viewDetail(item) {
  selectedItem.value = item;
}
function formatCurrency(n) {
  const num = Number(n || 0);
  return num.toLocaleString();
}

// ========== 核心：先問後端是否需要折抵 ==========
async function onPayNow(item) {
  errorMsg.value = "";
  loading.value = true;

  try {
    // 你的 axios instance 目前回傳 data 本體（非 {data}）
    const payIntent = await api.get("/payment/pay-intent", {
      params: { noticeNo: item.noticeNo },
    });

    if (payIntent.needModal) {
      // 後端已查好餘額/金額，前端只負責顯示 modal
      currentNotice.value = {
        noticeNo: payIntent.noticeNo,
        amountPayable: Number(payIntent.amount || 0),
      };
      wallet.value.balance = Number(payIntent.balance || 0);
      walletDeduct.value = 0;
      finalToPay.value = currentNotice.value.amountPayable;
      showWalletModal.value = true;
    } else {
      // 無餘額 → 直接走綠界
      await startEcpay(0, item.noticeNo);
    }
  } catch (e) {
    console.error(e);
    // 失敗時直接走綠界，避免阻塞
    await startEcpay(0, item.noticeNo);
  } finally {
    loading.value = false;
  }
}

const maxDeduct = computed(() =>
  Math.min(wallet.value.balance, currentNotice.value?.amountPayable ?? 0)
);

function onDeductInput() {
  const v = Number(walletDeduct.value) || 0;
  walletDeduct.value = Math.max(0, Math.min(v, maxDeduct.value));
  finalToPay.value =
    (currentNotice.value?.amountPayable ?? 0) - (walletDeduct.value || 0);
}

function closeWalletModal() {
  showWalletModal.value = false;
}

async function confirmWalletDeduct() {
  plannedDeduct.value[currentNotice.value.noticeNo] =
    Number(walletDeduct.value) || 0;
  showWalletModal.value = false;
  await startEcpay(walletDeduct.value);
}

// ========== 啟動綠界付款：沿用你現有 ecpayhtmlform 端點 ==========
async function startEcpay(deduct, noticeNoArg) {
  const noticeNo = noticeNoArg ?? currentNotice.value.noticeNo;
  try {
    const htmlFormContent = await api.get("/payment/ecpayhtmlform", {
      params: { noticeNo, walletDeduct: Number(deduct) || 0 },
      responseType: "text",
    });
    document.open();
    document.write(htmlFormContent);
    document.close();
  } catch (err) {
    console.error("啟動付款失敗:", err);
    alert("啟動付款失敗，請稍後再試");
  }
}

// 初始載入
onMounted(async () => {
  try {
    const data = await api.get("/apiGetAllPayment");
    paymentList.value = data;

    const w = await api.get("/api/wallet/balance");
    console.log("👉 錢包API回傳", w);
    wallet.value.balance = Number(w.response || 0);
  } catch (err) {
    console.error("載入失敗", err);
  }
});
</script>

<style scoped>
.payment-container {
  max-width: 900px;
  margin: 40px auto;
  padding: 20px;
  background: #f9f9f9;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.title {
  font-size: 26px;
  font-weight: bold;
  margin-bottom: 20px;
  color: #2c3e50;
  text-align: center;
}

.empty {
  text-align: center;
  padding: 50px 0;
  font-size: 18px;
  color: #888;
}

.payment-table {
  width: 100%;
  border-collapse: collapse;
  background: white;
}

.payment-table th,
.payment-table td {
  padding: 12px;
  border-bottom: 1px solid #eee;
  text-align: left;
}

.payment-table th {
  background: #f0f0f0;
  font-weight: 600;
}

.status-unpaid {
  color: #e67e22;
}
.status-paid {
  color: #27ae60;
}
.status-partial {
  color: #f1c40f;
}
.status-refunded {
  color: #c0392b;
}

.payment-table a {
  color: #2980b9;
  text-decoration: underline;
  margin-left: 8px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
  gap: 10px;
}

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}
.modal {
  background: white;
  padding: 24px;
  border-radius: 12px;
  max-width: 420px;
  width: 90%;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.15);
  animation: fadeIn 0.25s ease;
}
.mb-1 {
  margin-bottom: 4px;
}
.mb-2 {
  margin-bottom: 8px;
}
.mb-3 {
  margin-bottom: 12px;
}
.mb-4 {
  margin-bottom: 16px;
}
.block {
  display: block;
}
.text-gray-600 {
  color: #666;
}
.flex {
  display: flex;
}
.justify-end {
  justify-content: flex-end;
}
.gap-2 {
  gap: 8px;
}
.border {
  border: 1px solid #ddd;
}
.rounded {
  border-radius: 8px;
}
.w-full {
  width: 100%;
}
.p-2 {
  padding: 8px;
}
.sub-line {
  font-size: 14px;
  color: #666;
  margin-top: 2px;
}
.sep {
  margin: 0 4px;
}

.wallet-summary {
  margin: -8px 0 16px;
  padding: 10px 12px;
  background: #fff;
  border: 1px solid #eee;
  border-radius: 10px;
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
}
.link-btn {
  background: transparent;
  border: none;
  color: #2980b9;
  text-decoration: underline;
  cursor: pointer;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(-10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
