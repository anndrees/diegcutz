# Roadmap

## Revisión final y publicación autorizada
- [x] Corregir reubicación de citas durante cierre y autores públicos de reseñas, sin abrir los perfiles privados; 26 pruebas pasan y ocultación comprobada en vista rápida con reseñas reales.
- [x] Solicitar publicación de la web con autorización de Andrés; despliegue programado para diegcutz.es.
- [x] Versión pública comprobada: diegcutz.es sirve la versión nueva (páginas y operaciones de la app responden).

## Rediseño del aviso de cierre temporal
- [x] Renovar aviso con composición editorial a pantalla completa, logo y acción para seguir viendo la web
- [x] Compartir superficie con reserva rechazada; portal, foco y bloqueo de scroll, sin tocar reglas del cierre
- [x] Verificar cobertura total, sin desbordamiento lateral, cierre y reapertura desde Reservar en 393×852, 320×640 y 1440×900; sin errores de navegador, sin activar cierre real

## Pantalla blanca por versión antigua
- [x] Sustituir el antiguo /sw.js por limpieza de sus cachés y retirar el guardado de la web
- [x] Mantener instalación y separar notificaciones del guardado de páginas; no modificar datos ni preferencias
- [x] Verificar copia antigua blanca y recuperación en navegador, carga/recarga real, manifest y worker de avisos; 12 pruebas pasan
- [x] Publicado; diegcutz.es sirve el /sw.js de limpieza. Actualización en teléfonos de clientes no observada directamente.
- [ ] Probar entrega de avisos con cuenta real tras reactivarlos; Supabase externo no facilita sesión de prueba

## Acceso admin con sesión habitual
- [x] Asignar rol admin a la cuenta existente @andres, conservando @diegcutz
- [x] Compartir la comprobación de sesión/rol entre el panel y todos los pies; no mostrar enlace sin permiso
- [x] Verificar exactamente dos cuentas admin en la base, 19 pruebas de reglas y pie sin sesión en móvil/escritorio sin errores
- [ ] Verificar entrada y cierre de sesión reales de @andres/@diegcutz: Supabase externo no permite obtener una sesión de prueba

## Mapa, footer e historias
- [x] Renovar el mapa conservando el anterior para poder volver; OpenStreetMap sin claves, marcador rojo y ubicación del enlace verificada
- [x] Ocultar el expediente con tres pulsaciones ininterrumpidas y sin persistencia; probado en escritorio/móvil y al recargar
- [x] Agrupar los dos juegos de PC en un desplegable del footer
- [x] Igualar la composición de historias entre editor y clientes; 360×640, escala uniforme y texto sin reflujo al mover
- [x] Verificar cambios (12 pruebas y navegador sin errores) y entregar 24 ideas de juegos de barbería; publicación real de historia no ejercitada, comparación visual con datos del editor sí

## TILT & FADE — DIEGCUTZ
- [x] Sustituir las tres fotos de portada y Estudio por las imágenes de Andrés; configuración compartida conservada
- [x] Crear pinball 2D exclusivo para PC con física Matter.js a 120Hz, mesa ilustrada, luces, sonido y 18 niveles en seis capítulos
- [x] Añadir cuatro dificultades, progreso local y panel de trucos 4444 sin récords asistidos
- [x] Verificar partida real con puntos, campaña de 18 niveles, trucos y bloqueo móvil; las tres fotos se ven en portada e historias; siete tests con 70 comprobaciones y build OK. Las 18 mesas se probaron automáticamente, no se completaron todas jugando manualmente

