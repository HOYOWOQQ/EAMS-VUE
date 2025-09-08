<template>
  <div class="base-card" :class="cardClass">
    <div class="card-header" v-if="$slots.header">
      <slot name="header"></slot>
    </div>
    <div class="card-body">
      <slot></slot>
    </div>
    <div class="card-footer" v-if="$slots.footer">
      <slot name="footer"></slot>
    </div>
  </div>
</template>

<script>
export default {
  name: 'BaseCard',
  props: {
    shadow: {
      type: String,
      default: 'sm',
      validator: value => ['none', 'sm', 'md', 'lg'].includes(value)
    },
    padding: {
      type: String,
      default: 'md',
      validator: value => ['none', 'sm', 'md', 'lg'].includes(value)
    }
  },
  computed: {
    cardClass() {
      return [
        `shadow-${this.shadow}`,
        `padding-${this.padding}`
      ]
    }
  }
}
</script>

<style scoped>
.base-card {
  background: white;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
}

.shadow-none { box-shadow: none; }
.shadow-sm { box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1); }
.shadow-md { box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); }
.shadow-lg { box-shadow: 0 10px 15px rgba(0, 0, 0, 0.1); }

.padding-none .card-body { padding: 0; }
.padding-sm .card-body { padding: 16px; }
.padding-md .card-body { padding: 20px; }
.padding-lg .card-body { padding: 24px; }

.card-header {
  padding: 16px 20px;
  border-bottom: 1px solid #e5e7eb;
  background: #f9fafb;
  border-radius: 8px 8px 0 0;
}

.card-footer {
  padding: 16px 20px;
  border-top: 1px solid #e5e7eb;
  background: #f9fafb;
  border-radius: 0 0 8px 8px;
}
</style>