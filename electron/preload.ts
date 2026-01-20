import { contextBridge, ipcRenderer } from 'electron'

export interface ElectronAPI {
  // File operations
  openFile: () => Promise<void>
  saveFileAs: () => Promise<void>
  writeFile: (path: string, data: unknown) => Promise<{ success: boolean; error?: string }>
  readFile: (path: string) => Promise<{ success: boolean; data?: unknown; error?: string }>

  // Event listeners
  onMenuNew: (callback: () => void) => void
  onMenuSave: (callback: () => void) => void
  onMenuUndo: (callback: () => void) => void
  onMenuRedo: (callback: () => void) => void
  onMenuExportDXF: (callback: () => void) => void
  onMenuExportSTL: (callback: () => void) => void
  onMenuToggleTree: (callback: () => void) => void
  onMenuToggleProps: (callback: () => void) => void
  onMenuZoomFit: (callback: () => void) => void
  onFileOpened: (callback: (data: { path: string; data: unknown }) => void) => void
  onFileSavePath: (callback: (path: string) => void) => void

  // Platform info
  platform: NodeJS.Platform
}

const electronAPI: ElectronAPI = {
  // File operations
  openFile: () => ipcRenderer.invoke('dialog:open'),
  saveFileAs: () => ipcRenderer.invoke('dialog:save-as'),
  writeFile: (path, data) => ipcRenderer.invoke('file:write', { path, data }),
  readFile: (path) => ipcRenderer.invoke('file:read', path),

  // Event listeners for menu commands
  onMenuNew: (callback) => {
    ipcRenderer.on('menu:new', callback)
  },
  onMenuSave: (callback) => {
    ipcRenderer.on('menu:save', callback)
  },
  onMenuUndo: (callback) => {
    ipcRenderer.on('menu:undo', callback)
  },
  onMenuRedo: (callback) => {
    ipcRenderer.on('menu:redo', callback)
  },
  onMenuExportDXF: (callback) => {
    ipcRenderer.on('menu:export-dxf', callback)
  },
  onMenuExportSTL: (callback) => {
    ipcRenderer.on('menu:export-stl', callback)
  },
  onMenuToggleTree: (callback) => {
    ipcRenderer.on('menu:toggle-tree', callback)
  },
  onMenuToggleProps: (callback) => {
    ipcRenderer.on('menu:toggle-props', callback)
  },
  onMenuZoomFit: (callback) => {
    ipcRenderer.on('menu:zoom-fit', callback)
  },
  onFileOpened: (callback) => {
    ipcRenderer.on('file:opened', (_, data) => callback(data))
  },
  onFileSavePath: (callback) => {
    ipcRenderer.on('file:save-path', (_, path) => callback(path))
  },

  // Platform info
  platform: process.platform,
}

// Expose API to renderer process
contextBridge.exposeInMainWorld('electron', electronAPI)

// Type declaration for the window object
declare global {
  interface Window {
    electron?: ElectronAPI
  }
}
