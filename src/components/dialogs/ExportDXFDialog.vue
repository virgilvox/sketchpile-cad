<script setup lang="ts">
  import { ref } from 'vue'
  import SPModal from '@/components/ui/SPModal.vue'
  import SPInput from '@/components/ui/SPInput.vue'
  import SPDropdown from '@/components/ui/SPDropdown.vue'
  import SPButton from '@/components/ui/SPButton.vue'
  import { useExport } from '@/composables/useExport'
  import { useDocumentStore } from '@/stores/document'

  const props = defineProps<{
    modelValue: boolean
    exportType: 'sketch' | 'face'
    faceGeometry?: unknown
  }>()

  const emit = defineEmits<{
    'update:modelValue': [value: boolean]
  }>()

  const exportComposable = useExport()
  const documentStore = useDocumentStore()

  const filename = ref(`${documentStore.metadata.name}.dxf`)
  const version = ref<'R12' | 'R2000' | 'R2004'>('R2000')
  const layerName = ref('0')
  const units = ref<'mm' | 'in'>('mm')

  const versionOptions = [
    { value: 'R12', label: 'AutoCAD R12' },
    { value: 'R2000', label: 'AutoCAD 2000' },
    { value: 'R2004', label: 'AutoCAD 2004' },
  ]

  const unitOptions = [
    { value: 'mm', label: 'Millimeters' },
    { value: 'in', label: 'Inches' },
  ]

  async function handleExport() {
    try {
      if (props.exportType === 'sketch') {
        await exportComposable.downloadSketchAsDXF(filename.value)
      } else if (props.exportType === 'face' && props.faceGeometry) {
        await exportComposable.downloadFaceAsDXF(props.faceGeometry as never, filename.value)
      }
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
    title="Export DXF"
    @update:model-value="emit('update:modelValue', $event)"
    @cancel="handleCancel"
  >
    <div class="export-dialog">
      <div class="export-dialog__section">
        <SPInput v-model="filename" label="Filename" placeholder="part.dxf" />
      </div>

      <div class="export-dialog__section">
        <SPDropdown v-model="version" :options="versionOptions" label="DXF Version" />
      </div>

      <div class="export-dialog__section">
        <SPInput v-model="layerName" label="Layer Name" placeholder="0" />
      </div>

      <div class="export-dialog__section">
        <SPDropdown v-model="units" :options="unitOptions" label="Units" />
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
