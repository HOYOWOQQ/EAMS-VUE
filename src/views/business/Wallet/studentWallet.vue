<template>
  <section class="wallet-page">
    <!-- 餘額卡片 -->
    <div class="wallet-card">
      <div class="wallet-title">💰 我的錢包餘額</div>
      <h2 class="wallet-amount">${{ wallet.balance.toLocaleString() }}</h2>
    </div>

    <!-- Tabs 篩選 -->
    <div class="tabs">
      <button
        v-for="t in tabs"
        :key="t.value"
        :class="['tab-btn', { active: filterType === t.value }]"
        @click="filterType = t.value"
      >
        {{ t.label }}
      </button>
    </div>

    <!-- 沒資料時 -->
    <div v-if="pagedData.length === 0" class="empty">尚無紀錄</div>

    <!-- 有資料時 -->
    <div v-else class="transaction-table">
      <table>
        <thead>
          <tr>
            <th>日期</th>
            <th>摘要</th>
            <th>金額</th>
            <th>經手人</th>
            <th>類型</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(item, idx) in pagedData"
            :key="idx"
            @click="viewDetail(item)"
          >
            <td>{{ formatDate(item.createdAt) }}</td>
            <td>{{ item.description }}</td>
            <td :class="['amount-cell', amountClass(item.amount)]">
              {{ item.amount >= 0 ? "+" : "-" }}${{
                Math.abs(Number(item.amount || 0)).toLocaleString()
              }}
            </td>

            <td>{{ item.createdBy }}</td>
            <td>{{ classifyTransaction(item) }}</td>
          </tr>
        </tbody>
      </table>

      <!-- 分頁 -->
      <div class="pagination" v-if="totalPages > 1">
        <button @click="page--" :disabled="page === 1">上一頁</button>
        <span>{{ page }} / {{ totalPages }}</span>
        <button @click="page++" :disabled="page === totalPages">下一頁</button>
      </div>
    </div>

    <!-- Modal -->
    <div v-if="selectedItem" class="modal-overlay" @click="selectedItem = null">
      <div class="modal" @click.stop>
        <h3>交易明細</h3>
        <p><b>說明：</b>{{ selectedItem.description }}</p>
        <p>
          <b>金額：</b>{{ selectedItem.amount >= 0 ? "+" : "-" }}${{
            Math.abs(Number(selectedItem.amount || 0)).toLocaleString()
          }}
        </p>
        <p><b>建立時間：</b>{{ formatDate(selectedItem.createdAt) }}</p>
        <p><b>經手人：</b>{{ selectedItem.createdBy }}</p>
        <button @click="selectedItem = null">關閉</button>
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

const wallet = ref({ balance: 0 });
const transactions = ref([]);
const filterType = ref("all");

const tabs = [
  { label: "全部", value: "all" },
  { label: "獎學金", value: "scholarship" },
  { label: "餐費", value: "meal" },
  { label: "學費", value: "tuition" },
  // { label: "加值", value: "deposit" },
  // { label: "校正", value: "adjust" },
];

const page = ref(1);
const pageSize = 8;
const selectedItem = ref(null);

const filteredData = computed(() => {
  if (filterType.value === "all") return transactions.value;

  return transactions.value.filter((tx) => {
    const category = classifyTransaction(tx);

    if (filterType.value === "scholarship") return category === "獎學金";
    if (filterType.value === "meal") return category === "餐費";
    if (filterType.value === "tuition") return category === "學費";
    if (filterType.value === "deposit") return category === "加值";
    if (filterType.value === "adjust") return category === "校正";

    return true;
  });
});

const pagedData = computed(() => {
  const start = (page.value - 1) * pageSize;
  return filteredData.value.slice(start, start + pageSize);
});

const totalPages = computed(() =>
  Math.ceil(filteredData.value.length / pageSize)
);

