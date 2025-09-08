<template>
  <section class="scholarship-page">
    <div class="wallet-summary">
      可用錢包餘額：<b>${{ wallet.balance.toLocaleString() }}</b>
      <button class="link-btn" @click="goWallet">查看錢包明細</button>
    </div>

    <div class="payment-container">
      <h2 class="title">🎓 我的獎學金紀錄</h2>

      <div v-if="scholarships.length === 0" class="empty">尚無獎學金紀錄</div>

      <div v-else>
        <table class="payment-table">
          <thead>
            <tr>
              <th>獎學金標題</th>
              <th>金額</th>
              <th>狀態</th>
              <th>發放時間</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in pagedData" :key="item.id">
              <td>{{ item.title }}</td>
              <td>${{ item.amount }}</td>
              <td :class="statusClass(item.status)">
                {{ translateStatus(item.status) }}
              </td>
              <td>{{ formatDate(item.grantTime) }}</td>
              <td>
                <button @click="viewDetail(item)">查看</button>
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

      <!-- Modal -->
      <div
        v-if="selectedItem"
        class="modal-overlay"
        @click.self="selectedItem = null"
      >
        <div class="modal">
          <h3>🎁 詳細獎學金資料</h3>
          <p><strong>標題：</strong>{{ selectedItem.title }}</p>
          <p><strong>金額：</strong>${{ selectedItem.amount }}</p>
          <p>
            <strong>狀態：</strong>{{ translateStatus(selectedItem.status) }}
          </p>
          <p>
            <strong>發放時間：</strong>{{ formatDate(selectedItem.grantTime) }}
          </p>
          <p><strong>備註：</strong>{{ selectedItem.examName }}</p>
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

function translateStatus(status) {
  return (
    {
      granted: "已發放",
      pending: "待審核",
      rejected: "未通過",
    }[status] || status
  );
}

function statusClass(status) {
  return {
    granted: "status-paid",
    pending: "status-partial",
    rejected: "status-refunded",
  }[status];
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleString("zh-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function viewDetail(item) {
  selectedItem.value = item;
}

onMounted(async () => {
  try {
    const data = await api.get("/api/findscholarships");
    scholarships.value = data.response;

    const w = await api.get("/api/wallet/balance");
    wallet.value.balance = Number(w.response || 0);
  } catch (err) {
    console.error("載入獎學金失敗", err);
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

.status-paid {
  color: #27ae60;
}
.status-partial {
  color: #f1c40f;
}
.status-refunded {
  color: #c0392b;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;
  gap: 10px;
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
  padding: 24px;
  border-radius: 12px;
  max-width: 400px;
  width: 90%;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.15);
  animation: fadeIn 0.3s ease;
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
