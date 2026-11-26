# Repone — candidato final exclusivamente web

## Alcance acordado

El portal Vue atiende al comerciante y al distribuidor. US01–US18 se conservan: US04 es venta online, US05 permite búsqueda por nombre, SKU y lector USB que envía Enter, y US10/US11 son alertas persistentes dentro de la web. Android, Flutter, SQLite, cámara móvil, notificaciones push y sincronización offline no forman parte de la entrega. El endpoint histórico de sincronización se mantiene por compatibilidad, sin uso en la web. Firebase y registro de dispositivos fueron retirados. No se cambian migraciones históricas; la antigua tabla devices queda sin uso.

## Inicio local (dos carpetas independientes, PowerShell)

En repone-web-services:

    Copy-Item .env.example .env
    # Personalizar credenciales y JWT_SECRET de al menos 32 caracteres.
    mvn clean package
    docker compose up -d --build
    docker compose ps

Requisitos: JDK 21 completo, Maven, Docker Desktop activo. No copie los .env, target ni .git del ZIP al repositorio. No elimine volúmenes de bases existentes para actualizar. Para pruebas aisladas puede usar un proyecto de Compose separado y puertos libres.

En repone-web-portal:

    npm ci
    npm run build
    npm run dev

Abra http://localhost:5173. El proxy de Vite dirige /api al gateway local 8080. Los usuarios demo figuran en los README originales. No use las credenciales demo en producción.

## Matriz de pruebas funcionales

| ID | Acción | Resultado esperado |
|---|---|---|
| US01 | Importar postman/catalogo-ejemplo.csv y otro archivo con una fila inválida | Productos válidos creados; error por fila |
| US02 | Crear producto nuevo y repetir SKU | Creación; conflicto al repetir |
| US03 | Abrir inventario con producto bajo mínimo | Stock correcto y distintivo |
| US04 | En Nueva venta agregar dos productos, confirmar, revisar inventario e inicio | SaleId confirmado; stock descuenta una vez; resumen actualizado |
| US04 | Repetir POST /sales con idéntico clientSaleId | Respuesta original; no hay segundo descuento |
| US04 | Simular stock insuficiente o caída de conexión | Error; no cobro falso. Ante respuesta incierta reintentar la misma solicitud |
| US05 | Buscar por nombre; introducir código de barras real y pulsar Enter; lector USB configurado como teclado | Coincidencia exacta añadida al carrito; cantidades incrementan sin superar stock |
| US06 | Consultar Inicio después de vender | Total, número de ventas y unidades del día |
| US07 | Comparar producto con cuatro semanas de ventas y otro nuevo | Rotación semanal y estado Aprendiendo |
| US08 | Abrir reposición de producto con historial | Cantidad calculada y explicación |
| US09 | Cambiar sugerencia y generar pedido | Se conserva ajuste y se usa cantidad aprobada |
| US10 | Llevar stock al umbral; revisar Inicio | Alerta persistente; no repetir dentro de un episodio |
| US11 | Registrar lote con vencimiento en menos de 30 días | Lote y alerta visibles |
| US12 | Registrar proveedor externo y vincular distribuidor | Disponible para asignar a productos |
| US13 | Aprobar productos de dos proveedores; uno sin proveedor | Un pedido por proveedor; se exige asignar faltante |
| US14 | Enviar a proveedor registrado y externo | Pedido en panel del distribuidor; enlace WhatsApp para externo |
| US15 | Abrir pedidos e historial | Fecha, proveedor, monto, estado |
| US16 | Recibir parcialmente; observar estado pendiente y luego actualizado; recibir saldo | ReceiptApplied confirma; inventario aumenta solo una vez por receiptId |
| US17 | Entrar como distribuidor y consultar rotación | Zonas, productos autorizados y locales priorizados |
| US18 | Aceptar pedido enviado; volver como comerciante | Estado ACCEPTED tras procesamiento del evento |

## Pruebas de arquitectura (antes del despliegue)

- QA01: 1000 reintentos y 100 pares de ventas concurrentes; cero stock negativo ni duplicados.
- QA02: eliminar escenario offline del informe, o sustituirlo por recuperación de solicitudes web con la aprobación del equipo/profesor. Los reintentos inciertos del portal no constituyen ventas offline.
- QA03: usar token válido de otro local, y de otro distribuidor, contra recursos ajenos; exigir denegación y ausencia de datos.
- QA04: medir latencia de búsqueda y ventas para 20 clientes, 1500 productos/local.
- QA05: interrumpir consumidor de RabbitMQ, publicar eventos y volver a iniciarlo; medir recuperación y ausencia de duplicados.
- QA06: detener Inventory después de emitir orden pero antes de confirmar recepción: el pedido no debe aparecer como recibido. Reiniciar: verificar ReceiptApplied y stock correcto, repetir mismo receiptId.
- QA07: verificar política Strategy con tests aislados.
- QA08: probar con cinco usuarios en navegador, sin ayuda, medir tiempo de venta y comprensión de estados.

Maven: mvn test ejecuta JUnit y Cucumber (Testcontainers requiere Docker). No des por aprobadas las pruebas que todavía no se hayan ejecutado. La colección Sprint 3 ahora verifica recepción pendiente; el detalle debe consultarse de nuevo tras el procesamiento del evento.

## Informe

Actualizar C03, US04/05/10/11/14, QA02/04/08, referencias a Android, diagramas C4 y ADD, anexos y evidencias de sprints 3/4. Mantener los cinco bounded contexts y el gateway. No declarar nube o calidad como aprobadas hasta obtener evidencia real.

## Validación realizada en esta revisión

- Portal: npm ci en entorno limpio, comprobación TypeScript y npm run build: correctos.
- Java 21: compilación de todas las fuentes principales de inventory-sales-service y replenishment-orders-service con las dependencias empaquetadas originalmente: correcta.
- JUnit ejecutado independientemente de Maven: 10 pruebas de StockTest/SaleFactoryTest y 21 de OrderTest/FourWeekAveragePolicyTest/RecommendationExplanationTest; 31 de 31 correctas.
- Maven completo: no ejecutado satisfactoriamente por fallo de conexión al resolver el POM padre. No hay Docker en el entorno. Las pruebas de integración, Cucumber con Testcontainers, ejecución de los contenedores y pruebas end-to-end quedan pendientes.
