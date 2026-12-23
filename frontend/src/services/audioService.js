// Reproduce los MP3 generados en el servidor con un solo elemento de audio
// (más fiable en navegadores de Smart TV).
const TIEMPO_MAXIMO = 20000;

let reproductor = null;
let terminarActual = null;
let turno = 0;

function obtenerReproductor() {
  if (!reproductor) reproductor = new Audio();
  return reproductor;
}

/** Debe llamarse dentro de un clic para que el navegador permita el sonido. */
export function desbloquearAudio() {
  const audio = obtenerReproductor();
  audio.src = `${import.meta.env.BASE_URL}monitor-silence.mp3`;
  return Promise.resolve(audio.play());
}

function reproducir(url) {
  return new Promise((resolve, reject) => {
    const audio = obtenerReproductor();
    const terminar = (error) => {
      window.clearTimeout(limite);
      audio.onended = null;
      audio.onerror = null;
      terminarActual = null;
      if (error) reject(error);
      else resolve();
    };
    const limite = window.setTimeout(() => terminar(new Error("El audio no respondió.")), TIEMPO_MAXIMO);
    terminarActual = terminar;
    audio.onended = () => terminar();
    audio.onerror = () => terminar(new Error("No se pudo cargar el audio."));
    audio.src = url;
    const promesa = audio.play();
    if (promesa) promesa.catch(terminar);
  });
}

/** Precarga los archivos y los reproduce en orden. */
export async function reproducirSecuencia(urls) {
  const miTurno = ++turno;
  await Promise.all(
    urls.map((url) => fetch(url).then((r) => r.blob()).catch(() => null))
  );
  for (const url of urls) {
    if (miTurno !== turno) return;
    await reproducir(url);
  }
}

export function detenerAudio() {
  turno += 1;
  if (reproductor) reproductor.pause();
  if (terminarActual) terminarActual();
}
