// 자세 영상: 유튜브 앱으로 나가지 않고 화면 안에서 바로 재생해요.
// - 휴대폰은 소리가 꺼진 영상만 저절로 재생돼서 음소거로 시작해요 (듣던 음악도 안 끊겨요)
// - 동작을 보여주는 구간만 끊김 없이 반복해요
// - 영상을 누르면 유튜브 버튼(전체화면·넘기기)이 나와요. 직접 구간 밖으로 넘기면 반복을 멈춰요
import { useEffect, useRef } from 'react'

const HOST = 'https://www.youtube-nocookie.com'

export default function MoveVideo({ id, name, clip }: { id: string; name: string; clip?: [number, number] }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const start = clip?.[0] ?? 0
  const end = clip?.[1] ?? 0

  useEffect(() => {
    if (!end) return
    let inside = false // 구간 안에서 재생되는 걸 한 번이라도 봤는지
    let heard = false
    const send = (msg: object) => frame.current?.contentWindow?.postMessage(JSON.stringify({ ...msg, id, channel: 'widget' }), HOST)

    // 음소거로 틀면 유튜브가 재생 직후에 자막을 저절로 켜서 동작을 가려요. 처음 몇 초만 꺼 줘요
    const timers: number[] = []
    const hideCaptions = () => {
      for (const ms of [0, 600, 1500, 3000])
        timers.push(window.setTimeout(() => send({ event: 'command', func: 'unloadModule', args: ['captions'] }), ms))
    }

    const onMessage = (e: MessageEvent) => {
      if (e.origin !== HOST || e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return
      let time: unknown
      try {
        time = JSON.parse(e.data)?.info?.currentTime
      } catch {
        return
      }
      heard = true
      if (typeof time !== 'number') return
      if (time >= start - 1 && time <= end + 1) {
        if (!inside) hideCaptions()
        inside = true
      }
      // 사용자가 직접 다른 곳으로 넘겼으면 그대로 보게 둬요
      else if (inside) {
        window.removeEventListener('message', onMessage)
        return
      }
      if (inside && time >= end - 0.25) send({ event: 'command', func: 'seekTo', args: [start, true] })
    }
    window.addEventListener('message', onMessage)
    // 플레이어가 준비될 때까지 "시간 알려줘"를 보내요
    const hello = window.setInterval(() => (heard ? window.clearInterval(hello) : send({ event: 'listening' })), 400)
    return () => {
      window.removeEventListener('message', onMessage)
      window.clearInterval(hello)
      timers.forEach((t) => window.clearTimeout(t))
    }
  }, [id, start, end])

  const q = new URLSearchParams({
    autoplay: '1',
    mute: '1',
    loop: '1',
    playlist: id,
    start: String(Math.floor(start)),
    playsinline: '1',
    rel: '0',
    enablejsapi: '1',
    origin: window.location.origin,
  })
  return (
    <iframe
      key={id}
      ref={frame}
      title={`${name} 자세 영상`}
      src={`${HOST}/embed/${id}?${q}`}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      style={{ display: 'block', width: '100%', aspectRatio: '16 / 9', border: 0, background: '#000', flex: 'none' }}
    />
  )
}
