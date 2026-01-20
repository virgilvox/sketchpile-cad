<script setup lang="ts">
  export interface Props {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
    size?: 'sm' | 'md' | 'lg'
    disabled?: boolean
    loading?: boolean
    fullWidth?: boolean
  }

  withDefaults(defineProps<Props>(), {
    variant: 'secondary',
    size: 'md',
    disabled: false,
    loading: false,
    fullWidth: false,
  })

  defineEmits<{
    click: [event: MouseEvent]
  }>()
</script>

<template>
  <button
    class="sp-button"
    :class="[
      `sp-button--${variant}`,
      `sp-button--${size}`,
      { 'sp-button--disabled': disabled, 'sp-button--loading': loading, 'sp-button--full': fullWidth },
    ]"
    :disabled="disabled || loading"
    @click="$emit('click', $event)"
  >
    <span v-if="loading" class="sp-button__loader" />
    <span class="sp-button__content" :class="{ 'sp-button__content--hidden': loading }">
      <slot />
    </span>
  </button>
</template>

<style scoped>
  .sp-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--sp-space-2);
    font-family: var(--sp-font-mono);
    font-weight: var(--sp-font-weight-medium);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    border: var(--sp-border-width) solid var(--sp-border);
    background-color: var(--sp-bg-surface);
    color: var(--sp-text);
    cursor: pointer;
    transition: all var(--sp-transition-fast);
    position: relative;
    white-space: nowrap;
  }

  /* Sizes */
  .sp-button--sm {
    padding: var(--sp-space-1) var(--sp-space-2);
    font-size: var(--sp-font-size-xs);
  }

  .sp-button--md {
    padding: var(--sp-space-2) var(--sp-space-4);
    font-size: var(--sp-font-size-sm);
  }

  .sp-button--lg {
    padding: var(--sp-space-3) var(--sp-space-6);
    font-size: var(--sp-font-size-base);
  }

  /* Variants */
  .sp-button--primary {
    background-color: var(--sp-accent);
    border-color: var(--sp-accent);
    color: var(--sp-text-inverse);
    box-shadow: var(--sp-shadow-sm);
  }

  .sp-button--primary:hover:not(:disabled) {
    background-color: var(--sp-accent-bright);
    transform: translate(-2px, -2px);
    box-shadow: var(--sp-shadow);
  }

  .sp-button--primary:active:not(:disabled) {
    transform: translate(0, 0);
    box-shadow: none;
  }

  .sp-button--secondary {
    background-color: var(--sp-bg-surface);
    border-color: var(--sp-border);
    color: var(--sp-text);
    box-shadow: var(--sp-shadow-sm);
  }

  .sp-button--secondary:hover:not(:disabled) {
    background-color: var(--sp-bg-hover);
    border-color: var(--sp-accent);
    transform: translate(-2px, -2px);
    box-shadow: var(--sp-shadow);
  }

  .sp-button--secondary:active:not(:disabled) {
    transform: translate(0, 0);
    box-shadow: none;
  }

  .sp-button--ghost {
    background-color: transparent;
    border-color: transparent;
    color: var(--sp-text-secondary);
  }

  .sp-button--ghost:hover:not(:disabled) {
    background-color: var(--sp-bg-hover);
    color: var(--sp-text);
    border-color: var(--sp-border);
  }

  .sp-button--danger {
    background-color: var(--sp-error);
    border-color: var(--sp-error);
    color: var(--sp-text);
    box-shadow: var(--sp-shadow-sm);
  }

  .sp-button--danger:hover:not(:disabled) {
    background-color: var(--sp-error-dim);
    transform: translate(-2px, -2px);
    box-shadow: var(--sp-shadow);
  }

  .sp-button--danger:active:not(:disabled) {
    transform: translate(0, 0);
    box-shadow: none;
  }

  /* States */
  .sp-button--disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .sp-button--loading {
    cursor: wait;
  }

  .sp-button--full {
    width: 100%;
  }

  /* Loader */
  .sp-button__loader {
    position: absolute;
    width: 16px;
    height: 16px;
    border: 2px solid currentColor;
    border-top-color: transparent;
    border-radius: 50%;
    animation: sp-spin 0.8s linear infinite;
  }

  .sp-button__content--hidden {
    visibility: hidden;
  }

  @keyframes sp-spin {
    to {
      transform: rotate(360deg);
    }
  }

  /* Focus */
  .sp-button:focus-visible {
    outline: var(--sp-border-width) solid var(--sp-border-focus);
    outline-offset: 2px;
  }
</style>
