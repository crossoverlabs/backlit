// The view registers on the resource when its module runs. The app loads this
// module, so it runs before the first request. The dashboard has no action.
import './views.ts'

export { dashboard as default } from './resource.ts'
