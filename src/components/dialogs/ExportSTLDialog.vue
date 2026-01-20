<script setup lang="ts">
  import { ref } from 'vue'
  import * as THREE from 'three'
  import SPModal from '@/components/ui/SPModal.vue'
  import SPInput from '@/components/ui/SPInput.vue'
  import SPDropdown from '@/components/ui/SPDropdown.vue'
  import SPButton from '@/components/ui/SPButton.vue'
  import { useExport, type STLExportOptions } from '@/composables/useExport'
  import { useDocumentStore } from '@/stores/document'

  const props = defineProps<{
    modelValue: boolean
    mesh?: THREE.Mesh | THREE.Group
  }>()

  const emit = defineEmits<{
    'update:modelValue': [value: boolean]
  }>()

  const exportComposable = useExport()
  const documentStore = useDocumentStore()

  const filename = ref(`${documentStore.metadata.name}.stl`)
  const format = ref<'binary' | 'ascii'>('binary')
  const meshQuality = ref<'low' | 'medium' | 'high'>('medium')

  const formatOptions = [
    { value: 'binary', label: 'Binary (Smaller file)' },
    { value: 'ascii', label: 'ASCII (Human readable)' },
  ]

  const qualityOptions = [
    { value: 'low', label: 'Low (Fast)' },
    { value: 'medium', label: 'Medium (Balanced)' },
    { value: 'high', label: 'High (Detailed)' },
  ]

  async function handleExport() {
    if (!props.mesh) {
      console.error('No mesh to export')
      return
    }

    try {
      const options: Partial<STLExportOptions> = {
        format: 'stl',
        binary: format.value === 'binary',
        meshQuality: meshQuality.value,
      }

      await exportComposable.downloadAsSTL(props.mesh, options, filename.value)
      emit('update:modelValue', false)
    } catch (error) {
      console.error('Export failed:', error)
    }
  }

  function handleCancel() {
    emit('update:modelValue', false)
  }
</script>

<template>
  <SPModal
    :model-value="modelValue"
    title="Export STL"
    @update:model-value="emit('update:modelValue', $event)"
    @cancel="handleCancel"
  >
    <div class="export-dialog">
      <div class="export-dialog__section">
        <SPInput v-model="filename" label="Filename" placeholder="part.stl" />
      </div>

      <div class="export-dialog__section">
        <SPDropdown v-model="format" :options="formatOptions" label="Format" />
      </div>

      <div class="export-dialog__section">
        <SPDropdown v-model="meshQuality" :options="qualityOptions" label="Mesh Quality" />
      </div>

      <div class="export-dialog__info">
        <div class="info-row">
          <span class="info-label">Triangles:</span>
          <span class="info-value">--</span>
        </div>
        <div class="info-row">
          <span class="info-label">Estimated Size:</span>
          <span class="info-value">--</span>
        </div>
      </div>

      <div v-if="exportComposable.isExporting.value" class="export-dialog__progress">
        <div class="progress-bar">
          <div
            class="progress-bar__fill"
            :style="{ width: `${exportComposable.exportProgress.value}%` }"
          />
        </div>
        <span class="progress-text">Exporting... {{ exportComposable.exportProgress.value.toFixed(0) }}%</span>
      </div>
    </div>

    <template #footer>
      <SPButton variant="ghost" @click="handleCancel">Cancel</SPButton>
      <SPButton
        variant="primary"
        :loading="exportComposable.isExporting.value"
        :disabled="!mesh"
        @click="handleExport"
      >
        Export
      </SPButton>
    </template>
  </SPModal>
</template>

<style scoped>
  .export-dialog {
    display: flex;
    flex-direction: column;
    gap: var(--sp-space-4);
  }

  .export-dialog__section {
    display: flex;
    flex-direction: column;
  }

  .export-dialog__info {
    display: flex;
    flex-direction: column;
    gap: var(--sp-space-2);
    padding: var(--sp-space-3);
    background-color: var(--sp-bg-surface);
    border: var(--sp-border-width) solid var(--sp-border);
  }

  .info-row {
    display: flex;
    justify-content: space-between;
  }

  .info-label {
    font-size: var(--sp-font-size-xs);
    color: var(--sp-text-secondary);
    text-transform: uppercase;
  }

  .info-value {
    font-size: var(--sp-font-size-sm);
    color: var(--sp-text);
    font-family: var(--sp-font-mono);
  }

  .export-dialog__progress {
    display: flex;
    flex-direction: column;
    gap: var(--sp-space-2);
    padding: var(--sp-space-3);
    background-color: var(--sp-bg-surface);
    border: var(--sp-border-width) solid var(--sp-border);
  }

  .progress-bar {
    height: 8px;
    background-color: var(--sp-bg-primary);
    border: 1px solid var(--sp-border);
  }

  .progress-bar__fill {
    height: 100%;
    background-color: var(--sp-accent);
    transition: width 0.2s ease;
  }

  .progress-text {
    font-size: var(--sp-font-size-xs);
    color: var(--sp-text-secondary);
    text-align: center;
  }
</style>
