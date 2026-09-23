/*
 * @backlit/ui
 *
 * (c) Backlit
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

import type { DatalistNode, TableNode } from '@backlit/contract'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

import { INDICATOR_HUES } from '@backlit/shadcn-design-system'

import { BacklitNode } from '../src/node.tsx'
import { indicatorHueOf } from '../src/utils.ts'
import { BacklitProvider } from '../src/provider.tsx'
import type { BacklitClientContract, NavigateFunction } from '../src/types.ts'
import { elementFor, testLink, testNavigate, testSearchParams } from './harness.tsx'

/** The block reads nothing from the client; the provider needs one all the same. */
const client = {} as BacklitClientContract

function renderNode(
  node: DatalistNode | TableNode,
  navigate: NavigateFunction = testNavigate,
  locale?: string
): ReturnType<typeof render> {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <BacklitProvider
        client={client}
        locale={locale}
        link={testLink}
        navigate={navigate}
        searchParams={testSearchParams()}
      >
        <BacklitNode node={node} />
      </BacklitProvider>
    </QueryClientProvider>
  )
}

describe('TableBlock | row click', () => {
  function tableNode(data: Record<string, unknown>[]): TableNode {
    return {
      kind: 'table',
      fields: [{ kind: 'text', name: 'number', label: 'Order' }],
      targets: [{ kind: 'link', resource: 'orders', view: 'detail' }],
      data,
    }
  }

  test('navigates to the row target when the row is clicked', () => {
    const navigate = vi.fn()
    const { container } = renderNode(
      tableNode([{ number: 'A-1042', $click: { target: 0, args: [42] } }]),
      navigate
    )

    fireEvent.click(elementFor(container, 'tbody tr'))

    expect(navigate).toHaveBeenCalledWith({
      resource: 'orders',
      view: 'detail',
      args: ['42'],
    })
  })

  test('preserves the surface on the row target', () => {
    const navigate = vi.fn()
    const { container } = renderNode(
      {
        kind: 'table',
        fields: [{ kind: 'text', name: 'number', label: 'Order' }],
        targets: [{ kind: 'link', resource: 'orders', view: 'detail', mode: 'drawer' }],
        data: [{ number: 'A-1042', $click: { target: 0, args: [42] } }],
      },
      navigate
    )

    fireEvent.click(elementFor(container, 'tbody tr'))

    expect(navigate).toHaveBeenCalledWith({
      resource: 'orders',
      view: 'detail',
      args: ['42'],
      mode: 'drawer',
    })
  })

  test('navigates to the row target when Enter is pressed on the row', () => {
    const navigate = vi.fn()
    const { container } = renderNode(
      tableNode([{ number: 'A-1042', $click: { target: 0, args: [42] } }]),
      navigate
    )
    const row = elementFor(container, 'tbody tr')

    fireEvent.keyDown(row, { key: 'Enter' })

    expect(navigate).toHaveBeenCalledWith({
      resource: 'orders',
      view: 'detail',
      args: ['42'],
    })
  })

  test('draws a plain row when the row carries no click', () => {
    const navigate = vi.fn()
    const { container } = renderNode(tableNode([{ number: 'A-1042' }]), navigate)
    const row = elementFor(container, 'tbody tr')

    fireEvent.click(row)
    fireEvent.keyDown(row, { key: 'Enter' })

    expect(row).not.toHaveAttribute('tabindex')
    expect(navigate).not.toHaveBeenCalled()
  })

  test('draws the row targets as a menu and links through an entry', async () => {
    const navigate = vi.fn()
    renderNode(
      {
        kind: 'table',
        fields: [{ kind: 'text', name: 'number', label: 'Order' }],
        targets: [{ kind: 'visit', resource: 'customers', view: 'detail' }],
        data: [
          {
            number: 'A-1042',
            $actions: [{ target: 0, args: [7], text: 'View customer', icon: 'users' }],
          },
        ],
      },
      navigate
    )

    fireEvent.click(screen.getByRole('button', { name: 'Row actions' }))

    // A visit in the row menu has an address, so the entry draws as a link and
    // the host builds the URL ([[0179]]). Asking for the menu item by its role
    // also holds the host to passing on what the menu attaches: an entry that
    // kept the address but lost the role would not answer this query.
    expect(await screen.findByRole('menuitem', { name: 'View customer' })).toHaveAttribute(
      'href',
      '/customers/detail/7'
    )
    expect(navigate).not.toHaveBeenCalled()
  })

  test('draws no actions column when no row carries targets', () => {
    const { container } = renderNode(tableNode([{ number: 'A-1042' }]), vi.fn())

    expect(container.querySelectorAll('tbody tr:first-child td')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Row actions' })).not.toBeInTheDocument()
  })

  test('does not open the row when a link inside one of its cells is clicked', () => {
    const navigate = vi.fn()
    renderNode(
      {
        kind: 'table',
        fields: [
          {
            kind: 'ref',
            name: 'customer',
            label: 'Customer',
            display: {
              kind: 'text',
              name: 'name',
              label: '',
              link: { kind: 'link', resource: 'customers', view: 'detail' },
            },
          },
        ],
        targets: [{ kind: 'link', resource: 'orders', view: 'detail' }],
        data: [
          {
            customer: { value: 'Ada', args: [7] },
            $click: { target: 0, args: [42] },
          },
        ],
      },
      navigate
    )
    const link = screen.getByRole('link', { name: 'Ada' })
    link.addEventListener('click', (event) => event.preventDefault())

    fireEvent.click(link)

    expect(navigate).not.toHaveBeenCalled()
  })
})

function propertiesNode(node: Partial<DatalistNode> = {}): DatalistNode {
  return {
    kind: 'datalist',
    fields: [{ kind: 'text', name: 'number', label: 'Order' }],
    data: { number: 'A-1042' },
    ...node,
  }
}

describe('DatalistBlock', () => {
  test('draws each field as its label and its value', () => {
    renderNode(
      propertiesNode({
        fields: [
          { kind: 'text', name: 'number', label: 'Order' },
          {
            kind: 'number',
            name: 'total',
            label: 'Total',
            format: 'currency',
            currency: 'USD',
          },
        ],
        data: { number: 'A-1042', total: { value: 1220, currency: 'USD' } },
      })
    )

    expect(screen.getByText('Order')).toBeInTheDocument()
    expect(screen.getByText('A-1042')).toBeInTheDocument()
    expect(screen.getByText('Total')).toBeInTheDocument()
    expect(screen.getByText('$1,220')).toBeInTheDocument()
  })

  test('keeps a currency fraction that is not zero', () => {
    renderNode(
      propertiesNode({
        fields: [
          { kind: 'number', name: 'total', label: 'Total', format: 'currency', currency: 'USD' },
        ],
        data: { total: 1220.5 },
      })
    )

    expect(screen.getByText('$1,220.50')).toBeInTheDocument()
  })

  test('pins the fraction digits the field declares', () => {
    renderNode(
      propertiesNode({
        fields: [
          {
            kind: 'number',
            name: 'total',
            label: 'Total',
            format: 'currency',
            currency: 'USD',
            decimals: 2,
          },
          {
            kind: 'number',
            name: 'rounded',
            label: 'Rounded',
            format: 'currency',
            currency: 'USD',
            decimals: 0,
          },
        ],
        data: { total: 1220, rounded: 412222.89 },
      }),
      testNavigate,
      'en-US'
    )

    expect(screen.getByText('$1,220.00')).toBeInTheDocument()
    expect(screen.getByText('$412,223')).toBeInTheDocument()
  })

  test('draws the compact variant with at most one decimal, for any format', () => {
    renderNode(
      propertiesNode({
        fields: [
          {
            kind: 'number',
            name: 'subscribers',
            label: 'Subscribers',
            format: 'integer',
            displayVariant: 'compact',
          },
          {
            kind: 'number',
            name: 'revenue',
            label: 'Revenue',
            format: 'currency',
            currency: 'USD',
            displayVariant: 'compact',
          },
          {
            kind: 'number',
            name: 'sent',
            label: 'Sent',
            format: 'progress',
            max: 12480,
            displayVariant: 'compact',
          },
        ],
        data: { subscribers: 12480, revenue: 1200000, sent: 4200 },
      }),
      testNavigate,
      'en-US'
    )

    expect(screen.getByText('12.5K')).toBeInTheDocument()
    expect(screen.getByText('$1.2M')).toBeInTheDocument()
    expect(screen.getByText('4.2K of 12.5K · 34%')).toBeInTheDocument()
  })

  test('draws a progress field as a bar with the count, the total, and the share', () => {
    const { container } = renderNode(
      propertiesNode({
        fields: [{ kind: 'number', name: 'sent', label: 'Sent', format: 'progress', max: 12480 }],
        data: { sent: 4200 },
      })
    )

    const bar = screen.getByRole('progressbar')
    expect(bar).toHaveAttribute('aria-valuenow', '4200')
    expect(bar).toHaveAttribute('aria-valuemax', '12480')
    expect((bar.firstElementChild as HTMLElement).style.width).toBe(`${(4200 / 12480) * 100}%`)
    expect(container.querySelector('[data-slot="progress"]')).toHaveTextContent(
      '4,200 of 12,480 · 34%'
    )
  })

  test('reads a per-record total from the value and caps the bar at full', () => {
    const { container } = renderNode(
      propertiesNode({
        fields: [{ kind: 'number', name: 'sent', label: 'Sent', format: 'progress' }],
        data: { sent: { value: 120, max: 100 } },
      })
    )

    const bar = screen.getByRole('progressbar')
    expect((bar.firstElementChild as HTMLElement).style.width).toBe('100%')
    expect(container.querySelector('[data-slot="progress"]')).toHaveTextContent('120 of 100 · 120%')
  })

  test('draws a progress with no total as the count alone', () => {
    const { container } = renderNode(
      propertiesNode({
        fields: [{ kind: 'number', name: 'sent', label: 'Sent', format: 'progress' }],
        data: { sent: 4200 },
      })
    )

    expect(container.querySelector('[role="progressbar"]')).toBeNull()
    expect(screen.getByText('4,200')).toBeInTheDocument()
  })

  test('draws a markdown field as rendered content, with raw HTML as text', () => {
    const { container } = renderNode(
      propertiesNode({
        fields: [{ kind: 'text', name: 'body', label: 'Body', format: 'markdown' }],
        data: { body: '# Issue 42\n\nA <b>raw</b> line' },
      })
    )

    const markdown = elementFor(container, '[data-slot="markdown"]')
    expect(markdown.querySelector('h1')).toHaveTextContent('Issue 42')
    expect(markdown.querySelector('b')).toBeNull()
    expect(markdown).toHaveTextContent('A <b>raw</b> line')
  })

  // An identifier draws in the mono font with a copy control that writes the
  // wire value ([[0199]]).
  // The wire value is the JSON text, and the renderer lays it out ([[0201]]).
  test('draws JSON text pretty-printed in a code block', () => {
    const { container } = renderNode(
      propertiesNode({
        fields: [{ kind: 'json', name: 'metadata', label: 'Metadata' }],
        data: { metadata: '{"plan":"pro","seats":[1,2]}' },
      })
    )

    const block = elementFor(container, '[data-slot="code-block"]')
    expect(block.textContent).toBe(JSON.stringify({ plan: 'pro', seats: [1, 2] }, null, 2))
    // Code reads from the start of its lines, whatever the container aligns to.
    expect(block).toHaveClass('text-start')
  })

  // An image is its URL on the wire, drawn by its variant ([[0202]]).
  test('draws an image as a thumbnail, and as an avatar with its alternative text', () => {
    const { container } = renderNode(
      propertiesNode({
        fields: [
          { kind: 'image', name: 'photo', label: 'Photo', alt: 'Product photo' },
          { kind: 'image', name: 'avatar', label: 'Avatar', displayVariant: 'avatar' },
        ],
        data: {
          photo: 'https://cdn.test/watch.png',
          avatar: { value: 'https://cdn.test/ada.png', alt: 'Ada' },
        },
      })
    )

    const thumbnail = elementFor(container, '[data-slot="thumbnail"]')
    expect(thumbnail).toHaveAttribute('src', 'https://cdn.test/watch.png')
    expect(thumbnail).toHaveAttribute('alt', 'Product photo')
    expect(elementFor(container, '[data-slot="avatar"]')).toBeInTheDocument()
  })

  test('draws the image of a group before its other members', () => {
    const { container } = renderNode(
      propertiesNode({
        fields: [
          {
            kind: 'group',
            name: 'product',
            label: 'Product',
            fields: [
              { kind: 'text', name: 'name', label: 'Name' },
              { kind: 'image', name: 'photo', label: 'Photo' },
              { kind: 'text', name: 'sku', label: 'SKU' },
            ],
          },
        ],
        data: { product: { name: 'Watch', photo: 'https://cdn.test/watch.png', sku: 'W-1' } },
      })
    )

    const group = elementFor(container, '[data-slot="group-with-image"]')
    const [first, stack] = [...group.children]
    expect(first).toHaveAttribute('data-slot', 'thumbnail')
    expect(stack?.textContent).toBe('WatchW-1')
  })

  test('draws JSON text that does not parse as it is', () => {
    const { container } = renderNode(
      propertiesNode({
        fields: [{ kind: 'json', name: 'metadata', label: 'Metadata' }],
        data: { metadata: '{"plan": pro' },
      })
    )

    expect(elementFor(container, '[data-slot="code-block"]').textContent).toBe('{"plan": pro')
  })

  test('draws a text identifier in the mono font with a copy control', async () => {
    const writeText = vi.fn(() => Promise.resolve())
    Object.assign(navigator, { clipboard: { writeText } })

    const { container } = renderNode(
      propertiesNode({
        fields: [{ kind: 'text', name: 'sku', label: 'SKU', format: 'identifier' }],
        data: { sku: 'SKU-1042' },
      })
    )

    const identifier = elementFor(container, '[data-slot="identifier"]')
    expect(identifier).toHaveClass('font-mono')
    expect(identifier).toHaveTextContent('SKU-1042')

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    expect(writeText).toHaveBeenCalledWith('SKU-1042')
    expect(await screen.findByRole('button', { name: 'Copied' })).toBeInTheDocument()
  })

  // The mark takes the record's colour first, the tone next, and a hue derived
  // from the value when it has neither ([[0200]]).
  test('draws an indicator in the colour or the tone the value carries', () => {
    const { container } = renderNode(
      propertiesNode({
        fields: [
          { kind: 'text', name: 'label', label: 'Label', displayVariant: 'indicator' },
          { kind: 'text', name: 'queue', label: 'Queue', displayVariant: 'indicator' },
        ],
        data: {
          label: { value: 'Bugs', color: '#d73a4a' },
          queue: { value: 'billing', tone: 'danger' },
        },
      })
    )

    const [label, queue] = Array.from(container.querySelectorAll('[data-slot="indicator"]'))
    expect(label).toHaveStyle({ '--indicator-color': '#d73a4a' })
    expect(queue).toHaveStyle({ '--indicator-color': 'var(--destructive)' })
    expect(screen.getByText('Bugs')).toBeInTheDocument()
    expect(screen.getByText('billing')).toBeInTheDocument()
  })

  test('draws an indicator in the tone on the node, else in a hue derived from the value', () => {
    const { container } = renderNode(
      propertiesNode({
        fields: [
          {
            kind: 'text',
            name: 'queue',
            label: 'Queue',
            displayVariant: 'indicator',
            tone: 'warning',
          },
          { kind: 'text', name: 'first', label: 'First', displayVariant: 'indicator' },
          { kind: 'text', name: 'second', label: 'Second', displayVariant: 'indicator' },
          { kind: 'text', name: 'other', label: 'Other', displayVariant: 'indicator' },
        ],
        data: { queue: 'billing', first: 'Design', second: 'Design', other: 'Engineering' },
      })
    )

    const marks = Array.from(container.querySelectorAll<HTMLElement>('[data-slot="indicator"]'))
    const hues = marks.map((mark) => mark.style.getPropertyValue('--indicator-color'))

    expect(hues[0]).toBe('var(--warning)')
    expect(hues[1]).toMatch(/^var\(--indicator-(10|[1-9])\)$/)
    expect(hues[1]).toBe(hues[2])
    expect(hues[3]).not.toBe(hues[1])
  })

  test('draws an enum indicator in the option tone, else in a hue from the option value', () => {
    const { container } = renderNode(
      propertiesNode({
        fields: [
          {
            kind: 'enum',
            name: 'status',
            label: 'Status',
            displayVariant: 'indicator',
            cardinality: 'many',
            options: [
              { value: 'urgent', label: 'Urgent', tone: 'danger' },
              { value: 'design', label: 'Design' },
            ],
          },
        ],
        data: { status: ['urgent', 'design'] },
      })
    )

    const marks = Array.from(container.querySelectorAll<HTMLElement>('[data-slot="indicator"]'))
    expect(marks.map((mark) => mark.style.getPropertyValue('--indicator-color'))).toEqual([
      'var(--destructive)',
      `var(--indicator-${indicatorHueOf('design', INDICATOR_HUES)})`,
    ])
    expect(screen.getByText('Urgent')).toBeInTheDocument()
    expect(screen.getByText('Design')).toBeInTheDocument()
  })

  test('draws a number identifier without grouping, and copies the digits', () => {
    const writeText = vi.fn(() => Promise.resolve())
    Object.assign(navigator, { clipboard: { writeText } })

    const { container } = renderNode(
      propertiesNode({
        fields: [{ kind: 'number', name: 'id', label: 'ID', format: 'identifier' }],
        data: { id: 1042 },
      }),
      testNavigate,
      'en-US'
    )

    const identifier = elementFor(container, '[data-slot="identifier"]')
    expect(identifier).toHaveTextContent('1042')

    fireEvent.click(screen.getByRole('button', { name: 'Copy' }))
    expect(writeText).toHaveBeenCalledWith('1042')
  })

  test('stacks a markdown field on the full width, and keeps a short field in a row', () => {
    const { container } = renderNode(
      propertiesNode({
        fields: [
          { kind: 'text', name: 'subject', label: 'Subject' },
          { kind: 'text', name: 'body', label: 'Body', format: 'markdown' },
        ],
        data: { subject: 'Issue 42', body: 'A long text' },
      })
    )

    const [subject, body] = [...container.querySelectorAll('dl > div')]
    expect(subject).toHaveAttribute('data-layout', 'row')
    expect(subject?.querySelector('dd')).toHaveClass('@md:text-end')

    // Long text is never aligned to the end, at each width of the list.
    expect(body).toHaveAttribute('data-layout', 'stacked')
    expect(body).not.toHaveClass('@md:flex-row')
    expect(body?.querySelector('dd')).not.toHaveClass('@md:text-end')
    expect(body?.querySelector('dd')).not.toHaveClass('@md:shrink-0')
  })

  // In a row the name keeps its width and the value gives way, so a long value
  // wraps inside the list instead of pushing past its edge.
  test('lets the value of a row shrink, and keeps the width of its name', () => {
    const { container } = renderNode(
      propertiesNode({
        fields: [{ kind: 'text', name: 'subject', label: 'Subject' }],
        data: { subject: 'Issue 42' },
      })
    )

    const row = elementFor(container, '[data-layout="row"]')
    expect(row.querySelector('dt')).toHaveClass('@md:shrink-0')
    expect(row.querySelector('dd')).toHaveClass('min-w-0')
    expect(row.querySelector('dd')).not.toHaveClass('@md:shrink-0')
  })

  test('formats currency with the locale supplied by the host', () => {
    renderNode(
      propertiesNode({
        fields: [
          {
            kind: 'number',
            name: 'total',
            label: 'Total',
            format: 'currency',
          },
        ],
        data: { total: { value: 1220, currency: 'EUR' } },
      }),
      testNavigate,
      'de-DE'
    )

    const expected = new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR',
      trailingZeroDisplay: 'stripIfInteger',
    }).format(1220)
    expect(screen.getByText(expected, { normalizer: (text) => text })).toBeInTheDocument()
  })

  test('formats dates with the same host locale', () => {
    const value = '2026-08-14T12:00:00.000Z'
    renderNode(
      propertiesNode({
        fields: [{ kind: 'date', name: 'placedAt', label: 'Placed at' }],
        data: { placedAt: value },
      }),
      testNavigate,
      'de-DE'
    )

    const expected = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium' }).format(
      new Date(value)
    )
    expect(screen.getByText(expected)).toBeInTheDocument()
  })

  test('shows a datetime in the field zone and names the zone when it is not the viewer zone', () => {
    renderNode(
      propertiesNode({
        fields: [
          {
            kind: 'date',
            name: 'placedAt',
            label: 'Placed at',
            displayVariant: 'datetime',
            timeZone: 'Asia/Kolkata',
          },
        ],
        data: { placedAt: '2026-08-14T05:30:00.000Z' },
      }),
      testNavigate,
      'en-US'
    )

    expect(screen.getByText('Aug 14, 2026, 11:00 AM GMT+5:30')).toBeInTheDocument()
  })

  test('shows a day as the calendar date it names, in every zone', () => {
    renderNode(
      propertiesNode({
        fields: [{ kind: 'date', name: 'closedOn', label: 'Closed on', precision: 'day' }],
        data: { closedOn: '2026-08-14' },
      }),
      testNavigate,
      'en-US'
    )

    expect(screen.getByText('Aug 14, 2026')).toBeInTheDocument()
  })

  test('shows a time as the wall clock it names', () => {
    renderNode(
      propertiesNode({
        fields: [{ kind: 'date', name: 'opensAt', label: 'Opens at', precision: 'time' }],
        data: { opensAt: '09:30' },
      }),
      testNavigate,
      'en-US'
    )

    expect(screen.getByText('9:30 AM')).toBeInTheDocument()
  })

  test('shows a relative phrase inside seven days and a medium date outside', () => {
    const soon = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString()
    const later = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)

    renderNode(
      propertiesNode({
        fields: [
          { kind: 'date', name: 'soon', label: 'Soon', displayVariant: 'relative' },
          { kind: 'date', name: 'later', label: 'Later', displayVariant: 'relative' },
        ],
        data: { soon, later: later.toISOString() },
      }),
      testNavigate,
      'en-US'
    )

    expect(screen.getByText('in 2 days')).toBeInTheDocument()
    expect(
      screen.getByText(new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(later))
    ).toBeInTheDocument()
  })

  test('draws a field through the component registered for its kind', () => {
    renderNode(
      propertiesNode({
        fields: [
          {
            kind: 'enum',
            name: 'status',
            label: 'Status',
            displayVariant: 'badge',
            options: [{ value: 'paid', label: 'Paid', tone: 'success' }],
          },
        ],
        data: { status: 'paid' },
      })
    )

    expect(screen.getByText('Paid')).toBeInTheDocument()
  })

  test('links a badge without changing its display variant', () => {
    renderNode(
      propertiesNode({
        fields: [
          {
            kind: 'enum',
            name: 'status',
            label: 'Status',
            displayVariant: 'badge',
            link: { kind: 'link', resource: 'orders', view: 'detail' },
            options: [{ value: 'paid', label: 'Paid', tone: 'success' }],
          },
        ],
        data: { status: { value: 'paid', args: [42] } },
      })
    )

    expect(screen.getByRole('link', { name: 'Paid' })).toHaveAttribute('href', '/orders/detail/42')
  })

  test('keeps a row with no value and marks it as empty', () => {
    renderNode(
      propertiesNode({
        fields: [{ kind: 'text', name: 'phone', label: 'Phone' }],
        data: { phone: null },
      })
    )

    expect(screen.getByText('Phone')).toBeInTheDocument()
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  test('draws a field description under its label', () => {
    renderNode(
      propertiesNode({
        fields: [
          { kind: 'text', name: 'note', label: 'Note', description: 'Shown on the receipt' },
        ],
        data: { note: 'Leave at door' },
      })
    )

    expect(screen.getByText('Shown on the receipt')).toBeInTheDocument()
  })
})

