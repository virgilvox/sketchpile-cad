import * as Comlink from 'comlink'

export interface TessellationOptions {
  deflection: number
  angle: number
  relative: boolean
}

export interface MeshData {
  vertices: Float32Array
  normals: Float32Array
  indices: Uint32Array
  colors?: Float32Array
}

export interface EdgeData {
  vertices: Float32Array
  indices: Uint32Array
}

// Tessellation Worker API for converting B-rep to triangle meshes
class TessellationWorker {
  private defaultOptions: TessellationOptions = {
    deflection: 0.1,
    angle: 0.5,
    relative: true,
  }

  // Convert B-rep shape to triangle mesh
  async tessellateShape(
    shapeData: unknown,
    options: Partial<TessellationOptions> = {}
  ): Promise<MeshData> {
    const opts = { ...this.defaultOptions, ...options }

    console.log('Tessellating shape with options:', opts)

    // In production, this would use OpenCASCADE's BRepMesh_IncrementalMesh
    // and then extract triangles from the tessellated faces

    // Placeholder: generate a simple box mesh
    return this.generateBoxMesh(40, 40, 40)
  }

  // Extract edges from shape for wireframe display
  async extractEdges(_shapeData: unknown): Promise<EdgeData> {
    console.log('Extracting edges from shape')

    // In production, this would iterate over edges and discretize them

    // Placeholder: generate box edges
    return this.generateBoxEdges(40, 40, 40)
  }

  // Generate a box mesh for testing
  private generateBoxMesh(width: number, height: number, depth: number): MeshData {
    const hw = width / 2
    const hh = height / 2
    const hd = depth / 2

    // 6 faces, 4 vertices each = 24 vertices
    const vertices = new Float32Array([
      // Front face
      -hw, -hh, hd,
      hw, -hh, hd,
      hw, hh, hd,
      -hw, hh, hd,
      // Back face
      -hw, -hh, -hd,
      -hw, hh, -hd,
      hw, hh, -hd,
      hw, -hh, -hd,
      // Top face
      -hw, hh, -hd,
      -hw, hh, hd,
      hw, hh, hd,
      hw, hh, -hd,
      // Bottom face
      -hw, -hh, -hd,
      hw, -hh, -hd,
      hw, -hh, hd,
      -hw, -hh, hd,
      // Right face
      hw, -hh, -hd,
      hw, hh, -hd,
      hw, hh, hd,
      hw, -hh, hd,
      // Left face
      -hw, -hh, -hd,
      -hw, -hh, hd,
      -hw, hh, hd,
      -hw, hh, -hd,
    ])

    const normals = new Float32Array([
      // Front face
      0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1,
      // Back face
      0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1,
      // Top face
      0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0,
      // Bottom face
      0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0,
      // Right face
      1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0,
      // Left face
      -1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0,
    ])

    const indices = new Uint32Array([
      0, 1, 2, 0, 2, 3, // Front
      4, 5, 6, 4, 6, 7, // Back
      8, 9, 10, 8, 10, 11, // Top
      12, 13, 14, 12, 14, 15, // Bottom
      16, 17, 18, 16, 18, 19, // Right
      20, 21, 22, 20, 22, 23, // Left
    ])

    return { vertices, normals, indices }
  }

  // Generate box edges for wireframe
  private generateBoxEdges(width: number, height: number, depth: number): EdgeData {
    const hw = width / 2
    const hh = height / 2
    const hd = depth / 2

    // 8 corner vertices
    const vertices = new Float32Array([
      -hw, -hh, -hd, // 0
      hw, -hh, -hd, // 1
      hw, hh, -hd, // 2
      -hw, hh, -hd, // 3
      -hw, -hh, hd, // 4
      hw, -hh, hd, // 5
      hw, hh, hd, // 6
      -hw, hh, hd, // 7
    ])

    // 12 edges, 2 vertices each
    const indices = new Uint32Array([
      // Bottom face edges
      0, 1, 1, 2, 2, 3, 3, 0,
      // Top face edges
      4, 5, 5, 6, 6, 7, 7, 4,
      // Vertical edges
      0, 4, 1, 5, 2, 6, 3, 7,
    ])

    return { vertices, indices }
  }

  // Compute vertex normals from face normals (for smooth shading)
  computeSmoothNormals(vertices: Float32Array, indices: Uint32Array): Float32Array {
    const vertexCount = vertices.length / 3
    const normals = new Float32Array(vertices.length)
    const counts = new Uint32Array(vertexCount)

    // Compute face normals and accumulate at vertices
    for (let i = 0; i < indices.length; i += 3) {
      const i0 = indices[i]
      const i1 = indices[i + 1]
      const i2 = indices[i + 2]

      // Get vertices
      const v0x = vertices[i0 * 3]
      const v0y = vertices[i0 * 3 + 1]
      const v0z = vertices[i0 * 3 + 2]

      const v1x = vertices[i1 * 3]
      const v1y = vertices[i1 * 3 + 1]
      const v1z = vertices[i1 * 3 + 2]

      const v2x = vertices[i2 * 3]
      const v2y = vertices[i2 * 3 + 1]
      const v2z = vertices[i2 * 3 + 2]

      // Compute face normal
      const e1x = v1x - v0x
      const e1y = v1y - v0y
      const e1z = v1z - v0z

      const e2x = v2x - v0x
      const e2y = v2y - v0y
      const e2z = v2z - v0z

      const nx = e1y * e2z - e1z * e2y
      const ny = e1z * e2x - e1x * e2z
      const nz = e1x * e2y - e1y * e2x

      // Accumulate at each vertex
      for (const idx of [i0, i1, i2]) {
        normals[idx * 3] += nx
        normals[idx * 3 + 1] += ny
        normals[idx * 3 + 2] += nz
        counts[idx]++
      }
    }

    // Normalize
    for (let i = 0; i < vertexCount; i++) {
      const nx = normals[i * 3]
      const ny = normals[i * 3 + 1]
      const nz = normals[i * 3 + 2]
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz)
      if (len > 0) {
        normals[i * 3] = nx / len
        normals[i * 3 + 1] = ny / len
        normals[i * 3 + 2] = nz / len
      }
    }

    return normals
  }

  // Merge multiple meshes into one
  mergeMeshes(meshes: MeshData[]): MeshData {
    let totalVertices = 0
    let totalIndices = 0

    for (const mesh of meshes) {
      totalVertices += mesh.vertices.length
      totalIndices += mesh.indices.length
    }

    const vertices = new Float32Array(totalVertices)
    const normals = new Float32Array(totalVertices)
    const indices = new Uint32Array(totalIndices)

    let vertexOffset = 0
    let indexOffset = 0
    let vertexIndexOffset = 0

    for (const mesh of meshes) {
      vertices.set(mesh.vertices, vertexOffset)
      normals.set(mesh.normals, vertexOffset)

      for (let i = 0; i < mesh.indices.length; i++) {
        indices[indexOffset + i] = mesh.indices[i] + vertexIndexOffset
      }

      vertexOffset += mesh.vertices.length
      indexOffset += mesh.indices.length
      vertexIndexOffset += mesh.vertices.length / 3
    }

    return { vertices, normals, indices }
  }
}

const worker = new TessellationWorker()
Comlink.expose(worker)

export type TessellationWorkerType = typeof worker
