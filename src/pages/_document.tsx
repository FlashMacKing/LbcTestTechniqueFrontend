import Document, { Head, Html, Main, NextScript, type DocumentContext, type DocumentInitialProps } from 'next/document'
import { readComfort, toComfortAttributes, type Comfort } from '@/shared/comfort'

interface ComfortDocumentProps extends DocumentInitialProps {
  comfort: Comfort
}

export default class ComfortDocument extends Document<ComfortDocumentProps> {
  static async getInitialProps(context: DocumentContext): Promise<ComfortDocumentProps> {
    const initialProps = await Document.getInitialProps(context)

    // No cookie for the 404 and 500 pages, built in advance: ComfortMenu applies the choices in the browser
    return { ...initialProps, comfort: readComfort(context.req?.headers?.cookie) }
  }

  render() {
    return (
      <Html {...toComfortAttributes(this.props.comfort)}>
        <Head />
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    )
  }
}
