# Fotos de ejercicios

Las fotos de inicio (`<id>-0.webp`) y final (`<id>-1.webp`) de cada ejercicio vienen de
**free-exercise-db** (https://github.com/yuhonas/free-exercise-db), publicada bajo
**The Unlicense**, es decir, en el dominio público: se pueden copiar, modificar y distribuir
con cualquier fin, también comercial, sin atribución obligatoria. Igual la citamos.

- Origen: `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/<carpeta>/0.jpg` y `1.jpg`.
- La carpeta de origen de cada ejercicio está en `src/fuerza/biblioteca/*.ts`, campo `imagen.idFuente`.
- Cambios: reducidas a 480 px de ancho y convertidas a WebP con calidad 75.
- Regla: solo se pone una foto si muestra el mismo movimiento. Si el implemento o el apoyo cambia,
  el ejercicio la marca como `parecida` y explica la diferencia en `imagen.nota`. Si no hay foto
  honesta, `imagen` es `null` y la app usa la figura animada.

No se usan fotos de tableros de gimnasio ni de otras fuentes sin licencia.
