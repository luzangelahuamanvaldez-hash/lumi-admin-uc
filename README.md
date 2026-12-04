# Lumi Admin · CuerpoConsciente UC

**Versión 1.0 – App instalable (PWA) para administradoras**

Esta es la **aplicación ADMINISTRATIVA**, separada de la web de estudiantes. Conserva el universo visual de Lumi, pero está diseñada para el seguimiento del programa de seis sesiones.

## ¿Qué incluye?

- App web instalable en Android/iPhone/escritorio compatible (PWA), con icono y manifiesto.
- Pantalla de resumen, total de participantes, participación de los últimos 7 días, sesiones completadas y porcentaje general.
- Vista de las seis islas de la intervención, con recuentos de avances.
- Búsqueda por apodo, filtros, fichas individuales, historial de actividades y exportación CSV.
- Modo **DEMOSTRACIÓN** con 24 perfiles **ficticios**, explícitamente identificados, sin cuentas ni servidores.
- Modo **CONECTADO** para consultar registros reales de Supabase solo con una cuenta administradora autorizada.
- RLS en PostgreSQL, políticas de acceso y una tabla opcional de respuestas **compartidas expresamente**.
- Responsive para celulares; navegación inferior móvil. No se integra con IA ni tiene costo de API.

## Lo que aún NO hace

**No recibe registros reales de la web actual por sí sola.** La web de estudiantes sigue con almacenamiento local. Para que lleguen avances reales, se requiere conectar esa web a la MISMA base de datos y agregarle el consentimiento informado. Por eso se entrega un **puente opcional** en `docs/STUDENT_BRIDGE.js`, que no altera la web de estudiantes hasta aprobar la integración.

Lumi Admin no es una herramienta de atención de emergencia, ni debe mostrar pensamientos privados, cartas o historiales completos del chatbot sin consentimiento y una base legal apropiada.

## A. Probar la app gratuitamente

1. Descomprime el ZIP.
2. En Netlify crea **un segundo proyecto independiente**: el actual de estudiantes no se toca.
3. Sube el **contenido** de esta carpeta; `index.html` debe quedar en la raíz.
4. No hay build command. `Publish directory = .`.
5. En la nueva URL, verás **DATOS DE EJEMPLO**. Puedes explorar sin iniciar sesión.
6. Android Chrome: menú > Instalar aplicación. iPhone Safari: Compartir > Añadir a pantalla de inicio. El comportamiento exacto cambia según navegador y dispositivo.

**HTTPS es necesario para instalarla desde un dominio publicado.** Desde archivos `file://` no funcionará la instalación.

## B. Conectar un repositorio GitHub

Crea un **repositorio nuevo** llamado `lumi-admin-uc` (no reemplaces `cuerpoconsciente-uc`) y sube este contenido. En Netlify > Add new project > Import an existing project > GitHub > selecciona `lumi-admin-uc` > rama `main` > Publish directory `.`. Cada commit permitirá actualizar Lumi Admin sin tocar la web estudiantil.

## C. Activar datos reales con Supabase (segunda etapa)

**1. Crear la base de datos**

- En Supabase, crea un proyecto separado para CuerpoConsciente UC.
- En `SQL Editor`, ejecuta `sql/01_lumi_admin_schema.sql` en un proyecto NUEVO (no una base de datos existente sin revisar).
- En Authentication > Users, crea una cuenta administrativa con correo y contraseña para cada persona del equipo que deba entrar.
- En SQL Editor asigna el rol admin a los correos **reales** siguiendo las instrucciones al final del archivo SQL. El rol NUNCA se concede desde el navegador.

**2. Configurar Lumi Admin**

- Abre Lumi Admin > Configuración.
- Escribe la URL HTTPS del proyecto Supabase.
- Copia la **clave publicable** `sb_publishable_...` (o `anon` según tu consola). Es una clave diseñada para poder aparecer en el navegador. **NO** uses ninguna clave `service_role` / `sb_secret_...`.
- Pulsa «Guardar conexión» y luego «Conectar datos reales».
- Inicia sesión con el correo y contraseña de administradora. Si el usuario no figura en `admin_members`, el acceso será rechazado.

**3. Actualizar la web del estudiante (pendiente)**

- Activar `Anonymous Sign-ins` en Supabase Auth, tras revisar la protección antibots y la recuperación de cuentas.
- Agregar consentimiento informado explícito antes de enviar apodo y progreso a la nube.
- Importar el puente `docs/STUDENT_BRIDGE.js` y llamar a sus métodos al registrarse y completar actividades.
- NO enviar los textos de cartas, esferas, ni las conversaciones automáticamente.
- Revisar que las políticas RLS funcionen con una cuenta de estudiante anónima y una administradora separada.

Las cuentas anónimas no garantizan recuperación si el estudiante cambia de teléfono o borra los datos del navegador. En el proyecto se debe explicar este límite.

## D. Seguridad y privacidad

- **Las cifras del modo demo son ficticias** y no revelan información real.
- La web de administradoras puede abrirse desde cualquier enlace publicado, pero el modo real **no entrega datos** sin autenticación y rol administrativo verificado por la base de datos.
- Las políticas RLS son obligatorias, no opcionales.
- El consentimiento debe describir qué datos se guardan, quién accede, para qué, por cuánto tiempo, derecho a revocación y cómo contactar al responsable.
- No usar este prototipo con participantes reales antes de validar la gestión de datos con el equipo docente/responsables.
- Nunca usar `service_role` o contraseña de Supabase en un repositorio público o variable de código del cliente.
- La app no realiza diagnósticos ni supervisa crisis de salud mental en tiempo real.

## E. Archivos

```
index.html                    Entrada PWA
styles.css                    Diseño adaptable
app.js                        Vistas, filtros y navegación
supabase-client.js            Lectura autenticada de datos reales
manifest.webmanifest          Instalación como app
service-worker.js             Caché solo de archivos públicos
icons/                        Iconos instalables
assets/                       Lumi
sql/01_lumi_admin_schema.sql  Tablas, roles y políticas RLS
docs/STUDENT_BRIDGE.js        Futuro enlace con web de estudiantes
docs/CONSENTIMIENTO_MODELO.md Consentimiento de ejemplo para adaptar
netlify.toml                  Publicación y encabezados de seguridad
_redirects                   Rutas PWA
```

**Proyecto académico: CuerpoConsciente UC – Psicología clínica / Ciberpsicología y Telepsicología.**
