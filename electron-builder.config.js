/**
 * @type {import('electron-builder').Configuration}
 */
module.exports = {
  appId: 'com.sketchpile.cad',
  productName: 'SketchPile CAD',
  copyright: 'Copyright © 2024 SketchPile Contributors',

  directories: {
    output: 'release',
    buildResources: 'build',
  },

  files: [
    'dist/**/*',
    'electron/**/*',
    'node_modules/**/*',
    'package.json',
  ],

  extraResources: [
    {
      from: 'public/wasm',
      to: 'wasm',
      filter: ['**/*'],
    },
  ],

  // macOS configuration
  mac: {
    category: 'public.app-category.graphics-design',
    target: [
      {
        target: 'dmg',
        arch: ['x64', 'arm64'],
      },
      {
        target: 'zip',
        arch: ['x64', 'arm64'],
      },
    ],
    icon: 'build/icon.icns',
    hardenedRuntime: true,
    gatekeeperAssess: false,
    entitlements: 'build/entitlements.mac.plist',
    entitlementsInherit: 'build/entitlements.mac.plist',
  },

  dmg: {
    contents: [
      {
        x: 130,
        y: 220,
      },
      {
        x: 410,
        y: 220,
        type: 'link',
        path: '/Applications',
      },
    ],
    window: {
      width: 540,
      height: 380,
    },
  },

  // Windows configuration
  win: {
    target: [
      {
        target: 'nsis',
        arch: ['x64'],
      },
      {
        target: 'portable',
        arch: ['x64'],
      },
    ],
    icon: 'build/icon.ico',
  },

  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: 'SketchPile CAD',
    installerIcon: 'build/icon.ico',
    uninstallerIcon: 'build/icon.ico',
    license: 'LICENSE',
  },

  // Linux configuration
  linux: {
    target: [
      {
        target: 'AppImage',
        arch: ['x64'],
      },
      {
        target: 'deb',
        arch: ['x64'],
      },
    ],
    icon: 'build/icons',
    category: 'Graphics',
    desktop: {
      Name: 'SketchPile CAD',
      Comment: 'Open-source parametric CAD application',
      Categories: 'Graphics;3DGraphics;Engineering;',
      Keywords: 'CAD;3D;modeling;parametric;',
    },
  },

  // Auto update configuration
  publish: {
    provider: 'github',
    owner: 'sketchpile',
    repo: 'sketchpile-cad',
    releaseType: 'release',
  },

  // Build hooks
  afterSign: async (context) => {
    // macOS notarization would go here
    // const { appOutDir } = context
    // await notarize({ ... })
  },
}
