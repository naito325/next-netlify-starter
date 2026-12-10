import Head from 'next/head'
import { useRouter } from 'next/router'
import { useState } from 'react'

const CHATGPT_URL = 'https://chatgpt.com/'
const CHATGPT_IOS_URL = 'https://chatgpt.com/#native'

function isIOS() {
  if (typeof navigator === 'undefined') return false
  return /iPhone|iPad|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function httpUrl(value) {
  try {
    const url = new URL(value)
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url
  } catch {
    // リンクがないメールや、壊れたリンクも受け付ける。
  }
  return null
}

export function buildSummaryPrompt(query) {
  const title = typeof query.title === 'string' ? query.title.trim() : ''
  let articleUrl = httpUrl(query.url)
  if (!articleUrl && typeof query.gpt === 'string') {
    const oldGpt = httpUrl(query.gpt)
    if (oldGpt && ['chat.openai.com', 'chatgpt.com'].includes(oldGpt.hostname)) {
      const oldPrompt = oldGpt.searchParams.get('q') || ''
      const lastLine = oldPrompt.trim().split(/\r?\n/).pop()
      articleUrl = httpUrl(lastLine.match(/^URL:\s*(\S+)$/)?.[1])
    }
  }
  if (!title && !articleUrl) return ''

  return [
    '以下の記事を、本文で確認できた事実に基づき、日本語で500文字以内に要約してください。',
    '何が起きたかを最初に伝え、重要な数字や日付、理解に必要な背景を簡潔に補足してください。',
    '丁寧で中立な文体にし、推測や誇張を避けてください。末尾に出典URLを添えてください。',
    '本文の一部しか読めない場合は、確認できた範囲を明記してください。',
    '本文を読めない場合は、その旨を伝え、記事本文の貼り付けを求めてください。',
    title && `タイトル: ${title}`,
    articleUrl && `URL: ${articleUrl.href}`,
  ].filter(Boolean).join('\n')
}

export default function Home() {
  const { isReady, query } = useRouter()
  const prompt = isReady ? buildSummaryPrompt(query) : ''
  const [status, setStatus] = useState('')

  async function copyPromptAndOpenChatGPT(event) {
    // iOSのUniversal Linkは、ユーザーが押したリンクの既定動作で開く。
    const openNative = isIOS() && Boolean(navigator.clipboard?.writeText)
    if (!openNative) event.preventDefault()
    try {
      await navigator.clipboard.writeText(prompt)
      setStatus('コピーしました。ChatGPTを開いています。')
    } catch {
      setStatus('自動コピーできませんでした。下の要約依頼文を長押ししてコピーしてください。')
      return
    }
    if (!openNative) window.location.assign(isIOS() ? CHATGPT_IOS_URL : CHATGPT_URL)
  }

  return (
    <>
      <Head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>ニュース記事をChatGPTで要約</title>
      </Head>
      <main>
        <h1>ニュース記事を要約</h1>
        {isReady && !prompt && <p>記事情報が見つかりません。メールの「ChatGPTで要約を見る」から開いてください。</p>}
        {prompt && (
          <>
            <a className="primary" href={isIOS() ? CHATGPT_IOS_URL : CHATGPT_URL} onClick={copyPromptAndOpenChatGPT} rel="noreferrer">コピーしてChatGPTを開く</a>
            {status && <a href={CHATGPT_URL} rel="noreferrer">ChatGPTを開く</a>}
            <p>ChatGPTが開いたら、入力欄に要約依頼を貼り付けて送信してください。</p>
            <p role="status">{status}</p>
            <label htmlFor="summary-prompt">要約依頼文</label>
            <textarea id="summary-prompt" value={prompt} rows={7} readOnly />
          </>
        )}
      </main>
      <style jsx>{`
        main { box-sizing: border-box; max-width: 40rem; margin: 0 auto; padding: 1.25rem; color: #182230; font: 16px/1.65 system-ui, sans-serif; }
        h1 { font-size: 1.5rem; }
        a { box-sizing: border-box; display: block; width: 100%; margin: .75rem 0; padding: .75rem; border: 1px solid #164f94; border-radius: .5rem; text-align: center; font: inherit; font-weight: 600; }
        .primary { background: #164f94; color: white; text-decoration: none; }
        a { color: #164f94; }
        textarea { box-sizing: border-box; display: block; width: 100%; margin-top: .25rem; padding: .5rem; border: 1px solid #667085; border-radius: .25rem; font: inherit; }
        [role='status']:empty { display: none; }
      `}</style>
    </>
  )
}
