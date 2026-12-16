type CapacityMessages = readonly [photoLimit: string, videoLimit: string, storageLimit: string, videosAvailable: string, photosAvailable: string];

const messages: Record<string, CapacityMessages> = {
  en: ["The photo limit has been reached.","The video limit has been reached.","The gallery storage limit has been reached.","You can still share videos.","You can still share photos."],
  ar: ["تم بلوغ الحد الأقصى للصور.","تم بلوغ الحد الأقصى لمقاطع الفيديو.","تم بلوغ الحد الأقصى لسعة تخزين المعرض.","لا يزال بإمكانك مشاركة مقاطع الفيديو.","لا يزال بإمكانك مشاركة الصور."],
  de: ["Das Fotolimit ist erreicht.","Das Videolimit ist erreicht.","Das Speicherlimit der Galerie ist erreicht.","Sie können weiterhin Videos teilen.","Sie können weiterhin Fotos teilen."],
  el: ["Έχει συμπληρωθεί το όριο φωτογραφιών.","Έχει συμπληρωθεί το όριο βίντεο.","Έχει συμπληρωθεί το όριο αποθήκευσης της συλλογής.","Μπορείτε ακόμη να μοιραστείτε βίντεο.","Μπορείτε ακόμη να μοιραστείτε φωτογραφίες."],
  es: ["Se ha alcanzado el límite de fotos.","Se ha alcanzado el límite de vídeos.","Se ha alcanzado el límite de almacenamiento de la galería.","Aún puedes compartir vídeos.","Aún puedes compartir fotos."],
  fr: ["La limite de photos est atteinte.","La limite de vidéos est atteinte.","La limite de stockage de la galerie est atteinte.","Vous pouvez encore partager des vidéos.","Vous pouvez encore partager des photos."],
  hi: ["फ़ोटो की सीमा पूरी हो गई है।","वीडियो की सीमा पूरी हो गई है।","गैलरी की स्टोरेज सीमा पूरी हो गई है।","आप अब भी वीडियो साझा कर सकते हैं।","आप अब भी फ़ोटो साझा कर सकते हैं।"],
  it: ["È stato raggiunto il limite di foto.","È stato raggiunto il limite di video.","È stato raggiunto il limite di spazio della galleria.","Puoi ancora condividere video.","Puoi ancora condividere foto."],
  ja: ["写真の上限に達しました。","動画の上限に達しました。","ギャラリーの保存容量が上限に達しました。","動画は引き続き共有できます。","写真は引き続き共有できます。"],
  nl: ["De fotolimiet is bereikt.","De videolimiet is bereikt.","De opslaglimiet van de galerie is bereikt.","Je kunt nog steeds video's delen.","Je kunt nog steeds foto's delen."],
  tr: ["Fotoğraf sınırına ulaşıldı.","Video sınırına ulaşıldı.","Galeri depolama sınırına ulaşıldı.","Video paylaşmaya devam edebilirsiniz.","Fotoğraf paylaşmaya devam edebilirsiniz."],
  vi: ["Đã đạt giới hạn số ảnh.","Đã đạt giới hạn số video.","Đã đạt giới hạn dung lượng của thư viện.","Bạn vẫn có thể chia sẻ video.","Bạn vẫn có thể chia sẻ ảnh."],
  zh: ["照片数量已达上限。","视频数量已达上限。","相册存储空间已达上限。","你仍可以分享视频。","你仍可以分享照片。"],
};

export function guestUploadCapacityCopy(locale?: string) {
  const [photoLimit, videoLimit, storageLimit, videosAvailable, photosAvailable] =
    messages[locale?.split('-')[0].toLowerCase() || 'en'] || messages.en;
  return { photoLimit, videoLimit, storageLimit, videosAvailable, photosAvailable };
}
