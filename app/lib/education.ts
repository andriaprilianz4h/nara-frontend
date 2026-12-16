import { z } from 'zod'

export const educationCategorySchema = z.object({
  public_id: z.string().uuid(), code: z.string().min(1), label: z.string().min(1)
})
export const educationContentSchema = z.object({
  public_id: z.string().uuid(), title: z.string().min(1), summary: z.string(),
  published_at: z.string().min(1),
  category: z.object({ code: z.string().min(1), label: z.string().min(1) })
})
export const educationDetailSchema = educationContentSchema.omit({ summary: true }).extend({ body: z.string() })
export const educationFaqSchema = z.object({
  public_id: z.string().uuid(), question: z.string().min(1), answer: z.string().min(1)
})
export type EducationContent = z.infer<typeof educationContentSchema>
