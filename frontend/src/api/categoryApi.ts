import axiosClient from './axiosClient'
import type { CategoryRequest, CategoryResponse } from '../types'

/**
 * CATEGORY API — all HTTP calls for the /api/categories endpoints.
 *
 * Each function maps to one REST endpoint:
 *
 *  getAll()         → GET  /api/categories
 *  getById(id)      → GET  /api/categories/:id
 *  create(data)     → POST /api/categories
 *  update(id, data) → PUT  /api/categories/:id
 *  remove(id)       → DELETE /api/categories/:id
 *
 * We use generic typing: axiosClient.get<CategoryResponse[]>(...)
 * This tells TypeScript exactly what shape the response data is,
 * giving us full autocomplete and type checking in components.
 */

const BASE = '/api/categories'

export const categoryApi = {

  /** Fetch all categories */
  getAll: async (): Promise<CategoryResponse[]> => {
    const response = await axiosClient.get<CategoryResponse[]>(BASE)
    return response.data
  },

  /** Fetch a single category by ID */
  getById: async (id: number): Promise<CategoryResponse> => {
    const response = await axiosClient.get<CategoryResponse>(`${BASE}/${id}`)
    return response.data
  },

  /** Create a new category — returns the created category with its new ID */
  create: async (data: CategoryRequest): Promise<CategoryResponse> => {
    const response = await axiosClient.post<CategoryResponse>(BASE, data)
    return response.data  // Spring returns 201 Created + the new object
  },

  /** Update an existing category */
  update: async (id: number, data: CategoryRequest): Promise<CategoryResponse> => {
    const response = await axiosClient.put<CategoryResponse>(`${BASE}/${id}`, data)
    return response.data
  },

  /** Delete a category — returns void (Spring returns 204 No Content) */
  remove: async (id: number): Promise<void> => {
    await axiosClient.delete(`${BASE}/${id}`)
  },
}
