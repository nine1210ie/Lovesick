/* Lovesick Web Push Service Worker Listeners */

self.addEventListener('push', function (event) {
  var payload = {};
  if (event.data) {
    try {
      payload = event.data.json() || {};
    } catch (_jsonErr) {
      try {
        var rawText = event.data.text();
        payload = rawText ? { body: rawText } : {};
      } catch (_textErr) {
        payload = {};
      }
    }
  }

  var title =
    typeof payload.title === 'string' && payload.title.trim()
      ? payload.title.trim()
      : 'Lovesick 新消息';
  var body =
    typeof payload.body === 'string' && payload.body.trim()
      ? payload.body.trim()
      : '你有一条新的消息通知';
  var targetUrl =
    typeof payload.url === 'string' && payload.url.trim()
      ? payload.url.trim()
      : '/';
  var icon =
    typeof payload.icon === 'string' && payload.icon.trim()
      ? payload.icon.trim()
      : '/pwa-192x192.png';

  var options = {
    body: body,
    icon: icon,
    badge: '/pwa-192x192.png',
    data: {
      url: targetUrl,
    },
  };

  if (typeof payload.tag === 'string' && payload.tag.trim()) {
    options.tag = payload.tag.trim();
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();

  var rawUrl =
    event.notification &&
    event.notification.data &&
    typeof event.notification.data.url === 'string' &&
    event.notification.data.url.trim()
      ? event.notification.data.url.trim()
      : '/';

  var targetHref = self.location.origin + '/';
  try {
    targetHref = new URL(rawUrl, self.location.origin).href;
  } catch (_err) {
    targetHref = self.location.origin + '/';
  }

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(function (clientList) {
        var exactClient = null;
        var sameOriginClient = null;

        for (var i = 0; i < clientList.length; i += 1) {
          var client = clientList[i];
          if (!client) continue;
          if (client.url === targetHref) {
            exactClient = client;
            break;
          }
          if (!sameOriginClient && client.url && client.url.indexOf(self.location.origin) === 0) {
            sameOriginClient = client;
          }
        }

        var chosenClient = exactClient || sameOriginClient;
        if (chosenClient) {
          if (
            chosenClient.url !== targetHref &&
            typeof chosenClient.navigate === 'function'
          ) {
            return chosenClient
              .navigate(targetHref)
              .catch(function () {
                return chosenClient;
              })
              .then(function (navigated) {
                var target = navigated || chosenClient;
                if (target && typeof target.focus === 'function') {
                  return target.focus();
                }
                return undefined;
              });
          }
          if (typeof chosenClient.focus === 'function') {
            return chosenClient.focus();
          }
          return undefined;
        }

        if (self.clients.openWindow) {
          return self.clients.openWindow(targetHref);
        }
        return undefined;
      })
  );
});
