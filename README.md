# MyWorkoutAS

Web para manejar una caminadora Bluetooth desde el navegador: velocidad, inclinación, entrenos guiados y resumen.
Gratis, sin suscripciones y sin instalar una app propia. Proyecto personal y familiar.

Funciona con caminadoras **FTMS** (el estándar) y con módulos **FitShow**.

| Dispositivo | Navegador |
|---|---|
| Android y computador | Chrome |
| iPhone | Bluefy (Safari no permite Bluetooth en la web) |

## Seguridad

El STOP de la app **no es una parada de emergencia**. Usa siempre la llave de seguridad y ten a mano el botón de la máquina.
Esto no es consejo médico.

## Desarrollo

```bash
cd frontend
npm ci
npm run web      # http://localhost:8081 — "Probar sin cinta" usa el simulador
npm run qa       # lint, formato, tipos y pruebas
```

Con Docker: `docker compose up -d --build` y abre `http://localhost:3150`. Para usar Bluetooth desde otro equipo hace falta HTTPS.

## Documentos

- [Plan maestro](documentación/plan-maestro.md) y [bitácora](seguimiento/bitacora.md)
- [Motivación y diseño](documentación/motivacion-y-diseno.md)
- [Reloj automático](documentación/reloj-automatico.md)
- [Investigación inicial](documentación/investigacion-inicial.md)

Créditos de código y protocolos en [NOTICIAS.md](NOTICIAS.md).