describe('DatalistBlock | groups', () => {
  const address: DatalistNode = propertiesNode({
    fields: [
      {
        kind: 'group',
        name: 'address',
        label: 'Shipping address',
        fields: [
          { kind: 'text', name: 'line1', label: 'Line 1' },
          { kind: 'text', name: 'line2', label: 'Line 2' },
          { kind: 'text', name: 'city', label: 'City' },
        ],
      },
    ],
    data: { address: { line1: '12 Baker St', line2: null, city: 'London' } },
  })

  test('draws one label for the group and every part under it', () => {
    renderNode(address)

    expect(screen.getByText('Shipping address')).toBeInTheDocument()
    expect(screen.getByText('12 Baker St')).toBeInTheDocument()
    expect(screen.getByText('London')).toBeInTheDocument()
  })

  test('does not draw the labels of the fields inside it', () => {
    renderNode(address)

    expect(screen.queryByText('Line 1')).not.toBeInTheDocument()
    expect(screen.queryByText('City')).not.toBeInTheDocument()
  })

  test('leaves out a part with no value rather than drawing a gap', () => {
    renderNode(address)

    expect(screen.queryByText('—')).not.toBeInTheDocument()
  })

  test('marks the whole property empty when no part has a value', () => {
    renderNode({
      ...address,
      data: { address: { line1: null, line2: null, city: null } },
    })

    expect(screen.getByText('—')).toBeInTheDocument()
  })
})

