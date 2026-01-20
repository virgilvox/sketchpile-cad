<script setup lang="ts">
  import { ref, computed, watch } from 'vue'
  import SPModal from '@/components/ui/SPModal.vue'
  import SPInput from '@/components/ui/SPInput.vue'
  import SPDropdown from '@/components/ui/SPDropdown.vue'
  import SPButton from '@/components/ui/SPButton.vue'
  import { useFeatureTreeStore } from '@/stores/featureTree'
  import { useSketchStore } from '@/stores/sketch'

  const props = defineProps<{
    modelValue: boolean
    sketchId?: string
  }>()

  const emit = defineEmits<{
    'update:modelValue': [value: boolean]
    'extrude': [params: ExtrudeParams]
  }>()

  export interface ExtrudeParams {
    sketchId: string
    distance: number
    direction: 'normal' | 'symmetric' | 'two-sides'
    operation: 'new' | 'join' | 'cut' | 'intersect'
    draftAngle: number
  }

  const featureTreeStore = useFeatureTreeStore()
  const sketchStore = useSketchStore()

  // Form state
  const selectedSketchId = ref<string>(props.sketchId || '')
  const distance = ref(10)
  const direction = ref<'normal' | 'symmetric' | 'two-sides'>('normal')
  const operation = ref<'new' | 'join' | 'cut' | 'intersect'>('new')
  const draftAngle = ref(0)

  // Available sketches with profiles
  const availableSketches = computed(() => {
    return featureTreeStore.features
      .filter((f) => f.type === 'sketch')
      .map((f) => ({
        value: f.id,
        label: f.name,
      }))
  })

  const directionOptions = [
    { value: 'normal', label: 'One Direction' },
    { value: 'symmetric', label: 'Symmetric' },
    { value: 'two-sides', label: 'Two Sides' },
  ]

  const operationOptions = [
    { value: 'new', label: 'New Body' },
    { value: 'join', label: 'Join' },
    { value: 'cut', label: 'Cut' },
    { value: 'intersect', label: 'Intersect' },
  ]

  // Watch for sketchId prop changes
  watch(
    () => props.sketchId,
    (newId) => {
      if (newId) {
        selectedSketchId.value = newId
      }
    }
  )

  // Get profile info for selected sketch
  const profileInfo = computed(() => {
    if (!selectedSketchId.value) {
      return { count: 0, area: 0 }
    }
    // For now, return placeholder info
    // In production, this would query the sketch's detected profiles
    return {
      count: sketchStore.profiles.length || 1,
      area: sketchStore.profiles.reduce((sum, p) => sum + p.area, 0) || 100,
    }
  })

  function handleExtrude() {
    if (!selectedSketchId.value) return

    const params: ExtrudeParams = {
      sketchId: selectedSketchId.value,
      distance: distance.value,
      direction: direction.value,
      operation: operation.value,
      draftAngle: draftAngle.value,
    }

    emit('extrude', params)
    emit('update:modelValue', false)
  }

  function handleCancel() {
    emit('update:modelValue', false)
  }
</script>

<template>
  <SPModal
    :model-value="modelValue"
    title="Extrude"
    @update:model-value="emit('update:modelValue', $event)"
    @cancel="handleCancel"
  >
    <div class="extrude-dialog">
      <div class="extrude-dialog__section">
        <SPDropdown
          v-model="selectedSketchId"
          :options="availableSketches"
          label="Source Sketch"
          placeholder="Select a sketch..."
        />
      </div>

      <div class="extrude-dialog__section">
        <SPInput
          v-model.number="distance"
          label="Distance (mm)"
          type="number"
          :min="0.1"
          :step="1"
        />
      </div>

      <div class="extrude-dialog__section">
        <SPDropdown v-model="direction" :options="directionOptions" label="Direction" />
      </div>

      <div class="extrude-dialog__section">
        <SPDropdown v-model="operation" :options="operationOptions" label="Operation" />
      </div>

      <div class="extrude-dialog__section">
        <SPInput
          v-model.number="draftAngle"
          label="Draft Angle (deg)"
          type="number"
          :min="-45"
          :max="45"
          :step="1"
        />
      </div>

      <div class="extrude-dialog__info">
        <div class="info-row">
          <span class="info-label">Profiles Found:</span>
          <span class="info-value">{{ profileInfo.count }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Profile Area:</span>
          <span class="info-value">{{ profileInfo.area.toFixed(2) }} mm²</span>
        </div>
        <div class="info-row">
          <span class="info-label">Est. Volume:</span>
          <span class="info-value">{{ (profileInfo.area * distance).toFixed(2) }} mm³</span>
        </div>
      </div>
    </div>

    <template #footer>
      <SPButton variant="ghost" @click="handleCancel">Cancel</SPButton>
      <SPButton variant="primary" :disabled="!selectedSketchId" @click="handleExtrude">
        Extrude
      </SPButton>
    </template>
  </SPModal>
</template>

<style scoped>
  .extrude-dialog {
    display: flex;
    flex-direction: column;
    gap: var(--sp-space-4);
  }

  .extrude-dialog__section {
    display: flex;
    flex-direction: column;
  }

  .extrude-dialog__info {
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
</style>
