// Retain old database values for recovery without requesting retired storage URLs.
export function displayImage(url) {
  if (!url || /^https?:\/\/firebasestorage\.googleapis\.com\//i.test(url)) {
    return "/image-unavailable.svg";
  }
  return url;
}
