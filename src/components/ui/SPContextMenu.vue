<script setup lang="ts">
  import { ref, watch, onMounted, onUnmounted } from 'vue'

  export interface MenuItem {
    id: string
    label: string
    icon?: string
    shortcut?: string
    disabled?: boolean
    separator?: boolean
    children?: MenuItem[]
  }

  export interface Props {
    modelValue: boolean
    items: MenuItem[]
    x: number
    y: number
  }

  const props = defineProps<Props>()

  const emit = defineEmits<{
    'update:modelValue': [value: boolean]
    select: [item: MenuItem]
  }>()

  const menuRef = ref<HTMLDivElement | null>(null)
  const adjustedX = ref(props.x)
  const adjustedY = ref(props.y)

  function close() {
    emit('update:modelValue', false)
  }

  function selectItem(item: MenuItem) {
    if (!item.disabled && !item.separator) {
      emit('select', item)
      close()
    }
  }

  function adjustPosition() {
    if (!menuRef.value) return

    const rect = menuRef.value.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight

    adjustedX.value = props.x
    adjustedY.value = props.y

    if (props.x + rect.width > viewportWidth) {
      adjustedX.value = viewportWidth - rect.width - 8
    }

    if (props.y + rect.height > viewportHeight) {
      adjustedY.value = viewportHeight - rect.height - 8
    }
  }

  function handleClickOutside(event: MouseEvent) {
    if (menuRef.value && !menuRef.value.contains(event.target as Node)) {
      close()
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      close()
    }
  }

  watch(
    () => [props.x, props.y, props.modelValue],
    () => {
      if (props.modelValue) {
        adjustedX.value = props.x
        adjustedY.value = props.y
        requestAnimationFrame(adjustPosition)
      }
    }
  )

  onMounted(() => {
    document.addEventListener('click', handleClickOutside)
    document.addEventListener('keydown', handleKeydown)
  })

  onUnmounted(() => {
    document.removeEventListener('click', handleClickOutside)
    document.removeEventListener('keydown', handleKeydown)
  })
</script>

<template>
  <Teleport to="body">
    <Transition name="sp-context-menu">
      <div
        v-if="modelValue"
        ref="menuRef"
        class="sp-context-menu"
        :style="{ left: `${adjustedX}px`, top: `${adjustedY}px` }"
      >
        <template v-for="item in items" :key="item.id">
          <div v-if="item.separator" class="sp-context-menu__separator" />
          <button
            v-else
            class="sp-context-menu__item"
            :class="{ 'sp-context-menu__item--disabled': item.disabled }"
            :disabled="item.disabled"
            @click="selectItem(item)"
          >
            <span class="sp-context-menu__label">{{ item.label }}</span>
            <span v-if="item.shortcut" class="sp-context-menu__shortcut">{{ item.shortcut }}</span>
          </button>
        </template>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
  .sp-context-menu {
    position: fixed;
    min-width: 180px;
    padding: var(--sp-space-1);
    background-color: var(--sp-bg-elevated);
    border: var(--sp-border-width) solid var(--sp-border);
    box-shadow: var(--sp-shadow-lg);
    z-index: var(--sp-z-popover);
  }

  .sp-context-menu__item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding: var(--sp-space-2) var(--sp-space-3);
    background: transparent;
    border: none;
    color: var(--sp-text);
    font-family: var(--sp-font-mono);
    font-size: var(--sp-font-size-sm);
    text-align: left;
    cursor: pointer;
    transition: background-color var(--sp-transition-fast);
  }

  .sp-context-menu__item:hover:not(:disabled) {
    background-color: var(--sp-bg-hover);
  }

  .sp-context-menu__item--disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .sp-context-menu__label {
    flex: 1;
  }

  .sp-context-menu__shortcut {
    margin-left: var(--sp-space-4);
    font-size: var(--sp-font-size-xs);
    color: var(--sp-text-muted);
  }

  .sp-context-menu__separator {
    height: 1px;
    margin: var(--sp-space-1) 0;
    background-color: var(--sp-border);
  }

  /* Transitions */
  .sp-context-menu-enter-active,
  .sp-context-menu-leave-active {
    transition:
      opacity var(--sp-transition-fast),
      transform var(--sp-transition-fast);
  }

  .sp-context-menu-enter-from,
  .sp-context-menu-leave-to {
    opacity: 0;
    transform: scale(0.95);
  }
</style>