describe('TableBlock | footer', () => {
  const fields: TableNode['fields'] = [
    { kind: 'text', name: 'item', label: 'Item' },
    { kind: 'number', name: 'quantity', label: 'Qty', format: 'integer' },
    {
      kind: 'number',
      name: 'unitPrice',
      label: 'Unit price',
      format: 'currency',
      currency: 'USD',
    },
    {
      kind: 'number',
      name: 'lineTotal',
      label: 'Total',
      format: 'currency',
      currency: 'USD',
    },
  ]

  function tableNode(footer?: TableNode['footer']): TableNode {
    return {
      kind: 'table',
      fields,
      data: [
        {
          item: 'Mug',
          quantity: 2,
          unitPrice: { value: 9, currency: 'USD' },
          lineTotal: { value: 18, currency: 'USD' },
        },
      ],
      ...(footer && { footer }),
    }
  }

  test('draws no footer when the table summarises nothing', () => {
    const { container } = renderNode(tableNode())

    expect(container.querySelector('tfoot')).toBeNull()
  })

  test('spans the label across every column before the first field a footer row names', () => {
    const { container } = renderNode(
      tableNode([{ label: 'Subtotal', values: { lineTotal: { value: 896.97, currency: 'USD' } } }])
    )
    const label = container.querySelector('tfoot td')

    expect(label?.textContent).toBe('Subtotal')
    expect(label?.getAttribute('colspan')).toBe('3')
  })

  test('shortens the span when a footer row names an earlier field too', () => {
    const { container } = renderNode(
      tableNode([
        {
          label: 'Total',
          values: {
            unitPrice: { value: 9, currency: 'USD' },
            lineTotal: { value: 986.67, currency: 'USD' },
          },
        },
      ])
    )
    const label = container.querySelector('tfoot td')

    expect(label?.getAttribute('colspan')).toBe('2')
  })

  test('draws a footer value through the component its field names', () => {
    renderNode(
      tableNode([{ label: 'Subtotal', values: { lineTotal: { value: 896.97, currency: 'USD' } } }])
    )

    // The field is currency, so the footer formats as the rows above it do.
    expect(screen.getByText('$896.97')).toBeInTheDocument()
  })

  test('leaves a column the footer row does not name empty rather than shifting the rest', () => {
    const { container } = renderNode(
      tableNode([
        {
          label: 'Total',
          values: { quantity: 6, lineTotal: { value: 986.67, currency: 'USD' } },
        },
      ])
    )
    const cells = container.querySelectorAll('tfoot td')

    // Label spanning one column, then quantity, unitPrice (empty), lineTotal.
    expect(cells).toHaveLength(4)
    expect(cells[2]?.textContent).toBe('')
    expect(cells[3]?.textContent).toBe('$986.67')
  })
})
