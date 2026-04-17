# Simulador de semaforos IA

Prototipo en HTML, CSS y JavaScript puro para ensayar una mini ciudad con autos, semaforos adaptativos y siniestros.

## Como abrirlo

Abrir `index.html` en un navegador moderno.

La simulacion arranca sin autos. Presionar `Iniciar` para que empiecen a generarse, o `Agregar autos` para crear una tanda inicial.

## Que simula

- Mapa esquematico basado en el croquis tipo Excalidraw.
- Cuadros verdes: entradas donde se generan autos.
- Cuadros rojos: salidas donde los autos desaparecen del mapa.
- Calles: Buenos Aires, Corrientes, Entre Rios, San Martin, Avenida Hipolito Yrigoyen y salida del subnivel.
- San Martin circula hacia la izquierda.
- Buenos Aires y Entre Rios circulan hacia abajo.
- Buenos Aires no tiene salida recta al cruzar la avenida: al llegar a Avenida Hipolito Yrigoyen solo puede doblar a izquierda o derecha.
- Corrientes circula hacia arriba.
- Avenida Hipolito Yrigoyen circula en ambos sentidos.
- La salida del subnivel entra desde abajo con una rampa curva y permite seguir por Corrientes o doblar a izquierda/derecha en la avenida.
- Autos con rutas aleatorias, distancia de seguridad y respeto por rojo.
- Carriles separados por maniobra para que los autos formen fila y no se atraviesen visualmente.
- Carriles de giro y carriles rectos en los cruces donde aplica.
- Semaforos por cruce con dos fases: horizontal y vertical.
- Cada semaforo mantiene verde por 15 segundos.
- Al terminar el verde, cuenta autos cercanos en cada calle.
- Si debe cambiar la prioridad, activa amarillo por 3 segundos y luego cambia a rojo/verde.
- Si la misma calle sigue con mayor demanda, renueva otros 15 segundos en verde.
- Si ocurre un siniestro, el semaforo anterior a esa calle queda en amarillo titilante para advertir sin bloquear totalmente el paso.
- Los siniestros pueden ser forzados o generarse por proximidad entre dos autos en un cruce.
- Los siniestros se limpian automaticamente despues de unos 10 segundos.
- Los cruces peatonales son solo esteticos.

## Controles

- `Pausar/Reanudar`: detiene o continua la simulacion.
- `Agregar autos`: aumenta temporalmente el flujo.
- `Provocar siniestro`: genera un incidente sobre un vehiculo activo.
- `Limpiar siniestros`: vuelve los semaforos a funcionamiento normal.
- `Autos por minuto`: regula el trafico.
- `Probabilidad de siniestro`: regula la aparicion automatica de incidentes.

Al hacer click cerca de un cruce, el panel muestra el estado de ese cruce.
