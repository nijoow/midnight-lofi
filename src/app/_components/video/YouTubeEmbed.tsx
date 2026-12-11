'use client';
import { useEffect, useRef, useState } from 'react';
import YouTube, { type YouTubeProps } from 'react-youtube';
function ReadyPlayer({ videoId, ...props }: YouTubeProps) {
  const player = useRef<YouTube>(null);
  const initialVideoId = useRef(videoId);
  const previousVideoId = useRef(videoId);
  useEffect(() => {
    if (previousVideoId.current === videoId) return;
    previousVideoId.current = videoId;
    const api = player.current?.getInternalPlayer();
    if (videoId) void api?.cueVideoById({ videoId });
    else void api?.stopVideo();
  }, [videoId]);
  // react-youtube 10 resets its player when its videoId prop changes, even
  // with a stable React key. Cue subsequent tracks through the ready API.
  return <YouTube ref={player} {...props} videoId={initialVideoId.current} />;
}

// Mount react-youtube only after the API is ready. Its internal loader caches
// the first request indefinitely, including an unresolved, blocked request.
export default function YouTubeEmbed(props: YouTubeProps) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const host = window as Window & {
      YT?: { Player?: unknown };
      onYouTubeIframeAPIReady?: () => void;
    };
    if (host.YT?.Player) {
      setReady(true);
      return;
    }
    const previous = host.onYouTubeIframeAPIReady;
    const loaded = () => {
      previous?.();
      if (host.YT?.Player) setReady(true);
    };
    host.onYouTubeIframeAPIReady = loaded;
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    document.head.append(script);
    return () => {
      script.remove();
      if (host.onYouTubeIframeAPIReady === loaded)
        host.onYouTubeIframeAPIReady = previous;
    };
  }, []);
  return ready ? <ReadyPlayer {...props} /> : null;
}
