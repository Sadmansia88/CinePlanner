import { useEffect, useSyncExternalStore } from 'react';
import type { Project } from '../lib/types';
import { clearJob, driveClientId, getJob, loadGoogle, MAX_VIDEO_BYTES, run, shareVideo, startUpload, subscribe } from '../lib/drive';
import { useStore } from '../lib/store';

const size = (n: number) => (n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(2)} GB` : `${(n / 1024 ** 2).toFixed(1)} MB`);
const button = 'rounded-md border border-current/20 px-3 py-1.5 text-sm font-semibold';

export function Videos({ project }: { project: Project }) {
  const { data, upsert, toast, canEdit } = useStore();
  const job = useSyncExternalStore(subscribe, () => getJob(project.id));
  const videos = project.videos ?? [];

  const team = [...new Set(data.members.filter((m) => m.projectId === project.id && m.email).map((m) => m.email.trim().toLowerCase()))];
  const share = async (fileId: string) => {
    if (!team.length) return toast('Add team members with their Gmail addresses on the Team page first.', true);
    const failed = await shareVideo(fileId, team);
    if (failed.length) toast(`Could not share with: ${failed.join(', ')}`, true);
    else toast(`Shared with ${team.length} team member${team.length > 1 ? 's' : ''}`);
  };

  // Load Google early, so the permission window opens straight from the click.
  useEffect(() => { if (driveClientId) loadGoogle().catch(() => {}); }, []);

  useEffect(() => {
    if (!job?.done) return;
    clearJob(project.id);
    upsert('projects', { ...project, videos: [...videos, job.done] }, `Video added to “${project.title}”`);
    toast('Video uploaded to Google Drive');
    if (team.length) share(job.done.id);
  }, [job?.done]);

  const pick = (file: File) => {
    if (!file.type.startsWith('video/')) return toast('Please choose a video file.', true);
    if (file.size > MAX_VIDEO_BYTES) return toast(`This video is ${size(file.size)}. The maximum is 5 GB.`, true);
    startUpload(project.id, file);
  };
  const percent = job ? Math.floor((job.sent / job.file.size) * 100) : 0;

  return (
    <section className="no-print space-y-3" aria-label="Videos">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Videos</h2>
        {canEdit && driveClientId && !job && (
          <label className={`${button} cursor-pointer focus-within:outline-2`}>
            Upload video
            <input type="file" accept="video/*" className="sr-only" onChange={(e) => { if (e.target.files?.[0]) pick(e.target.files[0]); e.target.value = ''; }} />
          </label>
        )}
      </div>
      <p className="text-sm opacity-70">
        {driveClientId ? 'Up to 5 GB per video, saved in your own Google Drive. Keep this tab open while uploading. New uploads are shared (view only) with the people on the Team page.' : 'Video upload needs VITE_GOOGLE_CLIENT_ID in the .env file.'}
      </p>
      {job && !job.done && (
        <div className="space-y-2 rounded-lg border border-current/15 p-3 text-sm">
          <p className="break-all">{job.file.name} · {size(job.sent)} of {size(job.file.size)} · {percent}%</p>
          <progress className="w-full" max={100} value={percent} />
          {job.error && <p role="alert">{job.error}</p>}
          <div className="flex gap-2">
            {!job.running && <button className={button} onClick={() => run(project.id)}>Resume</button>}
            <button className={button} onClick={() => clearJob(project.id)}>Cancel</button>
          </div>
        </div>
      )}
      {videos.length === 0 && !job && <p className="text-sm">No videos yet.</p>}
      <ul className="space-y-2">
        {videos.map((v) => (
          <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-current/15 p-3 text-sm">
            <span className="break-all">{v.name} · {size(v.size)}</span>
            <span className="flex gap-2">
              <a className={button} href={v.url} target="_blank" rel="noreferrer">Watch</a>
              {canEdit && driveClientId && <button className={button} onClick={() => share(v.id)}>Share with team</button>}
              {canEdit && <button className={button} onClick={() => upsert('projects', { ...project, videos: videos.filter((x) => x.id !== v.id) })}>Remove from list</button>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
