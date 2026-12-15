# Bitácora — MyWorkoutAS

## 2026-12-15 — Plan aprobado y primera versión que maneja la cinta

Hecho:
- Driver de la cinta con FTMS y FitShow, simulador que habla los dos protocolos byte a byte, motor de planes y calorías ACSM.
- Primera web usable: conectar, consola en vivo, resumen e historial local. Diseño "Altimetría".
- 63 pruebas en verde. Probada en Chrome con el simulador a 1333×690, 393×700 y 360×640.
- Investigación: arquitectura común, reloj automático, planes con fuentes, motivación y diseño.

**No probado todavía:** la cinta real con esta web, Bluefy en el iPhone, el Atajo con el reloj.

| Decisión | Elección | Motivo |
|---|---|---|
| Protocolo | FTMS primero, FitShow de respaldo | La cinta de la casa se anuncia como FTMS |
| Página oculta 10 s con la banda andando | Pausar; al cerrarla, parar | Nadie está mirando la pantalla |
| Velocidad tras reconectar | Nunca se reenvía | Seguridad |
| Alguien cambia la velocidad en la máquina | Manda la máquina | Seguridad |
| Puertos tailnet | 7060 web, 7061 API | 7050 y 7051 son de La Biblioteca |

Pendiente: cobertura por encima de 90/80, backend (Ola 1), pasar los 8 planes a JSON, subconjunto de fuentes (hoy 306 KB).

## 2026-12-14 — Investigación y plan maestro (propuesta)

Contexto: FitShow bloqueó los entrenos tras su premium (desde dic-2024). Se investigó cómo reemplazarla gratis.
Documentos: `documentación/investigacion-inicial.md`, `documentación/plan-maestro.md`.

| Decisión | Elección | Motivo |
|---|---|---|
| Referencias del proyecto | Oh Churus y Biblioteca (no `entreno`) | Indicado por Anderson |
| Costo | 100 % gratis (sin Apple Developer, sin suscripciones) | Uso personal, no justifica pagar |
| Distribución | Web en Docker por Tailscale, sin APK | Iterar en el servidor sin actualizar dispositivos |
| Bluetooth | Web Bluetooth (Chrome Android, Bluefy iPhone) | Única vía gratis sin instalar apps propias |
| Protocolo | FitShow propio (FFF0) para controlar | Las FitShow ignoran el control por FTMS |
| Apple Watch | App Entreno nativa + Atajos (NFC, fin de entreno, x-callback) | Pulso y anillos reales, sin duplicados, gratis |
| Banda de Samy | Xiaomi Band 10 / 10 Pro (difusión de pulso) | Band 9 y anteriores no transmiten |
| Planes | JSON propio + importadores (QZ XML, ZWO, intervals.icu, FIT) | Velocidad e inclinación absolutas |

Pendiente: aprobación del plan; pruebas físicas P1–P9 (Ola 0); decisiones D1, D3–D8.
