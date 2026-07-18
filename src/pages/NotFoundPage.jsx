import { Page, Navbar, Block } from 'framework7-react'

export default function NotFoundPage() {
  return (
    <Page>
      <Navbar title="Not found" backLink="Back" />
      <Block strong inset className="text-align-center">
        <p>This page doesn’t exist.</p>
      </Block>
    </Page>
  )
}
