# Benchmarks

Proyecto aislado para comparar las operaciones comunes de Kolorize con otras
bibliotecas de color. No forma parte de las dependencias de runtime de la
biblioteca ni de sus pruebas. Requiere Node.js 22.12 o posterior.

## Ejecutar

Desde este directorio:

```sh
npm install
npm run test
npm run typecheck
npm run bench
npm run bench:themes
```

El benchmark compila primero Kolorize y luego empaqueta el runner y todas las
bibliotecas comparadas con Vite antes de ejecutarlos con Tinybench. Así todos
los comparadores se miden en el mismo runtime y bundle local. El tiempo se
puede ajustar con `BENCH_TIME_MS` y `BENCH_WARMUP_MS`, en milisegundos:

```sh
BENCH_TIME_MS=3000 BENCH_WARMUP_MS=500 npm run bench
```

`npm run bench:themes` mide la creación de temas completos en Kolorize y
Material Color Utilities. Cada iteración crea las variantes clara y oscura con
el mismo seed y resuelve los 29 roles comunes para medir también el coste de
materializar sus colores. Usa la variante Tonal Spot en Kolorize; MCU genera su
tema estándar con `themeFromSourceColor`.

## Casos medidos

| Operación          | Kolorize                 | Comparadores                        |
| ------------------ | ------------------------ | ----------------------------------- |
| HEX a HCT          | `Hct.hex`                | Material Color Utilities            |
| HCT a ARGB         | `Hct.from(...).toArgb()` | Material Color Utilities            |
| Contraste WCAG 2.1 | `getContrastRatio`       | Material Color Utilities y Color.js |
| Tema completo      | `createTheme`            | Material Color Utilities           |

Cada ejecución recorre una selección fija de colores para evitar medir siempre
el mismo valor. Los casos de contraste usan HEX en las APIs de las tres
bibliotecas, incluyendo el coste de conversión que exige cada API. Para
Material Color Utilities se convierte cada color a su tono HCT antes de llamar
a `Contrast.ratioOfTones`, porque no expone un cálculo de ratio directo desde
colores. No se comparan `correctColor` ni las sugerencias: las bibliotecas
elegidas no ofrecen operaciones equivalentes con la misma semántica.

Los resultados son mediciones locales, sensibles a la versión de Node.js, al
hardware y a la carga del equipo. No son garantías de rendimiento.
