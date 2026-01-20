<script setup lang="ts">
  import { computed } from 'vue'
  import SPPanel from '@/components/ui/SPPanel.vue'
  import SPInput from '@/components/ui/SPInput.vue'
  import SPButton from '@/components/ui/SPButton.vue'

  export interface Props {
    tool: string
  }

  const props = defineProps<Props>()

  const emit = defineEmits<{
    cancel: []
    confirm: []
  }>()

  const toolConfig = computed(() => {
    const configs: Record<string, { title: string; description: string; inputs: Array<{ name: string; label: string; type: string; suffix?: string }> }> = {
      line: {
        title: 'Line',
        description: 'Click to set start point, then click to set end point',
        inputs: [],
      },
      rectangle: {
        title: 'Rectangle',
        description: 'Click and drag to create a rectangle',
        inputs: [
          { name: 'width', label: 'Width', type: 'number', suffix: 'mm' },
          { name: 'height', label: 'Height', type: 'number', suffix: 'mm' },
        ],
      },
      circle: {
        title: 'Circle',
        description: 'Click to set center, then click or type radius',
        inputs: [{ name: 'radius', label: 'Radius', type: 'number', suffix: 'mm' }],
      },
      arc: {
        title: 'Arc',
        description: 'Click to set center, then click start and end points',
        inputs: [
          { name: 'radius', label: 'Radius', type: 'number', suffix: 'mm' },
          { name: 'angle', label: 'Angle', type: 'number', suffix: 'deg' },
        ],
      },
      extrude: {
        title: 'Extrude',
        description: 'Select profiles to extrude',
        inputs: [
          { name: 'distance', label: 'Distance', type: 'number', suffix: 'mm' },
        ],
      },
      revolve: {
        title: 'Revolve',
        description: 'Select profile and axis',
        inputs: [{ name: 'angle', label: 'Angle', type: 'number', suffix: 'deg' }],
      },
      fillet: {
        title: 'Fillet',
        description: 'Select edges to fillet',
        inputs: [{ name: 'radius', label: 'Radius', type: 'number', suffix: 'mm' }],
      },
      chamfer: {
        title: 'Chamfer',
        description: 'Select edges to chamfer',
        inputs: [{ name: 'distance', label: 'Distance', type: 'number', suffix: 'mm' }],
      },
      select: {
        title: 'Select',
        description: 'Click to select, Shift+click to multi-select',
        inputs: [],
      },
      boolean: {
        title: 'Boolean',
        description: 'Select target body, then tool body',
        inputs: [],
      },
    }

    return configs[props.tool] || { title: props.tool, description: '', inputs: [] }
  })

  function handleCancel() {
    emit('cancel')
  }

  function handleConfirm() {
    emit('confirm')
  }
</script>

<template>
  <div class="tool-panel">
    <SPPanel :title="toolConfig.title" :collapsible="false">
      <div class="tool-content">
        <p class="tool-description">{{ toolConfig.description }}</p>

        <div v-if="toolConfig.inputs.length > 0" class="tool-inputs">
          <SPInput
            v-for="input in toolConfig.inputs"
            :key="input.name"
            :model-value="0"
            :type="input.type as 'text' | 'number'"
            :label="input.label"
            :suffix="input.suffix"
          />
        </div>

        <div class="tool-actions">
          <SPButton size="sm" variant="ghost" @click="handleCancel">Cancel</SPButton>
          <SPButton size="sm" variant="primary" @click="handleConfirm">Apply</SPButton>
        </div>
      </div>
    </SPPanel>
  </div>
</template>

<style scoped>
  .tool-panel {
    min-width: 220px;
    background-color: var(--sp-bg-secondary);
    border: var(--sp-border-width) solid var(--sp-border);
    box-shadow: var(--sp-shadow);
  }

  .tool-content {
    display: flex;
    flex-direction: column;
    gap: var(--sp-space-3);
  }

  .tool-description {
    font-size: var(--sp-font-size-xs);
    color: var(--sp-text-secondary);
    line-height: var(--sp-line-height);
    margin: 0;
  }

  .tool-inputs {
    display: flex;
    flex-direction: column;
    gap: var(--sp-space-2);
  }

  .tool-actions {
    display: flex;
    justify-content: flex-end;
    gap: var(--sp-space-2);
    padding-top: var(--sp-space-2);
    border-top: 1px solid var(--sp-border-light);
  }
</style>