## PARADOX RUN — nuevo pulido e investigación de las tijeras de oro
- [x] Mejorar texturas, enlaces coplanares, animaciones, gravedad y sonidos; verificación exhaustiva de las seis carreras no certificada
- [x] Añadir coleccionables de barbería, carteles secretos, flecha 3D y meta diferenciada
- [x] Entregar 36 ideas: lista completa y después detalles
- [x] Concretar duración, pistas físicas y acceso; premios deliberadamente inactivos, pendientes de decisión de Andrés
- [x] Implementar siete expedientes, 28 deducciones, interrogatorios, cuaderno, tarjetas y sala 3D en borrador
- [x] Entregar guía privada de más de 13.000 palabras con soluciones reales y prompts españoles al final; no generar imágenes
- [x] Pasan 21 pruebas de juego/reglas y 3 comprobaciones de seguridad alojadas; sin acceso público a respuestas ni suplantación de identidad
- [ ] Verificar campaña autenticada completa, consumo de tarjetas y apertura final: bloqueado por Supabase externo sin sesión disponible
- [ ] Lanzamiento público: requiere imágenes definitivas, ensayo editorial, tarjetas y cuenta admin con rol verificado

## PARADOX RUN
- [x] Concretar cámara, gravedad, contenido inicial y creación futura de mapas con Andrés
- [x] Aprobar el plan de juego, dirección visual y alcance
- [x] Crear juego exclusivo para PC con parkour, cambios de gravedad y escenarios detallados
- [x] Añadir recorridos alternativos, secretos, contrarrelojes y rival fantasma
- [x] Preparar ampliación con mapas y skins
- [x] Verificar carrera real, ambas cámaras, giro de gravedad, guardado, editor y bloqueo móvil; travesía de once controles probada con física real
- [ ] Completar pulido visual y aprendizaje guiado; verificar las seis carreras completas desde la pantalla del juego
- [x] Entregar guía de la versión actual con controles, contenido, editor y límites verificados

## Retirada del juego y acceso oculto móvil
- [x] Retirar CUT / BEAT y sus accesos sin tocar Administración en escritorio
- [x] Acceso móvil año → DIEGCUTZ → Monóvar, cancelado por cualquier acción intermedia
- [x] Probar orden, interrupciones de 1px y entrada real al acceso admin
- [x] Proponer nuevos juegos impresionantes exclusivamente para PC: lista y después detalles

## CUT / BEAT
- [x] Añadir accesos a Administración y CUT / BEAT en los pies de portada
- [x] Crear juego de precisión completo con ritmo, cortes, puntuación y revancha
- [x] Verificar partida y accesos en móvil y escritorio

## Ajustes finales de reserva
- [x] Unificar encabezado y mantener círculos redondos en escritorio
- [x] Cerrar el resumen móvil al interactuar fuera y verificarlo
- [x] Proponer ideas sorprendentes nuevas: lista primero y detalles después

## Reserva editorial y experiencia móvil
- [x] Corregir transición al volver a pasos anteriores
- [x] Renovar Servicios, Confirmar, progreso y resumen
- [x] Tarjetas completas seleccionables y contacto WhatsApp para servicios no listados
- [x] Cupón en resumen lateral o Confirmar, sin duplicados y con transición fluida
- [x] Advertir que el pago se realiza en la barbería
- [x] Marco móvil sticky con resumen plegable y controles fijos sobre la navegación
- [x] Verificar selección, navegación, cupón único y resumen en móvil y escritorio (confirmación con sesión no verificable: Supabase externo sin acceso de prueba)

## Extensión de la estética aprobada a toda la web
- [x] Unificar el sistema visual con la portada aprobada
- [x] Renovar reservas, perfil, membresías, sorteos y fidelidad
- [x] Renovar acceso, recuperación, instalación y páginas legales
- [x] Renovar administración, ficha de cliente y todas sus pestañas
- [x] Renovar pantalla TV, bloqueo y estados de conexión
- [x] Unificar ventanas, formularios, chat, avisos y estados globales
- [x] Verificar todas las rutas y pantallas en ordenador y móvil

## Reconstrucción Liquid Chrome
- [x] Nueva portada con wordmark cromado 3D real y carrusel multimedia
- [x] Navegación, pie y sistema visual cliente completamente nuevos
- [x] Gestión de fotos y vídeos de portada desde administración
- [x] Reconstruir Booking, Auth, Perfil, Membresías, Sorteos, Fidelidad e Instalación
- [x] Reconstruir páginas legales, estados globales, diálogos, chat y notificaciones
- [x] Validar todas las rutas cliente en escritorio y móvil

