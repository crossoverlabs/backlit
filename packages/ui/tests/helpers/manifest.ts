/** The media type of a Backlit response. */
export const BACKLIT_MEDIA_TYPE = 'application/vnd.backlit+json'

/** The manifest of the fake app, titled "Acme admin". Its home view is `invoices.index`. */
export const MANIFEST = {
  backlit: '0.4.0',
  title: 'Acme admin',
  home: { resource: 'invoices', view: 'index' },
  navigation: [],
}
