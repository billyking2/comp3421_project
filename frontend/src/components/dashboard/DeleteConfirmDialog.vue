<template>
  <el-dialog
    :model-value="modelValue"
    :title="title"
    width="min(440px, calc(100% - 32px))"
    :close-on-click-modal="!loading"
    :close-on-press-escape="!loading"
    :show-close="!loading"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <p class="delete-confirmation">
      <slot />
    </p>
    <template #footer>
      <el-button :disabled="loading" @click="emit('update:modelValue', false)">
        Cancel
      </el-button>
      <el-button type="danger" :loading="loading" @click="emit('confirm')">
        {{ confirmText }}
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
defineProps<{
  modelValue: boolean;
  title: string;
  confirmText: string;
  loading: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: boolean];
  confirm: [];
}>();
</script>

<style scoped>
.delete-confirmation {
  color: var(--dash-ink);
  line-height: 1.7;
}
</style>
