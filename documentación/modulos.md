# Módulos de entrenamiento: fundamentos y reglas

## Series con niveles (cinta)

`frontend/src/logica/series.ts`. Cada serie define sus tramos con valores de nivel 1 y nivel 10; los niveles del medio se interpolan.

- Caminar: máximo 6,5 km/h. Inclinación máxima 10 % (12 % en niveles 9 y 10) y nunca más de 8 % por encima de 5,5 km/h.
- Saltos de más de 2 km/h o 4 % se hacen con una rampa. Ningún tramo dura menos de 30 s.
- Techo de MET por nivel: 5 (nivel 1), 7 (nivel 5), 9,5 (nivel 10). kcal con la ecuación de VO2 del ACSM.
- Subir de nivel: dos sesiones completas y fáciles, como mucho una vez por semana. Bajar: dolor, dos incompletas, dos con cansancio o más de 14 días sin hacerla. Siempre lo confirma la persona.

## Fuerza en casa

`frontend/src/fuerza/index.ts`. Catálogo propio de ejercicios con implementos, zona, patrón de movimiento, nivel y carga sobre la rodilla.

1. Filtra por implementos disponibles, zonas elegidas, nivel (hasta uno por encima) y "cuidar rodillas".
2. Reparte el tiempo: 5 min de calentamiento, 3 de estiramiento y, si hay cardio, un 35 % del resto.
3. Recorre una plantilla de patrones (empuje y tracción, horizontal y vertical, core antiextensión, antirotación, flexión y lumbar) alternando zonas.
4. Evita repetir lo de la última vez y varía cada día con una semilla por fecha.
5. Series, repeticiones y descanso por nivel (ACSM 2026: 2 o más series, 8 a 15 repeticiones, terminar con 2 o 3 en reserva).

La velita no sale en nivel bajo: el abdominal inverso cumple su función con menos riesgo para el cuello.

## Ayuno intermitente

Servidor: `entreno-service`, paquete `ayuno`, tabla `mwas_ayuno` (V4). Pantalla: `frontend/src/screens/Ayuno.tsx`.

- Un ayuno abierto por persona; no puede solaparse con el anterior.
- El inicio puede corregirse hasta 48 h atrás, nunca al futuro. Menos de 1 h se descarta. A las 72 h se cierra solo.
- Protocolos 12:12 a 23:1; los de 18 h o más quedan ocultos como avanzados.
- Aviso de salud antes del primer uso: embarazo o lactancia, trastornos de la conducta alimentaria, insulina u otras medicinas para el azúcar.
- Fases solo orientativas; no se promete "autofagia". La evidencia muestra una baja de peso parecida a comer un poco menos cada día, por eso la app insiste en proteína y fuerza.
- Consejo de entreno: desde 16 h, lo exigente después de comer; desde 20 h, suave; desde 24 h, solo caminar.
- Meta semanal de ayunos cumplidos en vez de racha diaria.

## Licencias

Los textos y el catálogo son propios. No se copió código GPL ni AGPL (QZ, Golden Cheetah, wger) ni imágenes de free-exercise-db.
