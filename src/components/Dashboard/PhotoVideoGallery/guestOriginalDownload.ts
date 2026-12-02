// Guest-only streamed attachments. Host download and bulk-save behaviour stay unchanged.
export async function downloadGuestOriginal(url: string, filenameHint: string) {
  const signed = new URL(url, window.location.href);
  if (!['https:', 'http:'].includes(signed.protocol)) throw Error('Invalid download URL');
  if (signed.pathname.startsWith('/storage/v1/object/sign/') || signed.pathname.endsWith('/functions/v1/video-wishes-media')) signed.searchParams.set('download', filenameHint || 'download');
  let frame = document.querySelector<HTMLIFrameElement>('iframe[data-gallery-download]');
  if (!frame) {
    frame = document.createElement('iframe'); frame.name = 'gallery-original-download';
    frame.hidden = true; frame.title = 'Download'; frame.dataset.galleryDownload = 'true';
    document.body.appendChild(frame);
  }
  const anchor = document.createElement('a'); anchor.href = signed.toString();
  anchor.download = filenameHint || 'download'; anchor.target = frame.name;
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
}
