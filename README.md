# Tanteo para iPhone (PWA)

Tanteo es una aplicación web instalable para llevar el marcador de Pocha, Subasta, Mus y Chinchón. Guarda automáticamente la partida en el dispositivo y, después de la primera carga, funciona sin conexión.

## Publicarla

Una PWA necesita estar publicada en una dirección `https://`. Sube **todo el contenido de esta carpeta**, manteniendo las subcarpetas `assets` e `icons`, a cualquier alojamiento de páginas estáticas.

Opciones sencillas:

Puedes usar cualquier servicio de alojamiento estático con HTTPS, como GitHub Pages, Cloudflare Pages o Netlify.

No abras únicamente `index.html` desde Archivos: así puede verse, pero iPhone no permitirá instalarla ni guardar correctamente el modo sin conexión.

## Instalarla en iPhone

1. Abre el enlace publicado con **Safari**.
2. Pulsa el botón **Compartir**.
3. Elige **Añadir a pantalla de inicio**.
4. Activa **Abrir como app web**.
5. Pulsa **Añadir**.

Tanteo aparecerá con su propio icono y se abrirá a pantalla completa, como una app.

## Reglas incluidas

- **Pocha:** acierto `10 + 5 × bazas`; fallo `−5 × diferencia`. La ronda se duplica si pinta en oros.
- **Subasta:** si el equipo postor alcanza la cantidad, suma lo subastado; si falla, lo suma el equipo rival.
- **Mus:** suma de piedras por pareja en cada ronda; termina al alcanzar 40.
- **Chinchón:** permite puntos positivos y `-10`. Escribir `chinchón` termina la partida con victoria inmediata.

Los datos se guardan sólo en el iPhone mediante el almacenamiento local del navegador; no se envían a ningún servidor.
