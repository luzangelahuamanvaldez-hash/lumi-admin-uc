# Pruebas y límites de verificación

## Funciones verificadas en navegador mediante carga directa de HTML/JS

- La pantalla Resumen renderiza 4 métricas desde datos ficticios.
- La lista presenta 24 participantes de ejemplo.
- Buscar por apodo filtra resultados.
- Se abre la ficha individual y se cierra.
- La vista de sesiones contiene seis islas.
- La app muestra instrucciones de instalación.
- Se confirma la sintaxis JS con `node --check`.

## Pendiente de probar después de publicar

- Instalación real desde Chrome Android y Safari iOS (necesita HTTPS).
- Inicio de sesión real por correo y contraseña de Supabase.
- Permisos RLS con dos usuarios distintos y con retiro de consentimiento.
- Lectura en vivo de registros desde la web estudiantil después de integrar el puente.
- Despliegue Netlify y precarga offline del service worker.

Los datos ficticios son solo para demostrar la interfaz; NO se deben presentar como personas registradas realmente.
