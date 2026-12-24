<p align="center">
  <img src="public/hiposim-mark.svg" width="128" height="128" alt="Logo de HipoSim: cabeza de hipopótamo sobre fondo azul" />
</p>

<h1 align="center">HipoSim</h1>

<p align="center">
  <strong>Simulador de hipotecas y de compra de vivienda en Salamanca, Castilla y León</strong><br />
  App de escritorio para macOS y Windows · cálculo local, sin cuentas ni conexión
</p>

<p align="center">
  <a href="https://github.com/itsAlexNoir/hiposim/releases/latest"><img src="https://img.shields.io/github/v/release/itsAlexNoir/hiposim?label=descargar&color=3987e5" alt="Última versión" /></a>
  <a href="https://github.com/itsAlexNoir/hiposim/actions/workflows/ci.yml"><img src="https://github.com/itsAlexNoir/hiposim/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Tauri-v2-24c8db" alt="Tauri v2" />
  <img src="https://img.shields.io/badge/plataformas-macOS%20%7C%20Windows-555" alt="macOS y Windows" />
</p>

<p align="center">
  <img src="docs/screenshots/panel.png" width="900" alt="Panel de HipoSim: cuota, TAE, coste total y comparativa de viviendas" />
</p>

HipoSim te ayuda a decidir una compra de vivienda con números reales: cuánto puedes pedir según la cuota que puedes pagar, cuánto pagarás de verdad en impuestos y gastos en Castilla y León, si un piso está caro para su barrio, y cómo cambia todo si sube el Euríbor. Está pensado para analizar, no solo para mirar: denso, rápido y con cada cifra explicada.

> **Aviso:** esto es un simulador, **no asesoramiento fiscal ni financiero**. Comprueba siempre las cifras con tu banco, tu notaría y la Junta de Castilla y León antes de firmar.

---

## Índice

