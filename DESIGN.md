# Sistema de Diseño — SoporTI (OTI – UNSCH)

**Referencia Stitch:** Proyecto `3379203101279276098` · Design System `assets/18211596298039983604` (`SoporTI OTI UNSCH`)  
**Uso:** Guía normativa de tokens visuales, tipografía y componentes reutilizables para la implementación del frontend React + Tailwind CSS en `src/client/`.

---

## 1. Principios de Diseño
1. **Identidad institucional UNSCH:** Sobriedad académica y confianza operativa mediante azul institucional (`#0B3D91`) y acento dorado (`#F2A900`).
2. **Claridad operativa y semáforo SLA:** La urgencia del soporte debe leerse de un vistazo usando badges cromáticos consistentes (`Verde`, `Ámbar`, `Rojo`) y códigos tabulares `TK-XXXX`.
3. **100% en español y *mobile-first*:** Etiquetas, placeholders, errores y fechas en español; diseño adaptable desde `360 px` hasta `1920 px` sin desbordamiento horizontal (`RNF-05`).
4. **Accesibilidad:** Contraste mínimo WCAG 2.1 AA (`4.5:1`), estados de foco visibles (`focus:ring-2`) y jerarquía tipográfica clara.

---

## 2. Paleta de Colores (Tokens)

### 2.1 Colores Institucionales y de Superficie (extraídos de Stitch)
| Token | Hex | Uso principal |
| :--- | :--- | :--- |
| `primary-container` (Primario Marca) | `#0B3D91` | Barra de navegación, botones primarios, panel institucional de login, encabezados destacados. |
| `primary` (Primario Hover / Oscuro) | `#002869` | Estado `:hover` de botones primarios y texto destacado sobre fondos claros tintados. |
| `primary-fixed` | `#DAE2FF` | Fondo de elemento de navegación activo en modo claro o badges informativos. |
| `secondary-container` (Acento Dorado) | `#FEB316` / `#F2A900` | Indicadores de pestaña activa, borde/acento del panel de autoatención KB, detalles de marca OTI. |
| `secondary` | `#7F5700` | Texto/ícono de contraste sobre fondos dorados suaves. |
| `background` / `surface` | `#F8F9FF` (o `#F8FAFC`) | Fondo general de las páginas de la aplicación. |
| `surface-container-lowest` | `#FFFFFF` | Tarjetas, modales, formularios y tablas. |
| `surface-container-low` | `#EFF4FF` | Tarjetas secundarias, filas con hover suave, bloque de Base de Conocimiento en login. |
| `surface-container` | `#E5EEFF` | Contenedores resaltados y encabezados de tabla suaves. |
| `on-surface` / `on-background` | `#0B1C30` | Títulos y texto principal. |
| `on-surface-variant` | `#434652` | Subtítulos, etiquetas secundarias y descripciones. |
| `outline` | `#747783` | Placeholders e íconos sutiles. |
| `outline-variant` | `#C4C6D3` | Bordes de inputs, divisores y contorno sutil de tarjetas. |
| `error` / `error-container` | `#BA1A1A` / `#FFDAD6` | Mensajes de error de validación y acciones destructivas o críticas. |

### 2.2 Semáforo SLA (`RN-02`)
| Estado SLA | Fondo (`bg`) | Texto (`text`) | Punto / Borde (`dot`) | Criterio de Negocio |
| :--- | :--- | :--- | :--- | :--- |
| **En tiempo** | `#DCFCE7` | `#166534` | `#16A34A` | Tiempo consumido `< 80%` del SLA |
| **En riesgo** | `#FEF3C7` | `#92400E` | `#D97706` | Tiempo consumido `≥ 80%` y `≤ 100%` |
| **Vencido** | `#FEE2E2` | `#991B1B` | `#DC2626` | Tiempo consumido `> 100%` |

### 2.3 Estados y Prioridades del Ticket
| Concepto | Valor | Estilo Sugerido (Pill) |
| :--- | :--- | :--- |
| **Estado** | `Abierto` | Fondo `#DBEAFE`, texto `#1E40AF` |
| **Estado** | `En progreso` | Fondo `#E0E7FF`, texto `#3730A3` |
| **Estado** | `En espera` | Fondo `#FEF3C7`, texto `#92400E` |
| **Estado** | `Resuelto` | Fondo `#DCFCE7`, texto `#166534` |
| **Estado** | `Cerrado` | Fondo `#F1F5F9`, texto `#475569` |
| **Prioridad** | `Crítica (4 h)` | Fondo `#FEE2E2`, texto `#991B1B`, borde `#FCA5A5` |
| **Prioridad** | `Alta (8 h)` | Fondo `#FFEDD5`, texto `#9A3412`, borde `#FDBA74` |
| **Prioridad** | `Media (24 h)` | Fondo `#FEF9C3`, texto `#854D0E`, borde `#FDE047` |
| **Prioridad** | `Baja (72 h)` | Fondo `#F1F5F9`, texto `#334155`, borde `#CBD5E1` |

