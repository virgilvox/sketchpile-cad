# SketchPile CAD - Development Handoff Document

**Date:** 2026-01-20
**Last Session Focus:** Making the application functional - connecting UI to state, implementing sketch mode, extrude workflow, and 3D visualization

---

## Project Overview

SketchPile CAD is an open-source, modular parametric CAD application built with Vue.js. It targets makers, hobbyists, and learning engineers with a focus on:
- 2D sketch-based modeling
- DXF export for laser cutting
- STL export for 3D printing

**Design Philosophy:** Signal Modernism / Neo-Brutalist
- Sharp edges (0px border-radius)
- High contrast dark theme (#0a0a0a background)
- Monospace industrial typography (JetBrains Mono)
- Accent color: #00ff88 (bright green)

---

## Technology Stack

| Layer | Technology | Status |
|-------|------------|--------|
| Framework | Vue 3 + TypeScript + Vite | Working |
| State | Pinia | Working |
| 3D Rendering | Three.js | Working |
| CAD Kernel | OpenCASCADE.js (WASM) | **STUBBED** |
| Constraint Solver | planegcs (WASM) | **STUBBED** |
| Icons | Lucide Vue Next | Working |
| DXF Export | @tarikjabiri/dxf | Working |
| STL Export | Three.js STLExporter | Working |

---

## Current Application State

### What's Fully Working

1. **UI Shell & Layout**
   - Header with logo, toolbar, panel toggles
   - Resizable left panel (Feature Tree)
   - Resizable right panel (Properties)
   - Status bar with mode indicator
   - All SP* design system components

2. **Sketch Mode**
   - Enter sketch mode via right-click plane → "Create Sketch"
   - 2D canvas with grid and axes
   - Drawing tools: Line, Rectangle, Circle
   - Pan (Alt+drag or middle mouse) and zoom (scroll)
   - Coordinate display and snap indicators
   - Finish/Cancel sketch buttons
   - Keyboard shortcuts (L, R, C, A, Escape)

3. **Feature Tree**
   - Displays Origin with XY/XZ/YZ planes
   - Shows sketches and extrudes under bodies
   - Context menu for planes (Create Sketch)
   - Context menu for features (Edit, Suppress, Delete)
   - Selection syncs with PropertyPanel

4. **Extrude Workflow**
   - Extrude dialog with sketch selection
   - Parameters: distance, direction, operation, draft angle
   - Creates body and extrude feature in tree
   - 3D box visualization in viewport

5. **3D Viewport**
   - Three.js scene with orbit controls
   - Grid and axes helpers
   - Origin plane visualization (semi-transparent)
   - Extrude geometry generation (placeholder boxes)
   - Auto-rebuild when features change

6. **Property Panel**
   - Shows selection info
   - Editable parameters for extrude features
   - Document properties when nothing selected
   - Quick Actions (Export buttons)

7. **Export**
   - DXF export composable fully implemented
   - STL export composable fully implemented
   - Export dialogs exist and are functional

### What's Stubbed/Placeholder

1. **CAD Kernel** (`/src/workers/cad.worker.ts`)
   - All operations return placeholder data
   - No actual OpenCASCADE.js integration
   - Comments indicate where WASM calls should go

2. **Constraint Solver** (`/src/workers/sketch.worker.ts`)
   - Entity/constraint management works locally
   - `solve()` returns placeholder results
   - No actual planegcs integration

3. **3D Geometry Generation**
   - Extrudes create simple boxes, not actual profile extrusions
   - No tessellation from B-rep
   - No face/edge selection on geometry

4. **Profile Detection** (`/src/stores/sketch.ts`)
   - Basic closed loop detection implemented
   - Doesn't feed into actual extrusion yet
   - Circle and rectangle profiles detected

5. **Feature Operations**
   - Revolve, Boolean, Fillet, Chamfer features exist
   - All have placeholder `execute()` methods
   - No UI for creating these features

---

## Key Files Modified This Session

### Core Functionality

| File | Changes |
|------|---------|
| `/src/stores/sketch.ts` | Added profile detection for circles and line loops |
| `/src/stores/featureTree.ts` | Added `createExtrude()`, `editSketch()`, imported sketch store |
| `/src/App.vue` | Added extrude dialog, keyboard shortcuts, sketch mode integration |
| `/src/components/viewport/Viewport.vue` | Added geometry generation from features, feature tree watching |

### New Files Created

| File | Purpose |
|------|---------|
| `/src/components/dialogs/ExtrudeDialog.vue` | Modal for creating extrude features |
| `/src/directives/clickOutside.ts` | Custom Vue directive for click-outside detection |

### UI Fixes

| File | Changes |
|------|---------|
| `/src/components/ui/SPToolbarButton.vue` | Replaced emoji icons with Lucide icons |
| `/src/components/ui/SPTreeView.vue` | Added Lucide icons for tree node types |
| `/src/components/ui/SPDropdown.vue` | Fixed click-outside, added Lucide chevron |
| `/src/components/panels/PropertyPanel.vue` | Fixed parameter updates, connected export buttons |
| `/src/components/sketch/SketchEditor.vue` | Fixed canvas colors (was using CSS vars incorrectly) |

---

## Architecture Notes

### State Management

```
Pinia Stores
├── document.ts      - Document metadata, units, settings
├── featureTree.ts   - Features array, bodies, selection
├── sketch.ts        - Active sketch entities, constraints, profiles
├── selection.ts     - Face/edge/vertex/body selection
├── ui.ts            - Panel visibility, active tool, modals
└── history.ts       - Undo/redo stacks (implemented but not wired)
```

### Component Hierarchy

```
App.vue
├── SPToolbar (header center)
├── FeatureTree (left panel)
│   └── SPTreeView
├── Viewport (center) OR SketchEditor (when in sketch mode)
│   ├── ViewCube
│   └── Three.js scene
├── PropertyPanel (right panel)
└── ExtrudeDialog (modal)
```

### Data Flow for Extrusion

```
1. User right-clicks plane → Context menu → "Create Sketch"
2. featureTreeStore.createSketchOnPlane()
   → Creates sketch feature
   → Calls sketchStore.startSketch()
3. User draws shapes in SketchEditor
   → sketchStore.createLine/Circle/Rectangle()
4. User clicks "Finish Sketch"
   → sketchStore.finishSketch()
   → Calls detectProfiles()
5. User presses E or clicks Extrude tool
   → Opens ExtrudeDialog
6. User sets parameters, clicks Extrude
   → featureTreeStore.createExtrude()
   → Creates body + extrude feature
7. Viewport watches featureTree.features
   → rebuildGeometry()
   → generateExtrudeGeometry() for each extrude
```

---

## Keyboard Shortcuts

### Sketch Mode
| Key | Action |
|-----|--------|
| L | Line tool |
| R | Rectangle tool |
| C | Circle tool |
| A | Arc tool |
| Escape | Cancel tool / clear points |

### 3D Mode
| Key | Action |
|-----|--------|
| E | Open Extrude dialog |
| Ctrl+1 | Toggle left panel |
| Ctrl+2 | Toggle right panel |

---

## Known Issues & Limitations

1. **Geometry is placeholder** - Extrudes create 40x40mm boxes regardless of sketch
2. **No constraint solving** - Sketch entities don't snap to constraints
3. **No undo/redo wired** - History store exists but not connected
4. **Arc tool not implemented** - Shortcut exists but tool doesn't work
5. **Export dialogs need mesh** - STL export needs actual geometry to export
6. **Double-click to edit sketch** - Feature tree double-click doesn't enter edit mode
7. **No feature parameter validation** - Can set invalid values

---

## Next Steps / Future Work

### High Priority (Core Functionality)

1. **Connect sketch profiles to extrusion**
   - Use detected profiles to generate actual extruded geometry
   - Create proper Three.js ExtrudeGeometry from sketch paths

2. **Implement constraint solving**
   - Integrate planegcs WASM
   - Make sketch entities snap to constraints
   - Show constraint status (under/over/fully constrained)

3. **Wire up undo/redo**
   - Connect history store to feature operations
   - Add Ctrl+Z / Ctrl+Shift+Z shortcuts

### Medium Priority (Polish)

4. **Add revolve, boolean, fillet, chamfer dialogs**
   - Similar to ExtrudeDialog
   - Wire up toolbar buttons

5. **Face/edge selection in viewport**
   - Raycast to actual geometry faces
   - Highlight on hover/select
   - Use for fillet/chamfer edge selection

6. **Double-click to edit features**
   - Double-click sketch in tree → enter sketch mode
   - Double-click extrude → open parameter dialog

### Lower Priority (Advanced)

7. **OpenCASCADE.js integration**
   - Replace placeholder geometry with real B-rep
   - Enable actual boolean operations

8. **File save/load**
   - Implement .sketchpile format
   - Recent files list

9. **Electron packaging**
   - Native file dialogs
   - Multi-platform builds

---

## Development Commands

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Type check
npm run type-check

# Lint
npm run lint
```

---

## File Structure Reference

```
src/
├── App.vue                          # Main app shell
├── main.ts                          # Vue app entry
├── components/
│   ├── ui/                          # Design system (SP* components)
│   ├── viewport/                    # 3D viewport (Three.js)
│   ├── sketch/                      # 2D sketch editor
│   ├── panels/                      # Side panels
│   └── dialogs/                     # Modal dialogs
├── composables/                     # Vue composables
│   ├── useCADKernel.ts             # OpenCASCADE access (stubbed)
│   ├── useSketchSolver.ts          # Constraint solving (stubbed)
│   ├── useExport.ts                # DXF/STL generation (working)
│   ├── useHistory.ts               # Undo/redo (implemented, not wired)
│   └── useSnapping.ts              # Snap detection
├── stores/                          # Pinia stores
├── workers/                         # Web Workers (stubbed)
├── core/                            # CAD logic
│   ├── features/                    # Feature classes
│   ├── sketch/                      # Sketch system
│   └── export/                      # Export utilities
├── styles/                          # Global CSS
│   ├── variables.css               # Design tokens
│   ├── reset.css                   # CSS reset
│   └── global.css                  # Utility classes
└── directives/                      # Vue directives
    └── clickOutside.ts
```

---

## Testing the Application

1. Open http://localhost:5178/
2. Right-click "XY Plane" in Browser panel → "Create Sketch"
3. Press `R` for rectangle, click two points to draw
4. Click "FINISH SKETCH"
5. Press `E` to open Extrude dialog
6. Set distance to 20mm, click "Extrude"
7. See box appear in 3D view
8. Click the extrude in tree, edit distance in Properties panel
9. Geometry updates in real-time

---

## Contact / Resources

- **Plan File:** `/Users/obsidian/.claude/plans/jolly-doodling-abelson.md`
- **Previous Session Transcript:** `/Users/obsidian/.claude/projects/-Users-obsidian-Projects-ossuary-dev-sketchpile-cad/09065eac-246d-4939-b260-11d91e771914.jsonl`

---

*This handoff document was generated on 2026-01-20 summarizing the work done to make SketchPile CAD functional.*
