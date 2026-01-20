<script setup lang="ts">
  const emit = defineEmits<{
    'orientation-change': [orientation: string]
  }>()

  interface Face {
    id: string
    label: string
    position: string
  }

  const faces: Face[] = [
    { id: 'front', label: 'FRONT', position: 'front' },
    { id: 'back', label: 'BACK', position: 'back' },
    { id: 'top', label: 'TOP', position: 'top' },
    { id: 'bottom', label: 'BOTTOM', position: 'bottom' },
    { id: 'left', label: 'LEFT', position: 'left' },
    { id: 'right', label: 'RIGHT', position: 'right' },
  ]

  function handleFaceClick(face: Face) {
    emit('orientation-change', face.id)
  }

  function handleHomeClick() {
    emit('orientation-change', 'isometric')
  }
</script>

<template>
  <div class="view-cube">
    <div class="view-cube__container">
      <div class="view-cube__scene">
        <div class="view-cube__cube">
          <button
            v-for="face in faces"
            :key="face.id"
            :class="['view-cube__face', `view-cube__face--${face.position}`]"
            @click="handleFaceClick(face)"
          >
            {{ face.label }}
          </button>
        </div>
      </div>
    </div>
    <button class="view-cube__home" title="Isometric View" @click="handleHomeClick">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M8 2L2 6V14H6V10H10V14H14V6L8 2Z" stroke="currentColor" stroke-width="1.5" fill="none" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
  .view-cube {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--sp-space-2);
  }

  .view-cube__container {
    width: 80px;
    height: 80px;
    perspective: 200px;
  }

  .view-cube__scene {
    width: 100%;
    height: 100%;
    transform-style: preserve-3d;
  }

  .view-cube__cube {
    width: 100%;
    height: 100%;
    position: relative;
    transform-style: preserve-3d;
    transform: rotateX(-20deg) rotateY(-35deg);
    transition: transform 0.3s ease;
  }

  .view-cube__face {
    position: absolute;
    width: 60px;
    height: 60px;
    left: 10px;
    top: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 8px;
    font-weight: var(--sp-font-weight-bold);
    font-family: var(--sp-font-mono);
    letter-spacing: 0.1em;
    color: var(--sp-text-secondary);
    background-color: var(--sp-bg-surface);
    border: 1px solid var(--sp-border);
    cursor: pointer;
    backface-visibility: hidden;
    transition: all var(--sp-transition-fast);
  }

  .view-cube__face:hover {
    background-color: var(--sp-accent);
    color: var(--sp-text-inverse);
    border-color: var(--sp-accent);
  }

  .view-cube__face--front {
    transform: translateZ(30px);
  }

  .view-cube__face--back {
    transform: rotateY(180deg) translateZ(30px);
  }

  .view-cube__face--right {
    transform: rotateY(90deg) translateZ(30px);
  }

  .view-cube__face--left {
    transform: rotateY(-90deg) translateZ(30px);
  }

  .view-cube__face--top {
    transform: rotateX(90deg) translateZ(30px);
  }

  .view-cube__face--bottom {
    transform: rotateX(-90deg) translateZ(30px);
  }

  .view-cube__home {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    background-color: var(--sp-bg-surface);
    border: var(--sp-border-width) solid var(--sp-border);
    color: var(--sp-text-secondary);
    cursor: pointer;
    transition: all var(--sp-transition-fast);
  }

  .view-cube__home:hover {
    background-color: var(--sp-accent);
    color: var(--sp-text-inverse);
    border-color: var(--sp-accent);
  }
</style>