---

## 3. Tipografía y Escala

- **Familia principal (`sans` / `headline` / `body` / `label`):** `'Inter', system-ui, -apple-system, sans-serif` (pesos `400`, `500`, `600`, `700`, `800`).
- **Familia monoespaciada (`mono`):** `'JetBrains Mono', ui-monospace, monospace` con `tabular-nums` obligatorio para códigos **`TK-XXXX`**, horas de SLA y cifras de KPI.

| Nivel | Tamaño / Peso | Line-height | Uso |
| :--- | :--- | :--- | :--- |
| **Display / Hero** | `30px–36px` (`text-3xl`/`4xl`) · `700`–`800` | `1.2` | Panel institucional de Login, Hero de KB |
| **Page Title (H1)** | `24px` (`text-2xl`) · `700` | `1.3` | Títulos principales (`Mis tickets`, `Panel de control gerencial`) |
| **Section Title (H2)** | `18px` (`text-lg`) · `600` | `1.4` | Encabezados de tarjeta, gráficos, sección de conversación |
| **Body** | `14px` (`text-sm`) · `400`–`500` | `1.5` | Formularios, tablas, descripciones, comentarios |
| **Caption / Badge** | `12px` (`text-xs`) · `500`–`600` | `1.4` | Pills de estado, SLA, marcas de tiempo, metadatos |

---

## 4. Forma, Espaciado y Elevación

- **Radio de bordes (`ROUND_EIGHT`):**
  - Controles, inputs, botones y elementos de menú: `rounded-lg` (`8px` / `0.5rem`).
  - Tarjetas, paneles y tablas contenedoras: `rounded-xl` (`12px` / `0.75rem`).
  - Badges, pills y avatares: `rounded-full` (`9999px`).
- **Sombras y bordes:** Tarjetas limpias sobre `#FFFFFF` con `border border-[#C4C6D3]/60` (o `border-slate-200`) y `shadow-sm`; evitar sombras pesadas.
- **Contenedor máximo:** `max-w-7xl mx-auto px-4 md:px-8` con espacio vertical uniforme (`py-6 md:py-8`, `gap-6`).

---

## 5. Componentes Reutilizables Base (para `src/client/components/`)

1. **`AppShell` (Header + Navegación responsiva + Footer):**
   - Barra superior fija (`h-16`) en `#0B3D91` (o superficie blanca con marca `#0B3D91` consistente), enlaces dinámicos por rol (`usuario`: Mis tickets, Base de conocimiento; `tecnico`: Bandeja técnica, Base de conocimiento; `admin`: Dashboard, Tickets, Usuarios y Categorías, Base de conocimiento), indicador activo con acento `#F2A900`, avatar con iniciales, rol y botón **Cerrar sesión**; menú hamburguesa en `< md`.
   - Footer institucional: `Oficina de Tecnologías de la Información (OTI) – UNSCH`.
2. **`SlaBadge`:** Pill con punto indicador (`8px`) + etiqueta (`En tiempo`, `En riesgo`, `Vencido`) y tiempo restante opcional en cabecera de detalle.
3. **`StatusBadge` y `PriorityBadge`:** Etiquetas redondeadas semánticas en español.
4. **`TicketTable` / `TicketCardList`:** Tabla responsiva en escritorio (`md:` en adelante) y tarjetas apiladas en móvil (`< md`) mostrando código `TK-XXXX` en fuente monoespaciada.
5. **`PrioritySelector`:** Grupo de 4 tarjetas seleccionables en `Nuevo ticket` que muestran explícitamente el SLA de cada nivel (`4 h`, `8 h`, `24 h`, `72 h`).
6. **`KbSuggestionPanel`:** Panel lateral con borde acentuado en `#F2A900` que muestra hasta 3 artículos relacionados en vivo mientras el usuario redacta el ticket.
7. **`ConversationThread`:** Hilo de mensajes con pestañas/filtro (`Comentarios públicos` / `Notas internas (Solo OTI)`). Las notas internas se destacan con fondo `#FEF3C7`/40 y borde `#F59E0B`/40 más etiqueta `Solo OTI`.
8. **`TicketTimeline`:** Lista vertical con íconos y marcas de tiempo para los registros de `ticket_events`.
9. **`KpiCard`:** Tarjeta blanca compacta con título, valor numérico en `tabular-nums`, ícono y variación o estado contextual para el Dashboard OTI y la Bandeja Técnica.
