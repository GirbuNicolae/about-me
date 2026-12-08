/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { vehicles } from '../../content.ts'
import { carHeight, type CarId, carShapes } from './shapes.ts'

interface Gltf {
  meshes: { name?: string; primitives: { attributes: { POSITION: number }; material: number }[] }[]
  accessors: { min?: number[]; max?: number[] }[]
  materials: { name?: string; pbrMetallicRoughness?: { baseColorFactor?: number[] } }[]
  images?: unknown[]
  textures?: unknown[]
}

/** Reads the JSON chunk of a .glb file. */
function readGlb(id: CarId): Gltf {
  const file = readFileSync(join(process.cwd(), 'public', 'models', `${id}.glb`))
  expect(file.readUInt32LE(0)).toBe(0x46546c67) // "glTF"
  const jsonLength = file.readUInt32LE(12)
  return JSON.parse(file.subarray(20, 20 + jsonLength).toString('utf8')) as Gltf
}

function bounds(gltf: Gltf) {
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (const mesh of gltf.meshes) {
    for (const p of mesh.primitives) {
      const a = gltf.accessors[p.attributes.POSITION]
      for (let i = 0; i < 3; i++) {
        min[i] = Math.min(min[i], a.min![i])
        max[i] = Math.max(max[i], a.max![i])
      }
    }
  }
  return { min, max }
}

const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)

describe('generated car models (npm run models)', () => {
  for (const id of Object.keys(carShapes) as CarId[]) {
    describe(id, () => {
      const gltf = readGlb(id)
      const shape = carShapes[id]

      it('stands on the ground and matches its proportions in shapes.ts', () => {
        const { min, max } = bounds(gltf)
        expect(Math.abs(min[1])).toBeLessThan(0.01) // tyres are 18-sided, so they touch down within 1 cm
        expect(max[1]).toBeGreaterThan(carHeight(shape) - 0.05)
        expect(max[1]).toBeLessThan(carHeight(shape) + 0.12) // roof rails may stick up a little
        expect(max[0] - min[0]).toBeLessThan(shape.width + 0.12) // mirrors
        expect(max[2] - min[2]).toBeGreaterThan(shape.length - 0.05)
        expect(max[2] - min[2]).toBeLessThan(shape.length + 0.15)
      })

      it('is painted in the colour from content.ts', () => {
        const paint = gltf.materials.find((m) => m.name === 'paint')
        const hex = vehicles[id].colourHex
        const expected = [1, 3, 5].map((i) => srgbToLinear(parseInt(hex.slice(i, i + 2), 16) / 255))
        paint!.pbrMetallicRoughness!.baseColorFactor!.slice(0, 3).forEach((c, i) => expect(c).toBeCloseTo(expected[i], 3))
      })

      it('has no textures, so no logos or lettering', () => {
        expect(gltf.images ?? []).toEqual([])
        expect(gltf.textures ?? []).toEqual([])
      })
    })
  }
})
