<script setup lang="ts">
  import { watch, onMounted, onUnmounted } from 'vue'
  import SPButton from './SPButton.vue'

  export interface Props {
    modelValue: boolean
    title: string
    size?: 'sm' | 'md' | 'lg'
    closable?: boolean
    showFooter?: boolean
  }

  const props = withDefaults(defineProps<Props>(), {
    size: 'md',
    closable: true,
    showFooter: true,
  })

  const emit = defineEmits<{
    'update:modelValue': [value: boolean]
    confirm: []
    cancel: []
  }>()

  function close() {
    emit('update:modelValue', false)
    emit('cancel')
  }

  function confirm() {
    emit('confirm')
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape' && props.closable) {
      close()
    }
  }

  function handleBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget && props.closable) {
      close()
    }
  }

  watch(
    () => props.modelValue,
    (isOpen) => {
      if (isOpen) {
        document.body.style.overflow = 'hidden'
      } else {
        document.body.style.overflow = ''
      }
    }
  )

  onMounted(() => {
    document.addEventListener('keydown', handleKeydown)
  })

  onUnmounted(() => {
    document.removeEventListener('keydown', handleKeydown)
    document.body.style.overflow = ''
  })
</script>

<template>
  <Teleport to="body">
    <Transition name="sp-modal">
      <div v-if="modelValue" class="sp-modal__backdrop" @click="handleBackdropClick">
        <div class="sp-modal" :class="`sp-modal--${size}`">
          <div class="sp-modal__header">
            <h2 class="sp-modal__title">{{ title }}</h2>
            <button v-if="closable" class="sp-modal__close" @click="close">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" stroke-width="2" />
              </svg>
            </button>
          </div>

          <div class="sp-modal__content">
            <slot />
          </div>

          <div v-if="showFooter" class="sp-modal__footer">
            <slot name="footer">
              <SPButton variant="ghost" @click="close">Cancel</SPButton>
              <SPButton variant="primary" @click="confirm">Confirm</SPButton>
            </slot>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
  .sp-modal__backdrop {
    position: fixed;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: rgba(0, 0, 0, 0.75);
    z-index: var(--sp-z-modal);
  }

  .sp-modal {
    display: flex;
    flex-direction: column;
    max-height: 90vh;
    background-color: var(--sp-bg-secondary);
    border: var(--sp-border-width) solid var(--sp-border);
    box-shadow: var(--sp-shadow-lg);
  }

  .sp-modal--sm {
    width: 360px;
  }

  .sp-modal--md {
    width: 480px;
  }

  .sp-modal--lg {
    width: 640px;
  }

  .sp-modal__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--sp-space-3) var(--sp-space-4);
    background-color: var(--sp-bg-surface);
    border-bottom: var(--sp-border-width) solid var(--sp-border);
  }

  .sp-modal__title {
    font-size: var(--sp-font-size-base);
    font-weight: var(--sp-font-weight-medium);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--sp-text);
    margin: 0;
  }

  .sp-modal__close {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    background: transparent;
    border: none;
    color: var(--sp-text-secondary);
    cursor: pointer;
    transition: color var(--sp-transition-fast);
  }

  .sp-modal__close:hover {
    color: var(--sp-text);
  }

  .sp-modal__content {
    flex: 1;
    padding: var(--sp-space-4);
    overflow-y: auto;
  }

  .sp-modal__footer {
    display: flex;
    justify-content: flex-end;
    gap: var(--sp-space-2);
    padding: var(--sp-space-3) var(--sp-space-4);
    background-color: var(--sp-bg-surface);
    border-top: var(--sp-border-width) solid var(--sp-border);
  }

  /* Transitions */
  .sp-modal-enter-active,
  .sp-modal-leave-active {
    transition: opacity var(--sp-transition-base);
  }

  .sp-modal-enter-active .sp-modal,
  .sp-modal-leave-active .sp-modal {
    transition: transform var(--sp-transition-base);
  }

  .sp-modal-enter-from,
  .sp-modal-leave-to {
    opacity: 0;
  }

  .sp-modal-enter-from .sp-modal,
  .sp-modal-leave-to .sp-modal {
    transform: translateY(-20px);
  }
</style>
