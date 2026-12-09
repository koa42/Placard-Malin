const SW_VERSION = 'placard-malin-auto-update-v1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('message', event => { if (event.data?.type === 'SKIP_WAITING') self.skipWaiting(); });
// Deliberately do not cache app files: the installed app always requests the latest
// GitHub Pages build. The worker only manages seamless activation of new versions.
