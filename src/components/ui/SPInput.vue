<script setup lang="ts">
  import { computed } from 'vue'

  export interface Props {
    modelValue: string | number
    type?: 'text' | 'number' | 'password'
    label?: string
    placeholder?: string
    disabled?: boolean
    error?: string
    min?: number
    max?: number
    step?: number
    suffix?: string
    prefix?: string
  }

  const props = withDefaults(defineProps<Props>(), {
    type: 'text',
    disabled: false,
  })

  const emit = defineEmits<{
    'update:modelValue': [value: string | number]
    blur: [event: FocusEvent]
    focus: [event: FocusEvent]
  }>()

  const inputValue = computed({
    get: () => props.modelValue,
    set: (value) => {
      if (props.type === 'number') {
        const num = parseFloat(value as string)
        emit('update:modelValue', isNaN(num) ? 0 : num)
      } else {
        emit('update:modelValue', value)
      }
    },
  })
</script>

<template>
  <div class="sp-input" :class="{ 'sp-input--error': error, 'sp-input--disabled': disabled }">
    <label v-if="label" class="sp-input__label">{{ label }}</label>
    <div class="sp-input__wrapper">
      <span v-if="prefix" class="sp-input__prefix">{{ prefix }}</span>
      <input
        v-model="inputValue"
        class="sp-input__field"
        :type="type"
        :placeholder="placeholder"
        :disabled="disabled"
        :min="min"
        :max="max"
        :step="step"
        @blur="emit('blur', $event)"
        @focus="emit('focus', $event)"
      >
      <span v-if="suffix" class="sp-input__suffix">{{ suffix }}</span>
    </div>
    <span v-if="error" class="sp-input__error">{{ error }}</span>
  </div>
</template>

<style scoped>
  .sp-input {
    display: flex;
    flex-direction: column;
    gap: var(--sp-space-1);
  }

  .sp-input__label {
    font-size: var(--sp-font-size-xs);
    font-weight: var(--sp-font-weight-medium);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--sp-text-secondary);
  }

  .sp-input__wrapper {
    display: flex;
    align-items: center;
    background-color: var(--sp-bg-primary);
    border: var(--sp-border-width) solid var(--sp-border);
    transition: border-color var(--sp-transition-fast);
  }

  .sp-input__wrapper:focus-within {
    border-color: var(--sp-border-focus);
  }

  .sp-input--error .sp-input__wrapper {
    border-color: var(--sp-error);
  }

  .sp-input__field {
    flex: 1;
    padding: var(--sp-space-2);
    font-family: var(--sp-font-mono);
    font-size: var(--sp-font-size-sm);
    color: var(--sp-text);
    background: transparent;
    min-width: 0;
  }

  .sp-input__field::placeholder {
    color: var(--sp-text-muted);
  }

  .sp-input__field::-webkit-inner-spin-button,
  .sp-input__field::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }

  .sp-input__field[type='number'] {
    -moz-appearance: textfield;
    text-align: right;
  }

  .sp-input__prefix,
  .sp-input__suffix {
    padding: 0 var(--sp-space-2);
    font-size: var(--sp-font-size-xs);
    color: var(--sp-text-muted);
    white-space: nowrap;
  }

  .sp-input__error {
    font-size: var(--sp-font-size-xs);
    color: var(--sp-error);
  }

  .sp-input--disabled {
    opacity: 0.5;
  }

  .sp-input--disabled .sp-input__field {
    cursor: not-allowed;
  }
</style>