- [Descargar e instalar](#descargar-e-instalar)
- [Qué hace](#qué-hace)
- [Capturas de pantalla](#capturas-de-pantalla)
- [Tus datos](#tus-datos)
- [Atajos de teclado](#atajos-de-teclado)
- [Importar y exportar CSV](#importar-y-exportar-csv)
- [Stack técnico](#stack-técnico)
- [Desarrollo](#desarrollo)
- [Tests](#tests)
- [Compilar la app de escritorio](#compilar-la-app-de-escritorio)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Fuentes de datos](#fuentes-de-datos)
- [Limitaciones conocidas](#limitaciones-conocidas)

---

## Descargar e instalar

Descarga el instalador de la [última versión](https://github.com/itsAlexNoir/hiposim/releases/latest):

| Sistema | Archivo |
|---|---|
| macOS (Apple Silicon, M1 o posterior) | `HipoSim_<versión>_aarch64.dmg` |
| macOS (Intel) | `HipoSim_<versión>_x64.dmg` |
| Windows 10/11 | `HipoSim_<versión>_x64-setup.exe` o `.msi` |

**macOS**: abre el `.dmg` y arrastra HipoSim a Aplicaciones. La app usa firma *ad-hoc* (sin certificado de Apple Developer), así que la primera vez macOS dirá que no puede verificar al desarrollador: haz **clic derecho → Abrir** y confirma. Solo hace falta una vez.

**Windows**: ejecuta el instalador. Si SmartScreen avisa, pulsa **Más información → Ejecutar de todas formas**.

Para actualizar, instala la versión nueva encima: tus datos se conservan (ver [Tus datos](#tus-datos)).

## Qué hace

**Inicio**: los cuatro pasos para empezar, el Euríbor de partida y un botón para restaurar los datos de ejemplo.

**Panel**: la vista de conjunto de la vivienda activa: cuota, TAE, coste total, intereses, ahorro necesario (entrada + gastos) y coste real (o ganancia) a 10 años. Indica si la operación entra dentro de los criterios habituales de los bancos (financiación LTV y esfuerzo DTI), y compara todas tus viviendas candidatas en igualdad de condiciones.

**Viviendas**: el comparador. Una tabla editable con tus pisos candidatos (precio, metros útiles y construidos, barrio, tipo, municipio rural), con importación y exportación CSV. Un gráfico de precio frente a superficie traza el €/m² de referencia de cada barrio de Salamanca y la mediana de tus viviendas, para ver de un vistazo si un piso está caro para su zona.

**Compra**: lo que cuesta comprar una vivienda concreta en Castilla y León. ITP (segunda mano) o IVA + AJD (obra nueva), con los tipos reducidos por edad, familia numerosa, discapacidad, VPO o municipio rural aplicados al momento, más notaría, registro, gestoría y tasación. Respeta la **Ley 5/2019**: los gastos de la escritura de hipoteca (notaría, registro, gestoría y AJD) los paga el banco, no tú. Muchas calculadoras online todavía se equivocan en esto.

**Hipoteca**: el simulador. Elige qué quieres calcular (**importe, cuota, plazo o tipo de interés**) a partir de los otros tres; por ejemplo, fija la cuota que puedes pagar y descubre cuánto te prestan. Soporta:

- hipoteca fija, variable (Euríbor + diferencial, revisión semestral o anual) y mixta;
- carencia parcial (solo intereses) o total;
- comisión de apertura y bonificaciones con su coste real, todo ello dentro de la **TAE** (calculada como TIR sobre los flujos reales, no como TIN × 12);
- amortización anticipada, única o recurrente, en modo *reducir cuota* o *reducir plazo*, con los intereses ahorrados y la comisión máxima legal;
- cuadro de amortización completo, gráficos por años y exportación a CSV.

**Escenarios**: fijo frente a variable frente a mixto con el Euríbor al 1 %, 3 % y 5 %; alquilar frente a comprar (alquilando e invirtiendo la diferencia, con los pagos reales de la hipoteca); cuánto tardarías en ahorrar la entrada; y un mapa de calor de la cuota según plazo y tipo, con tu hipoteca marcada.

## Capturas de pantalla

| Inicio | Viviendas |
|---|---|
| ![Pestaña Inicio](docs/screenshots/inicio.png) | ![Pestaña Viviendas](docs/screenshots/viviendas.png) |

| Hipoteca | Compra |
|---|---|
| ![Pestaña Hipoteca](docs/screenshots/hipoteca.png) | ![Pestaña Compra](docs/screenshots/compra.png) |

| Escenarios | Panel |
|---|---|
| ![Pestaña Escenarios](docs/screenshots/escenarios.png) | ![Pestaña Panel](docs/screenshots/panel.png) |

## Tus datos

Todo se queda en tu ordenador. HipoSim no tiene cuentas, ni servidor, ni analítica, y no se conecta a internet: el único enlace externo (una definición de TIN) se abre en tu navegador solo si lo pulsas.

Tus viviendas y tu configuración se guardan automáticamente en un único archivo JSON:

| Sistema | Ruta |
|---|---|
| macOS | `~/Library/Application Support/com.hiposim.app/hiposim-state.json` |
| Windows | `%APPDATA%\com.hiposim.app\hiposim-state.json` |

El guardado es seguro ante cierres inesperados: se escribe primero en un archivo temporal y luego se sustituye de una vez, y se conserva una copia de la versión anterior (`hiposim-state.json.bak`) que la app usa si el archivo principal estuviera dañado. Para empezar de cero, usa **Inicio → Restaurar datos de ejemplo**.

## Atajos de teclado

| Atajo | Acción |
|---|---|
| <kbd>⌘</kbd>/<kbd>Ctrl</kbd> + <kbd>1</kbd>…<kbd>6</kbd> | Ir a Inicio, Panel, Viviendas, Compra, Hipoteca o Escenarios |
| <kbd>←</kbd> <kbd>→</kbd> (con una pestaña enfocada) | Pestaña anterior / siguiente |
| <kbd>↑</kbd> <kbd>↓</kbd> en un campo numérico | Subir / bajar el valor (<kbd>Shift</kbd> para saltos de ×10) |
| <kbd>Enter</kbd> en un campo numérico | Confirmar el valor |

Los campos numéricos aceptan coma o punto decimal (`3,2` o `3.2`) y separadores de miles (`200.000`).

## Importar y exportar CSV

**Viviendas → Exportar CSV** genera un archivo que abre directamente en Excel o Numbers en español (UTF-8 con BOM, separador `;` y coma decimal). Úsalo como plantilla para preparar tu lista en una hoja de cálculo y vuelve a importarla con **Importar CSV**.

| Columna | Obligatoria | Ejemplo |
|---|---|---|
| `nombre` | no | `Piso en Garrido` |
| `precio` | **sí** | `200000` o `200.000` |
| `metrosConstruidos` | **sí** | `85` |
| `metrosUtiles` | no (se estima un 85 %) | `72` |
| `barrioId` | no | `garrido`, `centro`, `pizarrales`… |
| `tipoVivienda` | no | `segundaMano` (por defecto) u `obraNueva` |
| `municipioRural` | no | `true` / `false` |
| `valorReferencia` | no | `180000` |

La importación detecta el separador (`;`, `,` o tabulador) y te dice cuántas filas se han omitido y por qué. El cuadro de amortización también se puede exportar desde la pestaña **Hipoteca**.

## Stack técnico

| Pieza | Elección | Por qué |
|---|---|---|
| Shell de escritorio | [Tauri v2](https://v2.tauri.app/) (Rust) | App de ~3 MB (frente a ~100 MB de Electron). El lado Rust guarda el estado de forma atómica, agrupa las escrituras y abre diálogos nativos para exportar. Perfil `release` con LTO, `opt-level = "s"`, `panic = "abort"` y `strip` |
| UI | React 19 + TypeScript + Vite | — |
| Estado | [Zustand](https://github.com/pmndrs/zustand) | El store solo guarda *inputs*; todo lo demás se deriva con selectores puros (`src/store/selectors.ts`) con una caché compartida, así que un gráfico y una tabla no pueden desincronizarse |
| Gráficos | [Recharts](https://recharts.org/) + SVG propio (mapa de calor) | Paleta validada para contraste y daltonismo |
| Estilos | Tailwind CSS v4 | Tema oscuro único, pensado para escritorio |
| Tests | Vitest + `cargo test` | Motor de cálculo a fondo, helpers puros de la UI (formato, CSV, entrada numérica) y persistencia en Rust |
| Persistencia | `zustand/middleware persist` + comandos Rust propios | Escritura en temporal + `rename`, copia `.bak` y *debounce* de 400 ms (`src-tauri/src/persist.rs`). El webview no tiene ningún permiso de sistema de archivos. En `vite dev` usa `localStorage` |

La propiedad clave del diseño: **toda la lógica de negocio es TypeScript puro y no depende de Tauri**. Toda la app se desarrolla y se prueba con `vite dev` en un navegador normal; el shell nativo solo entra en juego al empaquetar. `src/platform/native.ts` es el único módulo que habla con Tauri, y cada una de sus funciones tiene una alternativa para el navegador.

## Desarrollo

Requisitos: [Node.js](https://nodejs.org/) LTS. Para la app nativa, además, [Rust](https://rustup.rs/) y los [prerrequisitos de Tauri](https://v2.tauri.app/start/prerequisites/) de tu sistema.

```bash
npm install
npm run dev          # http://localhost:1420 en el navegador, sin toolchain nativo
npm run tauri dev    # la app de escritorio con recarga en caliente
```

Más detalle sobre el motor, el store y cómo añadir funcionalidades: **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

## Tests

```bash
npm test                              # Vitest: motor, helpers de UI y CSV
npm run test:watch                    # modo watch
npx tsc --noEmit                      # comprobación de tipos
cd src-tauri && cargo test            # persistencia en Rust
cd src-tauri && cargo clippy --all-targets
```

Qué cubren los tests:

- **Motor (`src/core/`)**: valores dorados verificados contra la hoja de cálculo de referencia (`Calculadora de préstamos simple y tabla de amortización.xlsx`); *round-trips* del solver de 4 vías; cierre exacto del cuadro de amortización (fijo, variable, mixto, carencia y amortización anticipada); fechas de pago en fin de mes y años bisiestos; los tramos del ITP de Castilla y León; la separación de gastos de la Ley 5/2019; y alquilar frente a comprar con los pagos reales de la hipoteca.
- **UI (`src/ui/`)**: formato de importes y plazos, lectura de números en formato español e importación y exportación CSV (BOM, separadores, comillas y saltos de línea).
- **Rust (`src-tauri/src/persist.rs`)**: escritura atómica, recuperación desde `.bak` tras un archivo truncado, agrupación de escrituras y `flush` al salir.

La CI (`.github/workflows/ci.yml`) ejecuta la comprobación de tipos, los tests de Vitest y el build del frontend en cada push y pull request.

## Compilar la app de escritorio

Guía paso a paso para Windows y macOS: **[docs/BUILDING.md](docs/BUILDING.md)**.

La vía recomendada es dejar que la CI compile, porque **un instalador de macOS solo se puede generar en macOS, y uno de Windows, de forma fiable, en Windows**:

```bash
git tag v0.4.0
git push origin v0.4.0
```

Esto lanza `.github/workflows/release.yml`, que compila en `macos-latest` (Apple Silicon e Intel) y `windows-latest` y adjunta los instaladores (`.dmg`, `.msi` y `.exe`) a un GitHub Release en borrador.

Para compilar e instalar solo en tu Mac:

```bash
npx tauri build --bundles app
# resultado: src-tauri/target/release/bundle/macos/HipoSim.app → cópialo a /Aplicaciones
```

Los iconos de la app se generan a partir de `src-tauri/app-icon.svg` con `npx tauri icon app-icon.svg` (desde `src-tauri/`).

## Estructura del proyecto

```
src/core/                   motor de cálculo puro, probado a fondo, sin UI ni Tauri
  finance.ts                  primitivas financieras (equivalentes a PMT/IPMT/PPMT/PV/NPER/RATE/IRR de Excel)
  solve.ts                    solver de 4 vías: capital, cuota, plazo o tipo a partir de los otros tres
  schedule.ts                 cuadro de amortización: fijo/variable/mixto, carencia, amortización anticipada
  tae.ts                      TAE real vía TIR, con comisiones y coste de bonificaciones
  property.ts                 €/m², comparación con el barrio, coste total de propiedad
  rentbuy.ts                  alquilar frente a comprar ("alquila e invierte la diferencia")
  spain/costs.ts              ITP/IVA/AJD de Castilla y León; notaría, registro, gestoría, tasación
  spain/limits.ts             LTV, DTI, comisión máxima por amortización anticipada (Ley 5/2019)
src/data/salamanca.ts       precios de referencia por barrio y área metropolitana
src/store/
  types.ts                    tipos del estado (solo inputs)
  defaults.ts                 valores iniciales y viviendas de ejemplo
  useAppStore.ts              store Zustand + persistencia + migraciones
  selectors.ts                lógica derivada con caché compartida
  persistStorage.ts           backend de persistencia (Rust en escritorio, localStorage en navegador)
src/platform/native.ts      único puente con Tauri: estado, guardar archivo, abrir enlaces
src/ui/
  components/                 campos, botones, tarjetas, navegación accesible
  tabs/                       las 6 pestañas: Inicio, Panel, Viviendas, Compra, Hipoteca, Escenarios
  format.ts · parse.ts        formato y lectura de números en español
src-tauri/                  shell nativo (Rust)
  src/lib.rs                  comandos: load_state, save_state, clear_state, export_text_file
  src/persist.rs              guardado atómico con debounce y copia de seguridad
  app-icon.svg                fuente de todos los iconos de la app
public/hiposim-mark.svg     logo
.github/workflows/
  ci.yml                      tipos + tests + build en cada push/PR
  release.yml                 instaladores de macOS y Windows al crear un tag
```

## Fuentes de datos

- **Impuestos**: tipos de ITP, IVA y AJD verificados contra las tablas publicadas por la [Junta de Castilla y León](https://tributos.jcyl.es/) a fecha de agosto de 2026 (constante `RATES_AS_OF` en `src/core/spain/costs.ts`). Los tipos reducidos de AJD (0,5 % / 0,01 %) tienen límites de renta que la app no modela con su valor exacto: revísalos en `tributos.jcyl.es` antes de tomar una decisión.
- **Precios de mercado**: precios por barrio de Salamanca capital (idealista, cierre de mayo de 2026) y de cuatro municipios del área metropolitana (julio de 2026); ver `SALAMANCA_DATA_AS_OF` en `src/data/salamanca.ts`. No hay alquiler publicado por barrio: se usa la media de la capital como aproximación editable.
- **Euríbor**: valor inicial con la media de agosto de 2026 (2,95 %), editable en la pestaña Hipoteca.

## Limitaciones conocidas

- **Firma de código**: firma *ad-hoc* en macOS, sin Developer ID ni notarización, y sin certificado en Windows. Por eso aparecen los avisos de Gatekeeper y SmartScreen la primera vez (ver [Descargar e instalar](#descargar-e-instalar) y `docs/BUILDING.md` para configurar certificados reales).
- **Ámbito geográfico**: los impuestos son los de Castilla y León y los precios de referencia, los de Salamanca. El simulador de hipoteca sirve para cualquier sitio, pero el desglose de compra no.
- **Costes recurrentes**: el coste a 10 años y alquilar frente a comprar usan un seguro de hogar de 250 €/año e IBI, comunidad y mantenimiento a 0 €, porque dependen de cada vivienda. Todavía no son editables desde la UI.
- **Linux**: no se distribuye. Para compilar en Linux hacen falta `webkit2gtk` y `libdbus-1-dev` (ver [docs/BUILDING.md](docs/BUILDING.md#linux-como-entorno-de-desarrollo)).