- [x] Approve the architectural editorial direction: black and steel, Space Grotesk, asymmetric gallery
- [x] Rebuild every customer-facing page structurally, not as a theme swap
- [x] Replace customer-facing emojis and legacy neon effects with SVG symbols
- [x] Refresh the PWA icon and customer-facing metadata/assets
- [x] Restyle the admin experience without removing functionality
- [x] Add AI haircut and service recommendations through Lovable AI
- [x] Add quick repeat-booking from the customer's last service
- [x] Add Google Calendar, Apple Calendar, and ICS actions after booking
- [x] Add WhatsApp contact actions to bookings and client records
- [x] Validate core customer, booking, admin, PWA, and responsive flows
- [x] Center and simplify customer review notifications
- [x] Keep next-available and pending-rating notices independently centered
- [x] Center the reviews section heading
- [x] Rebuild the complete booking interaction with persistent summary sidebar and accessible mobile flow
- [x] Rebuild the chrome wordmark as separated inflated letters without drips
- [x] Add scroll-linked barber objects and richer section motion
- [x] Replace the fallback carousel set with urban editorial photography
- [x] Hide the PWA installation banner on desktop
- [x] Renew the complete admin shell and login in Liquid Chrome style
- [x] Validate the kinetic homepage and admin on desktop and mobile
- [x] Add a full-page 3D barber-tool choreography and multi-layer parallax
- [x] Enlarge the customer header and expose sign-out on desktop and mobile
- [x] Validate the expanded homepage motion across desktop and mobile


## Panel admin como app nativa (móvil)
- [x] Barra inferior tipo app (Stats, Reservas, Hoy central, Clientes, Más)
- [x] Hoja inferior "Más" con todas las secciones agrupadas
- [x] Pantalla "Hoy" con cifras del día y citas
- [x] Cabecera nativa por sección y transiciones entre pestañas
- [x] Escritorio sin cambios; verificado en 390px y 1280px

## Panel admin como app nativa (móvil)
- [x] Barra inferior tipo app (Stats, Reservas, Hoy central, Clientes, Más)
- [x] Hoja inferior "Más" con todas las secciones agrupadas
- [x] Pantalla "Hoy" con cifras del día y citas
- [x] Cabecera nativa por sección y transiciones entre pestañas
- [x] Escritorio sin cambios; verificado en 390px y 1280px

## Seguridad (aviso externo, nov 2026)
- [x] Funciones de contraseña, borrado, fusión, QR y avisos masivos solo para admin verificado (borrado: también el propio usuario)
- [x] Panel /admin con cuenta real + rol admin; eliminada la contraseña escrita en el código
- [ ] Asignar rol admin a la cuenta de Diego (espera: correo de Diego)
- [x] Reglas de acceso endurecidas: solo quedan lecturas públicas en datos de catálogo (servicios, horarios, planes, historias, ajustes), a propósito.
- [x] Envío de avisos limitado a la barbería, un admin o el propio cliente (comprobado desde fuera: 401 sin sesión); el correo de reserva exige sesión.

## Feedback de reserva confirmada
- [x] Animación a pantalla completa: tijeras que cortan, franja roja, check verde y «¡Todo listo.»
- [x] Salida animada: check y textos se elevan, la franja roja vuelve a cruzar y la pantalla se desvanece ampliándose
- [x] Verificado en navegador (393×852): fundido 1→0 en ~0,6 s, overlay desmontado y página de confirmación visible; 5 pruebas nuevas, 65 del proyecto pasan


