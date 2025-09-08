<template>
  <section class="scholarship-page">
    <div class="wallet-summary">
      可用錢包餘額：<b>${{ wallet.balance.toLocaleString() }}</b>
      <button class="link-btn" @click="goWallet">查看錢包明細</button>
    </div>
    <div class="payment-container">
      <h2 class="title">🎓 我的獎學金紀錄</h2>

      <!-- 沒資料時 -->
      <div v-if="scholarships.length === 0" class="empty">尚無獎學金紀錄</div>

      <!-- 有資料時 -->
      <div v-else>
        <table class="payment-table">
          <thead>
            <tr>
              <th>日期</th>
              <th>敘述</th>
              <th>金額</th>
              <th>經手人</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(item, idx) in pagedData"
              :key="idx"
              @click="viewDetail(item)"
            >
              <td>{{ formatDate(item.grantTime) }}</td>
              <td>{{ item.title }}</td>
              <td :class="amountClass(item.amount)">
                {{ item.amount >= 0 ? "+" : "-" }}${{
                  Math.abs(Number(item.amount || 0)).toLocaleString()
                }}
              </td>
              <td>{{ item.createdBy }} - 老師</td>
            </tr>
          </tbody>
        </table>

        <!-- 分頁 -->
        <div class="pagination" v-if="totalPages > 1">
          <button @click="page--" :disabled="page === 1">上一頁</button>
          <span>{{ page }} / {{ totalPages }}</span>
          <button @click="page++" :disabled="page === totalPages">
            下一頁
          </button>
        </div>
      </div>

      <!-- 詳細資料 Modal -->
      <div
        v-if="selectedItem"
        class="modal-overlay"
        @click="selectedItem = null"
      >
        <div class="modal" @click.stop>
          <h3>紀錄明細</h3>
          <p><b>說明：</b>{{ selectedItem.title }}</p>
          <p>
            <b>金額：</b>{{ selectedItem.amount >= 0 ? "+" : "-" }}${{
              Math.abs(Number(selectedItem.amount || 0)).toLocaleString()
            }}
          </p>
          <p><b>建立時間：</b>{{ formatDate(selectedItem.grantTime) }}</p>
          <p><b>經手人：</b>{{ selectedItem.createdBy }}</p>
          <button @click="selectedItem = null">關閉</button>
        </div>
      </div>
    </div>
  </section>
</template>
<script setup>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import api from "@/api/fee/axios.js";

const router = useRouter();

function goWallet() {
  router.push("/wallet/student");
}

const scholarships = ref([]);
const page = ref(1);
const pageSize = 8;
const selectedItem = ref(null);
const wallet = ref({ balance: 0 });

const pagedData = computed(() => {
  const start = (page.value - 1) * pageSize;
  return scholarships.value.slice(start, start + pageSize);
});
const totalPages = computed(() =>
  Math.ceil(scholarships.value.length / pageSize)
);

function translateType(type) {
  return (
    {
      deposit: "入帳",
      used: "扣款",
      adjust: "校正",
    }[type] || type
  );
}

function amountClass(amount) {
  return Number(amount) < 0 ? "status-refunded" : "status-paid";
}

function formatDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string") return "";

  // 取 "2025-08-25"
  const datePart = dateStr.split("T")[0];

  // 換成台灣常用格式 2025/08/25
  return datePart.replace(/-/g, "/");
}

function viewDetail(item) {
  selectedItem.value = item;
}

onMounted(async () => {
  try {
    // 只抓錢包交易裡來源=scholarship
    const tx = await api.get("/api/findscholarships", {
      params: { sourceType: "scholarship" },
    });
    scholarships.value = tx.response || [];
    console.log("🎓 scholarships =", tx.response);

    const w = await api.get("api/wallet/balance");
    wallet.value.balance = Number(w.response || 0);
  } catch (err) {
    console.error("載入獎學金紀錄失敗", err);
  }
});
</script>

<style scoped>
.payment-container {
  max-width: 1000px;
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
  font-size: 16px;
}

.payment-table th,
.payment-table td {
  padding: 12px 14px;
  border-bottom: 1px solid #eee;
  text-align: left;
}

.payment-table th {
  background: #f0f0f0;
  font-weight: 600;
  /* color: #555; */
}

.status-paid {
  color: #27ae60;
  font-weight: 600;
}
.status-partial {
  color: #f1c40f;
}
.status-refunded {
  color: #c0392b;
  font-weight: 600;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
  gap: 12px;
  font-size: 14px;
}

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
  padding: 28px;
  border-radius: 14px;
  max-width: 420px;
  width: 90%;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  animation: fadeIn 0.3s ease;
}

.modal h3 {
  margin-bottom: 16px;
  font-size: 20px;
  font-weight: bold;
}
.modal p {
  margin: 8px 0;
  font-size: 15px;
  color: #444;
}
.modal p b {
  font-weight: 600;
}
.modal p:nth-child(3) {
  /* 金額特別放大 */
  font-size: 20px;
  font-weight: bold;
  color: #2c3e50;
}
.modal button {
  margin-top: 18px;
  padding: 8px 16px;
  border: none;
  border-radius: 6px;
  background: #2980b9;
  color: white;
  cursor: pointer;
  font-size: 14px;
}
.modal button:hover {
  background: #1f6391;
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
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
</style>
