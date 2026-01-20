<script setup lang="ts">
  import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
  import { ChevronDown } from 'lucide-vue-next'

  export interface Option {
    value: string | number
    label: string
    disabled?: boolean
  }

  export interface Props {
    modelValue: string | number | null
    options: Option[]
    label?: string
    placeholder?: string
    disabled?: boolean
  }

  const props = withDefaults(defineProps<Props>(), {
    placeholder: 'Select...',
    disabled: false,
  })

  const emit = defineEmits<{
    'update:modelValue': [value: string | number]
  }>()

  const isOpen = ref(false)
  const dropdownRef = ref<HTMLDivElement | null>(null)
  const menuRef = ref<HTMLDivElement | null>(null)
  const menuStyle = ref({ top: '0px', left: '0px', width: '0px' })

  const selectedOption = computed(() => {
    return props.options.find((opt) => opt.value === props.modelValue)
  })

  function toggleDropdown() {
    if (!props.disabled) {
      isOpen.value = !isOpen.value
      if (isOpen.value) {
        nextTick(positionMenu)
      }
    }
  }

  function positionMenu() {
    if (!dropdownRef.value) return
    const rect = dropdownRef.value.getBoundingClientRect()
    menuStyle.value = {
      top: `${rect.bottom + 2}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
    }
  }

  function selectOption(option: Option) {
    if (!option.disabled) {
      emit('update:modelValue', option.value)
      isOpen.value = false
    }
  }

  function handleClickOutside(event: MouseEvent) {
    const target = event.target as Node
    if (
      dropdownRef.value &&
      !dropdownRef.value.contains(target) &&
      menuRef.value &&
      !menuRef.value.contains(target)
    ) {
      isOpen.value = false
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      isOpen.value = false
    }
  }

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
  <div
    ref="dropdownRef"
    class="sp-dropdown"
    :class="{ 'sp-dropdown--open': isOpen, 'sp-dropdown--disabled': disabled }"
  >
    <label v-if="label" class="sp-dropdown__label">{{ label }}</label>
    <button
      type="button"
      class="sp-dropdown__trigger"
      :disabled="disabled"
      @click="toggleDropdown"
    >
      <span class="sp-dropdown__value">
        {{ selectedOption?.label ?? placeholder }}
      </span>
      <span class="sp-dropdown__chevron">
        <ChevronDown :size="14" />
      </span>
    </button>
    <Teleport to="body">
      <div
        v-if="isOpen"
        ref="menuRef"
        class="sp-dropdown__menu"
        :style="menuStyle"
        @click.stop
      >
        <button
          v-for="option in options"
          :key="option.value"
          type="button"
          class="sp-dropdown__option"
          :class="{
            'sp-dropdown__option--selected': option.value === modelValue,
            'sp-dropdown__option--disabled': option.disabled,
          }"
          :disabled="option.disabled"
          @click="selectOption(option)"
        >
          {{ option.label }}
        </button>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
  .sp-dropdown {
    display: flex;
    flex-direction: column;
    gap: var(--sp-space-1);
    position: relative;
  }

  .sp-dropdown__label {
    font-size: var(--sp-font-size-xs);
    font-weight: var(--sp-font-weight-medium);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--sp-text-secondary);
  }

  .sp-dropdown__trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--sp-space-2);
    background-color: var(--sp-bg-primary);
    border: var(--sp-border-width) solid var(--sp-border);
    color: var(--sp-text);
    font-family: var(--sp-font-mono);
    font-size: var(--sp-font-size-sm);
    text-align: left;
    transition: border-color var(--sp-transition-fast);
  }

  .sp-dropdown__trigger:hover:not(:disabled) {
    border-color: var(--sp-accent);
  }

  .sp-dropdown__trigger:focus {
    border-color: var(--sp-border-focus);
  }

  .sp-dropdown__value {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sp-dropdown__chevron {
    display: flex;
    align-items: center;
    color: var(--sp-text-secondary);
    transition: transform var(--sp-transition-fast);
  }

  .sp-dropdown--open .sp-dropdown__chevron {
    transform: rotate(180deg);
  }

  .sp-dropdown--disabled {
    opacity: 0.5;
  }
</style>

<style>
  .sp-dropdown__menu {
    position: fixed;
    min-width: 150px;
    max-height: 200px;
    overflow-y: auto;
    background-color: var(--sp-bg-elevated);
    border: var(--sp-border-width) solid var(--sp-border);
    box-shadow: var(--sp-shadow);
    z-index: var(--sp-z-dropdown);
  }

  .sp-dropdown__option {
    display: block;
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

  .sp-dropdown__option:hover:not(:disabled) {
    background-color: var(--sp-bg-hover);
  }

  .sp-dropdown__option--selected {
    background-color: var(--sp-accent-bg);
    color: var(--sp-accent);
  }

  .sp-dropdown__option--disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
