self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}e.waitUntil(self.registration.showNotification(d.title||'Hariram Motors',{body:d.body||'New car alert!',icon:'/logo-192.jpg',badge:'/logo-96.jpg',data:{url:d.url||'/catalog'}}));});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(clients.openWindow(e.notification.data.url||'/catalog'));});
