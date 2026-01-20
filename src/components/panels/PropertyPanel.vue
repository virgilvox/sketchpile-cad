<script setup lang="ts">
  import { ref, computed } from 'vue'
  import SPPanel from '@/components/ui/SPPanel.vue'
  import SPInput from '@/components/ui/SPInput.vue'
  import SPDropdown from '@/components/ui/SPDropdown.vue'
  import SPButton from '@/components/ui/SPButton.vue'
  import { useSelectionStore } from '@/stores/selection'
  import { useFeatureTreeStore } from '@/stores/featureTree'
  import { useUIStore } from '@/stores/ui'

  const selectionStore = useSelectionStore()
  const featureTreeStore = useFeatureTreeStore()
  const uiStore = useUIStore()

  const emit = defineEmits<{
    'open-export-stl': []
    'open-export-dxf': []
  }>()

  // Use featureTreeStore's selection as primary, fall back to selectionStore
  const selectedFeature = computed(() => {
    // First check feature tree selection
    const featureId = featureTreeStore.selectedFeatureId
    if (featureId) {
      return featureTreeStore.getFeatureById(featureId)
    }
    // Fall back to selection store's feature selection
    if (selectionStore.selectedFeatureId) {
      return featureTreeStore.getFeatureById(selectionStore.selectedFeatureId)
    }
    return null
  })

  const hasSelection = computed(() => {
    return selectionStore.hasSelection || !!featureTreeStore.selectedFeatureId
  })

  const selectionInfo = computed(() => {
    if (featureTreeStore.selectedFeatureId) {
      const feature = featureTreeStore.getFeatureById(featureTreeStore.selectedFeatureId)
      return feature ? feature.name : 'Feature'
    }
    const count = selectionStore.selectionCount
    if (count === 0) return 'No selection'
    if (count === 1) {
      if (selectionStore.selectedFaces.length) return '1 Face'
      if (selectionStore.selectedEdges.length) return '1 Edge'
      if (selectionStore.selectedVertices.length) return '1 Vertex'
      return '1 Item'
    }
    return `${count} Items`
  })

  function updateParameter(name: string, value: string | number) {
    if (selectedFeature.value) {
      featureTreeStore.updateFeatureParameter(selectedFeature.value.id, name, value)
    }
  }

  function handleExportSTL() {
    uiStore.openModal('export-stl')
    emit('open-export-stl')
  }

  function handleExportDXF() {
    uiStore.openModal('export-dxf')
    emit('open-export-dxf')
  }
</script>

<template>
  <div class="property-panel">
    <SPPanel title="Selection" :collapsible="false">
      <div class="selection-info">
        <span class="selection-count">{{ selectionInfo }}</span>
      </div>
    </SPPanel>

    <SPPanel v-if="selectedFeature" :title="selectedFeature.type.toUpperCase()">
      <div class="property-grid">
        <template v-if="selectedFeature.type === 'extrude'">
          <SPInput
            :model-value="(selectedFeature.parameters?.distance as number) ?? 10"
            type="number"
            label="Distance"
            suffix="mm"
            :step="1"
            @update:model-value="updateParameter('distance', Number($event))"
          />
          <SPDropdown
            :model-value="(selectedFeature.parameters?.direction as string) ?? 'normal'"
            :options="[
              { value: 'normal', label: 'One Direction' },
              { value: 'symmetric', label: 'Symmetric' },
              { value: 'two-sides', label: 'Two Sides' },
            ]"
            label="Direction"
            @update:model-value="updateParameter('direction', String($event))"
          />
          <SPDropdown
            :model-value="(selectedFeature.parameters?.operation as string) ?? 'new'"
            :options="[
              { value: 'new', label: 'New Body' },
              { value: 'join', label: 'Join' },
              { value: 'cut', label: 'Cut' },
              { value: 'intersect', label: 'Intersect' },
            ]"
            label="Operation"
            @update:model-value="updateParameter('operation', String($event))"
          />
        </template>

        <template v-else-if="selectedFeature.type === 'fillet'">
          <SPInput
            :model-value="(selectedFeature.parameters?.radius as number) ?? 2"
            type="number"
            label="Radius"
            suffix="mm"
            :step="0.5"
            :min="0"
            @update:model-value="updateParameter('radius', Number($event))"
          />
        </template>

        <template v-else-if="selectedFeature.type === 'chamfer'">
          <SPInput
            :model-value="(selectedFeature.parameters?.distance as number) ?? 2"
            type="number"
            label="Distance"
            suffix="mm"
            :step="0.5"
            :min="0"
            @update:model-value="updateParameter('distance', Number($event))"
          />
        </template>

        <template v-else-if="selectedFeature.type === 'sketch'">
          <div class="sketch-info">
            <span class="info-label">Plane</span>
            <span class="info-value">{{ selectedFeature.parameters?.plane ?? 'XY' }}</span>
          </div>
          <div class="sketch-info">
            <span class="info-label">Entities</span>
            <span class="info-value">{{ selectedFeature.parameters?.entityCount ?? 0 }}</span>
          </div>
          <div class="sketch-info">
            <span class="info-label">Constraints</span>
            <span class="info-value">{{ selectedFeature.parameters?.constraintCount ?? 0 }}</span>
          </div>
        </template>
      </div>
    </SPPanel>

    <SPPanel v-if="!selectedFeature && !hasSelection" title="Document">
      <div class="property-grid">
        <SPInput model-value="Untitled" type="text" label="Name" />
        <SPDropdown
          model-value="mm"
          :options="[
            { value: 'mm', label: 'Millimeters' },
            { value: 'cm', label: 'Centimeters' },
            { value: 'in', label: 'Inches' },
          ]"
          label="Units"
        />
      </div>
    </SPPanel>

    <SPPanel title="Quick Actions" default-collapsed>
      <div class="action-buttons">
        <SPButton size="sm" full-width @click="handleExportDXF">Export DXF</SPButton>
        <SPButton size="sm" full-width @click="handleExportSTL">Export STL</SPButton>
      </div>
    </SPPanel>
  </div>
</template>

<style scoped>
  .property-panel {
    display: flex;
    flex-direction: column;
    height: 100%;
    overflow-y: auto;
  }

  .selection-info {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: var(--sp-space-2);
  }

  .selection-count {
    font-size: var(--sp-font-size-sm);
    color: var(--sp-text-secondary);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .property-grid {
    display: flex;
    flex-direction: column;
    gap: var(--sp-space-3);
  }

  .sketch-info {
    display: flex;
    justify-content: space-between;
    padding: var(--sp-space-1) 0;
    border-bottom: 1px solid var(--sp-border-light);
  }

  .info-label {
    font-size: var(--sp-font-size-xs);
    color: var(--sp-text-secondary);
    text-transform: uppercase;
  }

  .info-value {
    font-size: var(--sp-font-size-sm);
    color: var(--sp-text);
  }

  .action-buttons {
    display: flex;
    flex-direction: column;
    gap: var(--sp-space-2);
  }
</style>
