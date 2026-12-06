import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Background } from '../background/Background.tsx';
import '../styles/global.css';
import styles from './background-lab.module.css';

type View = 'procedural' | 'split' | 'video';

/**
 * Prototype page for the procedural background, with a side-by-side comparison
 * against the reference footage. The video is picked from disk: it is never served
 * or deployed (218 MB, kept in docs/reference/).
 */
function BackgroundLab() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [view, setView] = useState<View>('procedural');
  const [paused, setPaused] = useState(false);

  useEffect(
    () => () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    },
    [videoUrl],
  );

  return (
    <>
      <Background paused={paused} />
      {videoUrl && view !== 'procedural' && (
        <video
          className={styles.video}
          data-view={view}
          src={videoUrl}
          autoPlay
          muted
          loop
          playsInline
        />
      )}
      {view === 'split' && <div className={styles.divider} aria-hidden="true" />}

      <div className={styles.panel}>
        <h1 className={styles.heading}>Background lab</h1>
        <label className={styles.file}>
          Reference video
          <input
            type="file"
            accept="video/*"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setVideoUrl(URL.createObjectURL(file));
              setView('split');
            }}
          />
        </label>
        <fieldset className={styles.views} disabled={!videoUrl}>
          <legend>View</legend>
          {(['procedural', 'split', 'video'] as const).map((v) => (
            <label key={v}>
              <input
                type="radio"
                name="view"
                checked={view === v}
                onChange={() => {
                  setView(v);
                }}
              />{' '}
              {v}
            </label>
          ))}
        </fieldset>
        <label>
          <input
            type="checkbox"
            checked={paused}
            onChange={(event) => {
              setPaused(event.target.checked);
            }}
          />{' '}
          Still frame (as with reduced motion)
        </label>
      </div>
    </>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');
createRoot(root).render(
  <StrictMode>
    <BackgroundLab />
  </StrictMode>,
);