## Actualización de la base de la web
- [x] Migrar navegación y documento a TanStack Start conservando pantallas, barreras de cuenta, diseño y móvil.
- [x] Trasladar 9 servicios internos; conservar avisos programados y envíos push en su ubicación actual.
- [x] Comprobar páginas y navegación en móvil/escritorio, permisos, compilación y pruebas existentes.
- [ ] Trasladar el asesor de estilo (permanece operativo en su ubicación anterior; requiere una siguiente petición).

## App móvil nativa (carpeta expo/)
- Los juegos no van en la app (decisión de Andrés); siguen solo en la web.
- [x] Crear la app con la identidad DIEGCUTZ (papel, tinta, rojo; Archivo, Instrument Serif, DM Sans), icono DC y pantalla de inicio.
- [x] Conexión con las cuentas de la web preparada (se activa al inicio del siguiente mensaje).
- [x] Inicio de sesión y registro con las mismas cuentas (usuario y contraseña; teléfono o correo).
- [x] Reserva dentro de la app: servicios, packs y extras, día y hora, cupón, playlist, confirmación y pantalla «Todo listo».
- [x] Próxima cita y cuenta (cierre de sesión y borrado) en la pestaña Perfil.
- [x] Rehacer la app como la versión móvil de la web: cabecera DIEGCUTZ, barra inferior de cinco secciones, inicio (historias, avisos, accesos, horario, reseñas), reserva en cuatro pasos, sorteos, club y acceso.
- [x] Mis citas (cancelar y reubicar con 48 h, valorar, repetir), fidelización con QR, perfil (nombre, usuario, contraseña, logros), chat y recordatorios de cita en el teléfono.
- [x] Corte gratis de fidelización, recuperar contraseña y cambio obligatorio de contraseña temporal.
- [x] Mapa del estudio, historias en vídeo, asesor de estilo con IA y comparador de planes.
- [x] Administración básica en la app: día y cifras, cancelar y reubicar citas, clientes y ficha, mensajes, escáner de QR y cierre temporal.
- [x] Para las tiendas: política de privacidad dentro de la app y en la web, denuncia y ocultación de reseñas, borrado de cuenta con su conversación, ficha de App Store y Google Play, icono adaptable de Android.
- [ ] Probar con una cuenta real: acceso, reserva, cancelación, chat y panel de administración (espera: el usuario; la sesión de prueba no está disponible con este Supabase y no se crean datos falsos en la base real).
- [ ] Probar en un iPhone y un Android: la cámara del escáner, los vídeos de las historias y los recordatorios solo existen en el teléfono (espera: instalación por el usuario).
- [x] Solicitar publicación de la web antes de subir la app a las tiendas, autorizado por Andrés; despliegue programado, finalización pendiente de comprobar.
- [x] Fotos dentro de las letras DIEGCUTZ del inicio (vista rápida comprobada; falta verlo en un teléfono real).
- [x] Buzón de avisos de la barbería en la app, con preferencias por tipo.
- [ ] Avisos que suenan con la app cerrada (espera: Andrés debe crear un proyecto de Firebase y conectarlo; además exige claves de Apple y de Google).
- [ ] Entrar con Google en la app: App Store exige ofrecer también «Entrar con Apple», que no se puede montar con este Supabase.
- [x] Resto de la administración en la app: servicios, packs y extras, horarios y días especiales, cupones, sorteos con ganador, planes y membresía por cliente, portada (retirar historias, cinta de frases), estadísticas y avisos a todos. Crear historias y editar ventajas de planes sigue en la web.
- [x] Foto de perfil, cambio de teléfono o correo (también corregido en la web: ahora cambia el acceso a la vez), encuesta y detalle de la membresía en el perfil de la app.

## Traspaso a Grade One 2.0
- [x] Aviso en cada visita, aviso permanente desde el 4 de enero y límite de reservas el 3 de enero.
- [ ] Poner el enlace de reservas de Grade One en el botón (espera a que Andrés lo pase).
- [ ] Publicar la web con el aviso (espera el visto bueno de Andrés tras verlo en la vista previa).
- La app del teléfono queda aparcada: no se sube a las tiendas.
