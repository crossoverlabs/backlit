/** A server component that waits 1.5s before it renders, as a page that reads a slow database. */
export default async function Slow() {
  await new Promise((resolve) => {
    setTimeout(resolve, 1500)
  })
  return <h1>Slow page</h1>
}