function classifyTransaction(tx) {
  const st = (tx.sourceType || "").toLowerCase();
  const t = (tx.type || "").toLowerCase();

  // 🎓 獎學金
  if (st === "scholarship") return "獎學金";

  // 🍱 餐費
  if (st === "meal") return "餐費";

  // 💰 學費（tuition / tuition_fee）
  if (st === "tuition" || st === "tuition_fee") return "學費";

  // ➕ 加值（手動或補助）
  if (t === "deposit") return "加值";

  // ⚙️ 校正 / 系統調整
  if (t === "adjust" || st === "system") return "校正";

  // 預設 fallback
  return "其他";
}

function amountClass(amount) {
  return Number(amount) < 0 ? "status-negative" : "status-positive";
}

function formatDate(dateStr) {
  if (!dateStr) return "";
  const [date, time] = dateStr.split("T");
  if (!time) return date;
  // 只取到秒，去掉毫秒
  const timeWithoutMs = time.split(".")[0];
  return `${date} ${timeWithoutMs}`;
}

function viewDetail(item) {
  selectedItem.value = item;
}

onMounted(async () => {
  try {
    const tx = await api.get("/api/wallet/transactions");
    transactions.value = tx.response || [];
    console.log(transactions.value);
    const w = await api.get("/api/wallet/balance");
    wallet.value.balance = Number(w.response || 0);
  } catch (err) {
    console.error("載入錢包失敗", err);
  }
});
</script>

<style scoped>
.wallet-card {
  background: #ffffff; /* 白底 */
  border: 1px solid #ddd; /* 淡灰色邊框 */
  border-radius: 8px; /* 輕微圓角 */
  padding: 20px;
  text-align: center;
  margin-bottom: 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05); /* 淺陰影，不浮誇 */
}

.wallet-title {
  font-size: 25px;
  font-weight: 600;
  color: #444; /* 深灰 */
  margin-bottom: 8px;
}

.wallet-amount {
  font-size: 28px;
  font-weight: bold;
  color: #222; /* 接近黑色，強調金額 */
  margin: 6px 0;
  letter-spacing: 0.5px;
}

.tabs {
  display: flex;
  justify-content: center;
  margin-bottom: 20px;
  gap: 10px;
}
.tab-btn {
  padding: 8px 18px;
  border: none;
  border-radius: 20px;
  cursor: pointer;
  background: #f2f2f2;
  font-size: 15px;
  font-weight: 500;
  color: #444;
  transition: all 0.2s ease;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}
.tab-btn:hover {
  background: #e6e6e6;
}
.tab-btn.active {
  background: #2980b9;
  color: white;
  box-shadow: 0 2px 6px rgba(41, 128, 185, 0.4);
}

.transaction-table table {
  width: 100%;
  border-collapse: collapse;
  background: white;
  font-size: 16px;
}
.transaction-table th,
.transaction-table td {
  padding: 12px 14px;
  border-bottom: 1px solid #eee;
  text-align: left;
}
.transaction-table th {
  background: #fafafa;
  font-weight: 600;
  /* color: #555; */
}
.transaction-table tr:hover {
  background: #f9fbff;
}

.status-positive {
  color: #27ae60;
  font-weight: 600;
}
.status-negative {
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
.pagination button {
  padding: 6px 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  background: white;
  cursor: pointer;
  transition: background 0.2s;
}
.pagination button:hover:not(:disabled) {
  background: #f0f0f0;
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
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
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

.amount-cell {
  font-weight: 600;
  position: relative;
  padding-left: 20px; /* 預留圓點位置 */
}

.amount-cell::before {
  content: "●";
  position: absolute;
  left: 4px;
  top: 50%;
  transform: translateY(-50%);
  font-size: 10px;
}

.status-positive {
  color: #27ae60;
}
.status-positive::before {
  color: #27ae60;
}

.status-negative {
  color: #c0392b;
}
.status-negative::before {
  color: #c0392b;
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
