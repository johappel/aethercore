/* Nr. 38: nur für die Meldung „Du bist dran“ (Android zeigt sie nur über einen Service Worker). Speichert nichts zwischen. */
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((list) => {
    const open = list.find((c) => c.url === e.notification.data) || list[0];
    return open ? open.focus() : self.clients.openWindow(e.notification.data);
  }));
});
