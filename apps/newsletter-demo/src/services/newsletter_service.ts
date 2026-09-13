import type {
  NewsletterContent,
  NewslettersRepository,
} from '../repositories/newsletters_repository.ts'

/** Owns the rules for creating and editing newsletters. */
export class NewsletterService {
  #newsletters: NewslettersRepository

  constructor(newsletters: NewslettersRepository) {
    this.#newsletters = newsletters
  }

  createDraft(content: NewsletterContent) {
    return this.#newsletters.create({ ...content, status: 'draft' })
  }

  updateDraft(id: string, content: NewsletterContent) {
    // Apply the edit rule in the write query, without a separate read.
    return this.#newsletters.update(id, content, { status: 'draft' })
  }
}
