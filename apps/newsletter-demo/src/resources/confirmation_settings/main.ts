// The view and the action register on the resource when their modules run.
// The app loads this module, so both run before the first request.
import './actions.ts'
import './views.ts'

export { confirmationSettings as default } from './resource.ts'
