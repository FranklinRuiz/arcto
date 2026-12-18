# Arcto — Architecture Diagrams

> Herramienta web open source para diseñar diagramas de arquitectura de software de forma visual e interactiva, incluidos diagramas con el modelo C4 e infografías.

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-latest-646cff?logo=vite&logoColor=white)](https://vitejs.dev)

**[🚀 Pruébalo en vivo →](https://franklinruiz.github.io/arcto/)**

![Diagrama de ejemplo hecho en Arcto](docs/diagram.png)

![Modo presentación animando el flujo de datos entre nodos](docs/arcto.gif)

---

## Índice

- [¿Qué es Arcto?](#qué-es-arcto)
- [Características](#características)
  - [Diagramas C4](#diagramas-c4)
  - [Infografías y temas](#infografías-y-temas)
- [Stack](#stack)
- [Desarrollo local](#desarrollo-local)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Contribuir](#contribuir)
- [Licencia](#licencia)
- [Autor](#autor)

---

## ¿Qué es Arcto?

Arcto es un editor de diagramas de arquitectura que corre completamente en el navegador — sin backend, sin cuenta, sin instalación. Diseña la arquitectura de tu sistema arrastrando componentes al lienzo, conectándolos y exportando el resultado como archivo `.arcto` o imagen para compartirlo con tu equipo.

También puedes dibujar los seis diagramas del [modelo C4](https://c4model.com/diagrams) (System Context, Container, Component, System Landscape, Dynamic y Deployment) con la misma notación que usa su documentación.

Y si el diagrama es para explicar o presentar, cámbialo al estilo **Infografía** y elige uno de sus cuatro temas: Cómic, Vivo, Corporativo u Oscuro.

---

## Características

### Paleta de elementos
95 componentes organizados en 13 grupos que cubren los bloques de una arquitectura moderna, de punta a punta:

| Grupo | Elementos |
|---|---|
| Actores | Usuario, Sistema Externo, Administrador |
| Presentación | Frontend Web, App Móvil, Web App, CLI, ATM, POS |
| Servicios | API Gateway, Microservicio, Worker / Job, GraphQL API, Serverless, Scheduler, Batch |
| Datos | Base de Datos, Caché, Message Queue, Vector Store, Time Series DB, Data Warehouse, Data Lake, Search Engine, BI / Reporting |
| Infraestructura | Servicio Cloud, On-Premise, Mainframe / Host, Kubernetes, Contenedor, Load Balancer, CDN, Object Storage, File Storage, Internet, DNS, Reverse Proxy, Router, Switch, VPN, Virtual Machine, Auto Scaling |
| Integración | Event Bus, Pub/Sub, Webhook, ETL / Pipeline, Service Mesh, Streaming, ESB, iPaaS, Email / SMTP, Red de pagos |
| Observabilidad | Logging, Métricas, Monitoring, Tracing, Alerting, APM, Dashboard |
| Seguridad | Seguridad / WAF, IAM, OAuth2 / OIDC, Key Vault, Secrets Manager, API Security, HSM |
| Inteligencia Artificial | Modelo IA / LLM, Agente IA, MCP Server, Tool / Función, Prompt Template, Knowledge Base, RAG Pipeline, Guardrails, AI Workflow, Embeddings |
| Arquitectura | Capa Arquitectónica, Banco / Entidad Financiera |
| DevOps | CI/CD Pipeline, Artifact Registry, IaC |
| Kubernetes | API / Servidor API, etcd, Docker, Nodo / Servidor, Registro de imágenes, Red, Dirección IP, Detener, Limpieza, Eliminar contenedor, Liberar volumen, Limpiar red |
| Riesgo y Cumplimiento | Tokenización, Motor de Riesgo |

Además: **contenedores de dominio** (para agrupar y delimitar zonas/capas del diagrama) y **anotaciones** (texto libre, etiquetas).

![Panel de elementos con búsqueda y filtros por categoría](docs/element.png)

### Diagramas C4
El filtro **C4** del panel de elementos reúne las piezas para dibujar los seis diagramas del [modelo C4](https://c4model.com/diagrams) con la notación de c4model.com: fondo blanco, contorno y texto del color del elemento, y relaciones grises discontinuas.

![Container diagram C4 hecho en Arcto, con el filtro C4 del panel de elementos abierto](docs/c4.png)

| Grupo | Elementos |
|---|---|
| C4 · Elementos | Persona, Sistema de software, Contenedor, Navegador, Terminal, Carpeta, Base de datos, Bucket, Componente, Nodo de infraestructura |
| C4 · Límites | Límite de sistema, Límite de contenedor, Nodo de despliegue, Grupo |

- Cada elemento muestra **nombre**, **`[Tipo: tecnología]`** y **descripción**, editables desde el panel de propiedades junto con el color.
- Los elementos tienen tamaño fijo; los límites, nodos de despliegue y grupos se redimensionan para envolver a otros elementos.
- El nodo de despliegue acepta **instancias** (p. ej. `x1..10`) y dibuja el contorno apilado.
- Cualquier conexión que toque un elemento C4 se crea como **relación C4**: recta, gris y discontinua, con descripción y `[tecnología]` sobre la línea. En los diagramas dinámicos, numera los pasos en la descripción (`1: Submits credentials to`).

Diagramas de ejemplo listos para **Importar**:

- [`docs/examples/c4-container-diagram.json`](docs/examples/c4-container-diagram.json): Container View del Internet Banking System
- [`docs/examples/c4-component-diagram.json`](docs/examples/c4-component-diagram.json): Component View del Backend

### Infografías y temas
Todo diagrama puede verse en dos estilos, que se cambian desde la barra superior: **Clásico** (tarjetas técnicas) e **Infografía** (tarjetas con icono de color, grupos con fondo y conectores con etiqueta). Dentro de Infografía hay cuatro temas:

| Tema | Aspecto | Ideal para |
|---|---|---|
| **Cómic** | Letra tipo cómic, colores pastel, cuadrícula y conectores punteados | Redes y material didáctico |
| **Vivo** | Letra limpia, fondo blanco, colores intensos y bordes de color | Infografías y comparativas |
| **Corporativo** | Letra limpia, fondo blanco, colores sobrios y conectores sólidos | Comités y documentos |
| **Oscuro** | Letra limpia, fondo azul noche y colores vivos | Presentaciones en pantalla |

![Infografía de un pago con billetera móvil en el tema Cómic](docs/infografia-comic.png)

<details>
<summary>El mismo diagrama en los temas Corporativo y Oscuro</summary>

![La misma infografía en el tema Corporativo](docs/infografia-corporativo.png)

![La misma infografía en el tema Oscuro](docs/infografia-oscuro.png)

</details>

El tema **Vivo**, en una comparativa ([`monolith-microservices-serverless-vivo.arcto`](docs/examples/monolith-microservices-serverless-vivo.arcto)):

![Comparativa de arquitecturas en el tema Vivo](docs/infografia-vivo.png)

- **Tarjetas:** color del círculo, disposición (horizontal, vertical o solo icono), tres tamaños de texto, subtítulo opcional y redimensión libre.
- **Grupos y etiquetas:** ocho colores de fondo que cada tema adapta a su paleta. En **Vivo** se elige además el tono: suave, medio o fuerte.
- **Conectores:** en ángulo, rectos o curvos. La etiqueta se arrastra para moverla y se edita con doble clic.
- El estilo y el tema **se guardan con el diagrama**, se pueden deshacer y se respetan al exportar el PNG. Los colores personalizados no cambian con el tema.

**Plantilla incluida:** menú **⋯ → Plantilla: Pago entre billeteras**, una infografía editable de cómo llega un pago de un banco a otro en Perú. Usa billeteras y bancos genéricos, y sigue los pasos de la Circular 0017-2026-BCRP.

Infografías de ejemplo listas para **Importar**:

- [`docs/examples/como-funciona-mcp.arcto`](docs/examples/como-funciona-mcp.arcto): cómo funciona un servidor MCP y cómo crear el tuyo
- [`docs/examples/ciclo-de-vida-pod.arcto`](docs/examples/ciclo-de-vida-pod.arcto): ciclo de vida de un Pod de Kubernetes
- [`docs/examples/pago-billetera-movil.arcto`](docs/examples/pago-billetera-movil.arcto): pago con billetera móvil, del QR al comprobante

### Lienzo interactivo
- Arrastrar y soltar elementos desde la paleta
- **16 puntos de conexión** por nodo, visibles al pasar el cursor con animación
- Conexiones en ángulo, rectas o curvas, con etiqueta editable — el protocolo se **sugiere automáticamente** según el tipo de nodo origen/destino (p. ej. Backend → Base de Datos sugiere `JDBC`) y siempre es editable con doble clic
- **Cambiar el tipo** de un elemento desde el panel de propiedades, con una lista por grupos, iconos y buscador
- Selección con un clic: abre el panel de propiedades del nodo o conexión en el sidebar
- **Contenedores redimensionables desde cualquier borde** (no solo las esquinas), con alineación de título configurable (izquierda / centro / derecha)
- **Modo presentación**: bloquea la edición del lienzo (arrastrar, redimensionar, conectar, borrar) y, al hacer clic en un nodo, anima el flujo de datos **hacia adelante** por sus conexiones salientes — el nodo origen brilla de forma continua y cada nodo destino destella justo al recibir la señal, simulando una petición viajando de un componente a otro. Ideal para demos.
- **Selección múltiple por lazo** (arrastrar sobre el canvas)
- **Paneo** con clic derecho + arrastrar
- Controles de zoom y fondo de cuadrícula

### Texto libre
- Doble clic en una zona vacía del lienzo para escribir directamente
- Barra de formato flotante sobre el texto: estilos rápidos (Título, Subtítulo, Nota, Código), tamaño (10–48 px), negrita, cursiva, subrayado, alineación y 9 colores
- **Resaltado** de color e **icono** junto al texto, útiles para títulos de infografías

### Edición
- Panel de propiedades en el sidebar: nombre, subtítulo, tipo de componente con icono en tiempo real
- Edición inline del texto de las conexiones con doble clic
- `Enter` para guardar · `Escape` para cancelar

### Persistencia y historial
- **Guardado automático** en `localStorage` — el diagrama sobrevive a recargas
- **Deshacer** con `Ctrl+Z` / `Cmd+Z` y **rehacer** con `Ctrl+Y` / `Ctrl+Shift+Z` — hasta 60 pasos
- **Exportar** como archivo `.arcto` (para compartir o hacer backup) o como imagen PNG
- **Copiar imagen** (menú Exportar): deja el diagrama en el portapapeles para pegarlo con `Ctrl+V` en PowerPoint, Word, Teams o un correo
- **Importar** archivos `.arcto` o `.json`

### Barra de herramientas
- Deshacer (`Ctrl+Z`), rehacer (`Ctrl+Y`) y eliminar selección (`Supr`)
- Alinear nodos seleccionados horizontal o verticalmente (2+ nodos)
- Alternar el panel de elementos
- Importar / exportar el diagrama (`.arcto` o PNG) y copiarlo como imagen
- Cambiar entre los estilos **Clásico** e **Infografía**, y el tema de esta última
- Cargar la plantilla de infografía (con confirmación)
- Limpiar el lienzo (con confirmación)
- Cambiar el tamaño de vista de los nodos (S / M / L)
- Alternar el **modo presentación**
- Renombrar el diagrama con un clic en el título

---

## Stack

| | |
|---|---|
| UI | React 19 + TypeScript |
| Build | Vite |
| Diagramas | @xyflow/react v12 |
| Tests | Vitest |
| Estilos | CSS puro (sin Tailwind) |
| Iconos | SVG propios para los elementos; lucide-react para la interfaz |

---

## Desarrollo local

```bash
# 1. Clona el repositorio
git clone https://github.com/franklinruiz/arcto.git
cd arcto

# 2. Instala dependencias
npm install

# 3. Inicia el servidor de desarrollo
npm run dev
```

Otros comandos:

```bash
npm run build     # build de producción
npm run preview   # previsualiza el build localmente
npm test          # ejecuta la suite de pruebas
npm run test:watch  # modo watch
```

---

## Estructura del proyecto

```
src/
├── app/
│   └── App.tsx
├── features/
│   └── diagram-builder/
│       ├── components/
│       │   ├── c4/C4ShapeSvg.tsx        # formas C4 (persona, cilindro, navegador…)
│       │   ├── icons/
│       │   │   ├── DiagramIcons.tsx     # mapa de iconos por tipo de elemento
│       │   │   ├── InfographicIcons.tsx # iconos propios del estilo Infografía
│       │   │   └── SystemDesignIcons.tsx
│       │   ├── AnnotationNode.tsx
│       │   ├── AppToolbar.tsx
│       │   ├── C4BoundaryNode.tsx       # límites, nodos de despliegue y grupos C4
│       │   ├── C4Node.tsx               # elementos C4
│       │   ├── C4TitleNode.tsx
│       │   ├── DiagramCanvas.tsx
│       │   ├── EdgeEditContext.ts
│       │   ├── GroupNode.tsx            # contenedores de dominio
│       │   ├── IconNode.tsx
│       │   ├── InfographicThemeContext.ts
│       │   ├── InlineEditableEdge.tsx   # conexiones + edición inline
│       │   ├── KindPicker.tsx           # lista de tipos con buscador
│       │   ├── LabelNode.tsx
│       │   ├── LibraryPanel.tsx         # paleta de elementos
│       │   ├── PalettePanel.tsx         # panel de propiedades (sidebar)
│       │   ├── ScenePanel.tsx
│       │   ├── Sidebar.tsx
│       │   ├── SoftwareNode.tsx
│       │   ├── TextNode.tsx
│       │   └── ThemePicker.tsx          # selector de tema de Infografía
│       ├── constants/
│       │   ├── c4.constants.ts          # paleta y colores C4
│       │   ├── diagram.constants.ts
│       │   ├── infographic.constants.ts # temas: colores, letra y conectores
│       │   └── walletPayment.template.ts # plantilla del pago entre billeteras
│       ├── hooks/
│       │   ├── useDiagramBuilder.ts     # lógica central del editor
│       │   └── useOutsidePress.ts       # cerrar menús al hacer clic fuera
│       ├── pages/DiagramBuilderPage.tsx
│       ├── types/diagram.types.ts
│       ├── utils/
│       │   ├── diagramFactory.ts        # creación de nodos/edges + inferencia de protocolo
│       │   ├── diagramValidation.ts
│       │   ├── kindSearch.ts            # búsqueda de tipos
│       │   └── pngBackground.ts         # fondo del PNG en Infografía
│       └── __tests__/
│           ├── c4.test.ts
│           ├── diagramFactory.test.ts
│           ├── diagramValidation.test.ts
│           ├── icons.test.ts
│           ├── infographicThemes.test.ts
│           ├── kindSearch.test.ts
│           └── walletPaymentTemplate.test.ts
└── styles/index.css
```

---

## Contribuir

¡Las contribuciones son bienvenidas! Si quieres mejorar Arcto, aquí tienes cómo hacerlo:

### Reportar un bug o sugerir una mejora

1. Revisa los [issues existentes](https://github.com/franklinruiz/arcto/issues) para evitar duplicados.
2. Abre un nuevo issue describiendo:
   - **Bug:** qué ocurrió, qué esperabas que ocurriera y pasos para reproducirlo.
   - **Mejora:** qué problema resuelve y cómo lo imaginas.

### Enviar un Pull Request

1. Haz un fork del repositorio y crea tu rama desde `main`:
   ```bash
   git checkout -b feat/nombre-de-tu-feature
   ```
2. Realiza tus cambios siguiendo las convenciones del proyecto (TypeScript estricto, CSS puro, sin dependencias innecesarias).
3. Asegúrate de que los tests pasen:
   ```bash
   npm test
   ```
4. Abre un Pull Request hacia `main` con una descripción clara de los cambios y el problema que resuelven.

### Guías de estilo

- **TypeScript:** tipos explícitos, sin `any`.
- **Componentes:** funcionales con hooks; lógica de estado en `useDiagramBuilder`.
- **CSS:** clases BEM-like (`.bloque__elemento--modificador`); sin frameworks de utilidades.
- **Commits:** mensajes en imperativo, en inglés o español, ej. `feat: add export to PNG`.

---

## Licencia

Distribuido bajo la licencia **MIT**. Consulta el archivo [LICENSE](LICENSE) para más detalles.

---

## Autor

Hecho con ❤️ por [Franklin Ruiz](https://github.com/franklinruiz).
¿Tienes alguna pregunta? Abre un [issue](https://github.com/franklinruiz/arcto/issues) o escríbeme directamente.
