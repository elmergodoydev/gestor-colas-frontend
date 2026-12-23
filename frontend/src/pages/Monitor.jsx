import { useCallback, useEffect, useRef, useState } from "react";
import api from "../services/api";
<<<<<<< Updated upstream
=======
import {
  desbloquearAudio,
  reproducirSecuencia,
  detenerAudio as detenerReproduccion,
} from "../services/audioService";
>>>>>>> Stashed changes
import "./Monitor.css";

const RETRASO_RECONEXION_INICIAL = 2000;
const RETRASO_RECONEXION_MAXIMO = 15000;

function obtenerNombrePaciente(
  nombreCompleto = "",
  nombresSeparados = "",
  apellidoPaternoSeparado = ""
) {
  const nombres = (nombresSeparados || nombreCompleto)
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!nombres.length) return { visible: "Paciente", voz: "Paciente" };

  const primerNombre = nombres[0];
  let apellidoPaterno = (apellidoPaternoSeparado || "").trim();

  if (!apellidoPaterno) {
    const partes = nombreCompleto.trim().split(/\s+/).filter(Boolean);
    apellidoPaterno = partes.length >= 3 ? partes[partes.length - 2] : partes[1] || "";
  }

  return {
    visible: `${primerNombre.charAt(0).toUpperCase()}. ${apellidoPaterno.toUpperCase()}`.trim(),
    voz: `${primerNombre} ${apellidoPaterno}`.trim(),
  };
}

function horaActual() {
  return new Intl.DateTimeFormat("es-PE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
}

function fechaActual() {
  return new Intl.DateTimeFormat("es-PE", {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date());
}

function obtenerMensajeError(error, predeterminado) {
  const datos = error?.response?.data;
  if (typeof datos?.detail === "string") return datos.detail;
  if (typeof datos?.mensaje === "string") return datos.mensaje;
  if (datos && typeof datos === "object") {
    return Object.entries(datos)
      .map(([campo, valor]) => `${campo}: ${Array.isArray(valor) ? valor.join(", ") : String(valor)}`)
      .join(" · ");
  }
  return predeterminado;
}

function IconoAltavoz({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="32"
      height="32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 10v4h4l5 4V6l-5 4H4Z" />
      <path d="M16 9a5 5 0 0 1 0 6" />
      <path d="M18.5 6.5a9 9 0 0 1 0 11" />
    </svg>
  );
}

function IconoOjo({ controlesVisibles }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="27"
      height="27"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.2 12s3.5-7 9.8-7 9.8 7 9.8 7-3.5 7-9.8 7-9.8-7-9.8-7Z" />
      <circle cx="12" cy="12" r="3.2" />
      {controlesVisibles && <path d="m4 4 16 16" />}
    </svg>
  );
}

function IconoPantallaCompleta({ activo = false }) {
  return activo ? (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 3v5H3M16 3v5h5M8 21v-5H3M16 21v-5h5" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" />
    </svg>
  );
}

function credenciales(token) {
  return { headers: { Authorization: `Bearer ${token}` } };
}

function resolverUrlVideo(url) {
  if (!url) return "";

  try {
    const baseFrontend = new URL(
      import.meta.env.BASE_URL,
      window.location.origin
    );
    const urlResuelta = new URL(url, baseFrontend);

    // Admite respuestas antiguas que devuelvan /media/ sin el subdirectorio.
    // No duplica el prefijo cuando Django ya devuelve /gestor-colas/media/.
    const esRecursoLocal =
      urlResuelta.origin === window.location.origin &&
      (urlResuelta.pathname.startsWith("/media/") ||
        urlResuelta.pathname.startsWith("/static/"));

    if (esRecursoLocal && baseFrontend.pathname !== "/") {
      const prefijo = baseFrontend.pathname.replace(/\/$/, "");
      urlResuelta.pathname = `${prefijo}${urlResuelta.pathname}`;
    }

    return urlResuelta.href;
  } catch {
    return url;
  }
}


export default function Monitor() {
  const [monitorToken, setMonitorToken] = useState(() => localStorage.getItem("monitor_token") || "");
  const [codigo, setCodigo] = useState("");
  const [activando, setActivando] = useState(false);
  const [cargandoSesion, setCargandoSesion] = useState(Boolean(localStorage.getItem("monitor_token")));
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
<<<<<<< Updated upstream
  const [sonidoActivo, setSonidoActivo] = useState(false);
=======
  const [sonidoBloqueado, setSonidoBloqueado] = useState(false);
>>>>>>> Stashed changes
  const [pantallaCompleta, setPantallaCompleta] = useState(Boolean(document.fullscreenElement));
  const [controlesVisibles, setControlesVisibles] = useState(false);
  const [indiceVideo, setIndiceVideo] = useState(0);
  const [horaReloj, setHoraReloj] = useState(horaActual);
  const clavePlaylist = (datos?.videos_reproduccion || []).map((video) => video.id).join("|");

  const cursorRef = useRef(null);
  const colaVozRef = useRef([]);
  const reproduciendoRef = useRef(false);
  const sonidoActivoRef = useRef(true);
  const audioHabilitadoRef = useRef(false);
<<<<<<< Updated upstream
  const vozNativaRef = useRef(null);
  const vozSeleccionadaRef = useRef(null);
=======
  const primerGestoRef = useRef(false);
  const menuRef = useRef(null);
>>>>>>> Stashed changes
  const procesandoEventosRef = useRef(false);
  const montadoRef = useRef(false);
  const anunciadosRef = useRef(new Set());
  const temporizadorVozRef = useRef(null);
  const reproductorVideoRef = useRef(null);

  const detenerAudio = useCallback(() => {
    if (temporizadorVozRef.current) {
      window.clearTimeout(temporizadorVozRef.current);
      temporizadorVozRef.current = null;
    }
<<<<<<< Updated upstream
    if (vozNativaRef.current) vozNativaRef.current.cancel();
=======
    detenerReproduccion();
>>>>>>> Stashed changes
    reproduciendoRef.current = false;
  }, []);

  useEffect(() => {
    setIndiceVideo(0);
  }, [clavePlaylist]);

  useEffect(() => {
    const temporizador = window.setInterval(() => setHoraReloj(horaActual()), 1000);
    return () => window.clearInterval(temporizador);
  }, []);

  useEffect(() => {
    document.documentElement.classList.add("monitor-active");
    document.body.classList.add("monitor-active");
    return () => {
      document.documentElement.classList.remove("monitor-active");
      document.body.classList.remove("monitor-active");
    };
  }, []);

  useEffect(() => {
    const actualizarPantallaCompleta = () => setPantallaCompleta(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", actualizarPantallaCompleta);
    actualizarPantallaCompleta();
    return () => document.removeEventListener("fullscreenchange", actualizarPantallaCompleta);
  }, []);

  async function alternarPantallaCompleta() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else {
        setError("Este navegador no permite activar la pantalla completa desde la página. Usa F11.");
      }
    } catch {
      setError("No se pudo activar la pantalla completa. Prueba con F11 en el teclado.");
    }
  }

  const limpiarSesionLocal = useCallback((mensajeUsuario = "") => {
    detenerAudio();
    localStorage.removeItem("monitor_token");
    localStorage.removeItem("monitor_nombre_equipo");
    setMonitorToken("");
    setDatos(null);
    setError(mensajeUsuario);
    setCargandoSesion(false);
    cursorRef.current = null;
    colaVozRef.current = [];
    anunciadosRef.current = new Set();
  }, [detenerAudio]);

  async function activarMonitor(event) {
    event.preventDefault();
    const codigoLimpio = codigo.trim().toUpperCase();
    if (!codigoLimpio) {
      setError("Ingresa el código de activación generado para este monitor.");
      return;
    }

    // Antes de esperar al servidor: el envío del código cuenta como pulsación.
    prepararPantalla();
    setActivando(true);
    setError("");
    setMensaje("");
    try {
      const respuesta = await api.post("monitor/activar/", { codigo: codigoLimpio });
      const token = respuesta.data?.token;
      if (!token) throw new Error("El servidor no devolvió el token de activación.");

      localStorage.setItem("monitor_token", token);
      localStorage.removeItem("monitor_nombre_equipo");
      cursorRef.current = null;
      anunciadosRef.current = new Set();
      setCodigo("");
      setDatos(null);
      setMonitorToken(token);
      setControlesVisibles(false);
      setMensaje("Monitor activado correctamente.");
    } catch (err) {
      setError(err.message && !err.response ? err.message : obtenerMensajeError(err, "No se pudo activar el monitor. Verifica el código e inténtalo nuevamente."));
    } finally {
      setActivando(false);
    }
  }

  const obtenerDatos = useCallback(async (token) => {
    try {
      const respuesta = await api.get("monitor/", credenciales(token));
      if (!montadoRef.current) return;
      setDatos(respuesta.data);
      setError("");
      setCargandoSesion(false);
    } catch (err) {
      if (!montadoRef.current) return;
      if (err.response?.status === 401 || err.response?.status === 403) {
        limpiarSesionLocal("La activación ya no es válida. Ingresa un nuevo código para volver a activar este monitor.");
      } else {
        setError("No se pudo actualizar la información. Verifica la conexión con el servidor.");
        setCargandoSesion(false);
      }
    }
  }, [limpiarSesionLocal]);

<<<<<<< Updated upstream
  // Detecta voces locales. Chrome/Windows puede tardar varios segundos en
  // poblar getVoices(); se consulta hasta que estén disponibles, sin llamadas al servidor.
  useEffect(() => {
    const sintesis = window.speechSynthesis;
    const tieneSoporte =
      typeof window.SpeechSynthesisUtterance !== "undefined" &&
      sintesis &&
      typeof sintesis.speak === "function" &&
      typeof sintesis.getVoices === "function";

    vozNativaRef.current = tieneSoporte ? sintesis : null;
    if (!tieneSoporte) return undefined;

    let finalizado = false;
    let intervalo = null;
    let limite = null;

    const detectarVoz = () => {
      if (finalizado) return;
      let voces = [];
      try {
        voces = sintesis.getVoices() || [];
      } catch (error) {
        console.warn("No se pudieron consultar las voces del navegador:", error);
      }
      if (!voces.length) return;

      vozSeleccionadaRef.current =
        voces.find((voz) => /^es[-_]PE$/i.test(voz.lang || "")) ||
        voces.find((voz) => /^es[-_]/i.test(voz.lang || "")) ||
        voces.find((voz) => (voz.lang || "").toLowerCase().startsWith("es")) ||
        voces.find((voz) => voz.default) || voces[0];

      finalizado = true;
      // Solo detecta compatibilidad. La reproducción se habilita con un clic
      // explícito para cumplir las políticas de autoplay del navegador.
      audioHabilitadoRef.current = true;
      sonidoActivoRef.current = false;
      setSonidoActivo(false);
      if (intervalo !== null) window.clearInterval(intervalo);
      if (limite !== null) window.clearTimeout(limite);
      sintesis.removeEventListener?.("voiceschanged", detectarVoz);
      console.info("[Monitor] Voz nativa disponible:", vozSeleccionadaRef.current?.name, vozSeleccionadaRef.current?.lang);
    };

    sintesis.addEventListener?.("voiceschanged", detectarVoz);
    detectarVoz();
    intervalo = window.setInterval(detectarVoz, 400);
    limite = window.setTimeout(() => {
      if (finalizado) return;
      finalizado = true;
      if (intervalo !== null) window.clearInterval(intervalo);
      sintesis.removeEventListener?.("voiceschanged", detectarVoz);
      audioHabilitadoRef.current = false;
      console.info("[Monitor] Este navegador no expone voces nativas; se mantiene el monitor visual.");
    }, 10000);

    return () => {
      finalizado = true;
      if (intervalo !== null) window.clearInterval(intervalo);
      if (limite !== null) window.clearTimeout(limite);
      sintesis.removeEventListener?.("voiceschanged", detectarVoz);
    };
  }, []);

  const procesarVoz = useCallback(() => {
    const sintesis = vozNativaRef.current;
=======
  const procesarVoz = useCallback(async () => {
>>>>>>> Stashed changes
    if (
      !audioHabilitadoRef.current ||
      !sonidoActivoRef.current ||
      !sintesis ||
      reproduciendoRef.current ||
      colaVozRef.current.length === 0
    ) return;

    const anuncio = colaVozRef.current.shift();
    if (!anuncio?.audios?.length) {
      temporizadorVozRef.current = window.setTimeout(() => procesarVoz(), 0);
      return;
    }

    reproduciendoRef.current = true;

<<<<<<< Updated upstream
    const reproducir = (repeticion = 0) => {
      if (!audioHabilitadoRef.current || !sonidoActivoRef.current) {
        reproduciendoRef.current = false;
        return;
      }

      const locucion = new SpeechSynthesisUtterance(texto);
      locucion.lang = vozSeleccionadaRef.current?.lang || "es-PE";
      locucion.rate = 0.95;
      locucion.pitch = 1;
      locucion.volume = 1;
      if (vozSeleccionadaRef.current) locucion.voice = vozSeleccionadaRef.current;

      locucion.onend = () => {
        if (repeticion === 0 && sonidoActivoRef.current) {
          temporizadorVozRef.current = window.setTimeout(() => reproducir(1), 650);
          return;
        }
        reproduciendoRef.current = false;
        if (colaVozRef.current.length > 0) {
          temporizadorVozRef.current = window.setTimeout(() => procesarVoz(), 200);
        }
      };

      locucion.onerror = (evento) => {
        console.info("[Monitor] No se pudo reproducir la voz nativa:", evento.error);
        sonidoActivoRef.current = false;
        setSonidoActivo(false);
        colaVozRef.current = [];
        reproduciendoRef.current = false;
        sintesis.cancel();
      };

      try {
        sintesis.speak(locucion);
      } catch (error) {
        console.warn("No se pudo iniciar la voz nativa del navegador:", error);
        sonidoActivoRef.current = false;
        setSonidoActivo(false);
        colaVozRef.current = [];
        reproduciendoRef.current = false;
      }
    };

    sintesis.cancel();
    reproducir();
  }, []);

  // El navegador no permite garantizar audio automático al abrir la página.
  // El primer clic del operador autoriza la síntesis desde una interacción real.
  function alternarSonido() {
    const sintesis = vozNativaRef.current;

    // El control siempre está disponible. En navegadores sin SpeechSynthesis
    // o sin voces instaladas, el intento simplemente no activa la locución.
    if (!sintesis || typeof window.SpeechSynthesisUtterance === "undefined") {
      sonidoActivoRef.current = false;
      setSonidoActivo(false);
      return;
    }

    // Vuelve a consultar las voces al hacer clic: algunos navegadores tardan
    // en cargarlas y pueden exponerlas después de la detección inicial.
    if (!vozSeleccionadaRef.current) {
      let voces = [];
      try {
        voces = sintesis.getVoices() || [];
      } catch {
        voces = [];
      }
      vozSeleccionadaRef.current =
        voces.find((voz) => /^es[-_]PE$/i.test(voz.lang || "")) ||
        voces.find((voz) => /^es[-_]/i.test(voz.lang || "")) ||
        voces.find((voz) => (voz.lang || "").toLowerCase().startsWith("es")) ||
        voces.find((voz) => voz.default) ||
        voces[0] ||
        null;
    }

    if (!vozSeleccionadaRef.current) {
      audioHabilitadoRef.current = false;
      sonidoActivoRef.current = false;
      setSonidoActivo(false);
      console.info("[Monitor] Este navegador no tiene voces nativas disponibles.");
      return;
    }

    audioHabilitadoRef.current = true;

    if (sonidoActivoRef.current) {
      sonidoActivoRef.current = false;
      setSonidoActivo(false);
      colaVozRef.current = [];
      detenerAudio();
      return;
=======
    try {
      // Se conserva el comportamiento actual: cada llamado se anuncia dos veces.
      for (let repeticion = 0; repeticion < 2; repeticion += 1) {
        if (!sonidoActivoRef.current) break;
        await reproducirSecuencia(anuncio.audios);
        if (repeticion === 0 && sonidoActivoRef.current) {
          await new Promise((resolve) => window.setTimeout(resolve, 650));
        }
      }
    } catch (error) {
      if (!sonidoActivoRef.current) return;
      console.error("[Monitor] No se pudo reproducir el llamado:", error);
      // El navegador bloqueó el sonido: se reactiva con la siguiente pulsación.
      if (error?.name === "NotAllowedError") {
        audioHabilitadoRef.current = false;
        setSonidoBloqueado(true);
        return;
      }
      setError("No se pudo reproducir un llamado. Revisa el volumen y la conexión.");
    } finally {
      reproduciendoRef.current = false;
      if (sonidoActivoRef.current && colaVozRef.current.length > 0) {
        temporizadorVozRef.current = window.setTimeout(() => {
          temporizadorVozRef.current = null;
          procesarVoz();
        }, 200);
      }
    }
  }, []);

  // El sonido está siempre activado. Si el navegador lo bloquea (política de
  // reproducción automática), se habilita con la primera pulsación.
  const activarSonido = useCallback(() => {
    if (audioHabilitadoRef.current) return;
    desbloquearAudio()
      .then(() => {
        audioHabilitadoRef.current = true;
        setSonidoBloqueado(false);
        colaVozRef.current = colaVozRef.current.slice(-3);
        procesarVoz();
      })
      .catch(() => setSonidoBloqueado(true));
  }, [procesarVoz]);

  // Debe ejecutarse dentro de un clic o una tecla del control remoto.
  const prepararPantalla = useCallback(() => {
    if (!primerGestoRef.current) {
      primerGestoRef.current = true;
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.()?.catch(() => {});
      }
>>>>>>> Stashed changes
    }
    activarSonido();
  }, [activarSonido]);

<<<<<<< Updated upstream
    sintesis.cancel();
    reproduciendoRef.current = true;
    const prueba = new SpeechSynthesisUtterance("Llamados por voz activados.");
    prueba.lang = vozSeleccionadaRef.current?.lang || "es-PE";
    prueba.rate = 0.95;
    prueba.pitch = 1;
    prueba.volume = 1;
    if (vozSeleccionadaRef.current) prueba.voice = vozSeleccionadaRef.current;

    prueba.onstart = () => {
      sonidoActivoRef.current = true;
      setSonidoActivo(true);
    };
    prueba.onend = () => {
      reproduciendoRef.current = false;
      if (sonidoActivoRef.current) procesarVoz();
    };
    prueba.onerror = (evento) => {
      reproduciendoRef.current = false;
      sonidoActivoRef.current = false;
      setSonidoActivo(false);
      sintesis.cancel();
      // not-allowed es una restricción normal de autoplay: no mostrar alertas
      // ni reintentar automáticamente. El operador puede volver a pulsar.
      console.info("[Monitor] La voz requiere habilitación manual:", evento.error);
    };

    try {
      sintesis.speak(prueba);
    } catch (error) {
      reproduciendoRef.current = false;
      sonidoActivoRef.current = false;
      setSonidoActivo(false);
      console.info("[Monitor] No se pudo habilitar la voz:", error);
    }
  }
=======
  useEffect(() => {
    if (!monitorToken) return undefined;
    activarSonido();
    document.addEventListener("click", prepararPantalla, true);
    document.addEventListener("keydown", prepararPantalla, true);
    return () => {
      document.removeEventListener("click", prepararPantalla, true);
      document.removeEventListener("keydown", prepararPantalla, true);
    };
  }, [monitorToken, activarSonido, prepararPantalla]);

  // Las opciones del ojo se cierran al pulsar fuera de ellas.
  useEffect(() => {
    if (!controlesVisibles) return undefined;
    const cerrar = (event) => {
      if (event.type === "keydown" ? event.key === "Escape" : !menuRef.current?.contains(event.target)) {
        setControlesVisibles(false);
      }
    };
    document.addEventListener("click", cerrar);
    document.addEventListener("keydown", cerrar);
    return () => {
      document.removeEventListener("click", cerrar);
      document.removeEventListener("keydown", cerrar);
    };
  }, [controlesVisibles]);
>>>>>>> Stashed changes

  const obtenerEventos = useCallback(async (token) => {
    if (procesandoEventosRef.current) return;
    procesandoEventosRef.current = true;
    try {
      const params = {};
      if (cursorRef.current !== null) params.desde_id = cursorRef.current;
      const respuesta = await api.get("monitor/eventos/", { ...credenciales(token), params });
      if (!montadoRef.current) return;
      const nuevosEventos = respuesta.data?.eventos || [];

      if (cursorRef.current === null) {
        cursorRef.current = respuesta.data?.ultimo_evento_id ?? 0;
        return;
      }

      cursorRef.current = respuesta.data?.ultimo_evento_id ?? cursorRef.current;
      if (nuevosEventos.length) {
        for (const evento of nuevosEventos) {
          if (anunciadosRef.current.has(evento.id)) continue;
          anunciadosRef.current.add(evento.id);
<<<<<<< Updated upstream
          const paciente = obtenerNombrePaciente(evento.nombre_paciente, evento.nombres_paciente, evento.apellido_paterno_paciente);
          colaVozRef.current.push({ nombre: paciente.voz, consultorio: evento.nombre_consultorio });
=======

          // Si el evento corresponde a un llamado que ya está visible, se aplica
          // un pulso breve de rellamado sobre esa tarjeta.
          const idLlamadoEvento = evento.llamado_id ?? evento.id_llamado ?? evento.llamado?.id;
          const normalizar = (valor) => String(valor || "").trim().toLocaleLowerCase("es");
          const tarjetaEvento = llamadosActivosRef.current.find((llamado) => {
            if (idLlamadoEvento != null && String(llamado.id) === String(idLlamadoEvento)) return true;
            const mismoPaciente =
              normalizar(llamado.nombre_paciente) === normalizar(evento.nombre_paciente) ||
              (normalizar(llamado.nombres_paciente) === normalizar(evento.nombres_paciente) &&
               normalizar(llamado.apellido_paterno_paciente) === normalizar(evento.apellido_paterno_paciente));
            return mismoPaciente &&
              normalizar(llamado.nombre_consultorio) === normalizar(evento.nombre_consultorio);
          });

          if (tarjetaEvento) {
            setLlamadoReanimadoId(String(tarjetaEvento.id));
            if (temporizadorRellamadoRef.current) window.clearTimeout(temporizadorRellamadoRef.current);
            temporizadorRellamadoRef.current = window.setTimeout(() => {
              setLlamadoReanimadoId(null);
              temporizadorRellamadoRef.current = null;
            }, 6000);
          }

          colaVozRef.current.push({ audios: evento.audios });
>>>>>>> Stashed changes
        }
        procesarVoz();
      }
    } catch (err) {
      if (!montadoRef.current) return;
      if (err.response?.status === 401 || err.response?.status === 403) {
        limpiarSesionLocal("La activación ya no es válida. Ingresa un nuevo código para volver a activar este monitor.");
      } else {
        console.error("Error al consultar los eventos del monitor:", err);
      }
    } finally {
      procesandoEventosRef.current = false;
    }
  }, [limpiarSesionLocal, procesarVoz]);

  useEffect(() => {
    if (!monitorToken) {
      setDatos(null);
      setCargandoSesion(false);
      return undefined;
    }

    let cancelado = false;
    let socket = null;
    let temporizadorInicio = null;
    let temporizadorReconexion = null;
    let retrasoReconexion = RETRASO_RECONEXION_INICIAL;
    let sincronizacionEnCurso = false;
    let sincronizacionPendiente = false;

    montadoRef.current = true;
    setCargandoSesion(true);
    cursorRef.current = null;
    procesandoEventosRef.current = false;
    anunciadosRef.current = new Set();
    setDatos(null);

    // La API REST se utiliza para obtener los datos completos, pero solo al iniciar
    // y cuando llega una notificación WebSocket. No existe polling periódico.
    const cargar = async () => {
      if (cancelado) return;

      if (sincronizacionEnCurso) {
        sincronizacionPendiente = true;
        return;
      }

      sincronizacionEnCurso = true;

      try {
        do {
          sincronizacionPendiente = false;

          await obtenerDatos(monitorToken);
          if (cancelado || !localStorage.getItem("monitor_token")) return;

          await obtenerEventos(monitorToken);
        } while (sincronizacionPendiente && !cancelado);
      } finally {
        sincronizacionEnCurso = false;
      }
    };

    const programarReconexion = () => {
      if (cancelado || temporizadorReconexion !== null) return;

      const demora = retrasoReconexion;
      temporizadorReconexion = window.setTimeout(() => {
        temporizadorReconexion = null;
        conectarWebSocket();
      }, demora);

      retrasoReconexion = Math.min(
        retrasoReconexion * 2,
        RETRASO_RECONEXION_MAXIMO
      );
    };

    const conectarWebSocket = () => {
      if (cancelado) return;

      if (
        socket &&
        (socket.readyState === WebSocket.CONNECTING ||
          socket.readyState === WebSocket.OPEN)
      ) {
        return;
      }

      try {

        const urlWebSocket = new URL(
          "/ws/monitor/",
          window.location.origin
        );

        urlWebSocket.protocol =
          window.location.protocol === "https:" ? "wss:" : "ws:";

        urlWebSocket.searchParams.set("token", monitorToken);

        const nuevaConexion = new WebSocket(urlWebSocket.toString());
        socket = nuevaConexion;

        nuevaConexion.onopen = () => {
          if (cancelado || socket !== nuevaConexion) {
            nuevaConexion.close();
            return;
          }

          console.info("WebSocket del monitor conectado.");
          retrasoReconexion = RETRASO_RECONEXION_INICIAL;

          // Recupera cambios que hayan ocurrido mientras la conexión estuvo caída.
          void cargar();
        };

        nuevaConexion.onmessage = (event) => {
          if (cancelado || socket !== nuevaConexion) return;

          try {
            const mensajeWebSocket = JSON.parse(event.data);

            if (mensajeWebSocket.tipo === "actualizar_monitor") {
              console.info(
                "Notificación recibida por WebSocket:",
                mensajeWebSocket
              );

              // El WebSocket avisa del cambio; la API devuelve los datos completos.
              void cargar();
            }
          } catch (error) {
            console.error(
              "No se pudo procesar el mensaje del WebSocket:",
              error
            );
          }
        };

        nuevaConexion.onerror = (error) => {
          if (cancelado) return;
          console.error("Error en la conexión WebSocket del monitor:", error);
          // El evento close se encarga de programar la reconexión.
        };

        nuevaConexion.onclose = (event) => {
          if (socket === nuevaConexion) socket = null;
          if (cancelado) return;

          console.warn(
            `WebSocket desconectado (código ${event.code}). Se intentará reconectar.`
          );

          // Estos códigos indican que la activación dejó de ser válida
          // o que el monitor ya no tiene autorización.
          if (event.code === 4401 || event.code === 4403) {
            limpiarSesionLocal(
              "La activación del monitor ya no es válida o no tiene acceso. Ingresa un nuevo código."
            );
            return;
          }

          programarReconexion();
        };
      } catch (error) {
        console.error("No se pudo crear la conexión WebSocket:", error);
        socket = null;
        programarReconexion();
      }
    };

    // Carga inicial: establece el estado y el cursor de eventos existentes.
    void cargar();

    // Se difiere la conexión un ciclo para evitar abrir y cerrar un socket
    // innecesariamente durante el montaje de comprobación de React StrictMode.
    temporizadorInicio = window.setTimeout(() => {
      temporizadorInicio = null;
      conectarWebSocket();
    }, 0);

    return () => {
      cancelado = true;
      montadoRef.current = false;

      if (temporizadorInicio !== null) {
        window.clearTimeout(temporizadorInicio);
        temporizadorInicio = null;
      }

      if (temporizadorReconexion !== null) {
        window.clearTimeout(temporizadorReconexion);
        temporizadorReconexion = null;
      }

      if (socket) {
        // Evita que el cierre provocado por el desmontaje active una reconexión.
        const conexionAnterior = socket;
        socket = null;
        conexionAnterior.onopen = null;
        conexionAnterior.onmessage = null;
        conexionAnterior.onerror = null;
        conexionAnterior.onclose = null;
        if (
          conexionAnterior.readyState === WebSocket.CONNECTING ||
          conexionAnterior.readyState === WebSocket.OPEN
        ) {
          conexionAnterior.close();
        }
      }

      colaVozRef.current = [];
      detenerAudio();
    };
  }, [monitorToken, obtenerDatos, obtenerEventos, limpiarSesionLocal, detenerAudio]);

  async function cambiarMonitor() {
    const confirmar = window.confirm("¿Deseas desactivar este monitor en este equipo? Para volver a usarlo necesitarás otro código de activación.");
    if (!confirmar) return;
    try {
      await api.post("monitor/desactivar/", {}, credenciales(monitorToken));
    } catch (err) {
      console.warn("No se pudo cerrar la activación en el servidor:", err);
    }
    limpiarSesionLocal("Monitor desactivado. Ingresa un nuevo código para activarlo.");
  }

  const llamados = datos?.llamados_activos || [];
  const nombreMonitor = datos?.monitor?.nombre || "Monitor de atención";
  const nombreIPRESS = datos?.establecimiento?.nombre_ipress || "Establecimiento de salud";
  const renipress = datos?.establecimiento?.codigo_renipress || "";
  const videosReproduccion = datos?.videos_reproduccion || [];
  const videoActual = videosReproduccion[indiceVideo] || videosReproduccion[0] || null;

<<<<<<< Updated upstream
=======
  // Resalta únicamente los llamados que llegan después de la carga inicial.
  // La animación es visual y no modifica la cola de voz ni el estado del backend.
  useEffect(() => {
    llamadosActivosRef.current = llamados;
    const idsActuales = llamados.map((llamado) => String(llamado.id));
    if (idsPreviosLlamadosRef.current === null) {
      idsPreviosLlamadosRef.current = idsActuales;
      return undefined;
    }

    const anteriores = new Set(idsPreviosLlamadosRef.current);
    const entrantes = idsActuales.filter((id) => !anteriores.has(id));
    idsPreviosLlamadosRef.current = idsActuales;

    if (entrantes.length) {
      setLlamadosNuevos(entrantes);
      if (temporizadorAnimacionRef.current) {
        window.clearTimeout(temporizadorAnimacionRef.current);
      }
      temporizadorAnimacionRef.current = window.setTimeout(() => {
        setLlamadosNuevos([]);
        temporizadorAnimacionRef.current = null;
      }, 6000);
    }

    return undefined;
  }, [llamados]);

  useEffect(() => () => {
    if (temporizadorAnimacionRef.current) window.clearTimeout(temporizadorAnimacionRef.current);
    if (temporizadorRellamadoRef.current) window.clearTimeout(temporizadorRellamadoRef.current);
  }, []);

>>>>>>> Stashed changes
  if (!monitorToken) {
    return (
      <main className="monitor-activation-screen">
        <section className="monitor-activation-card">
          <div className="activation-logo-wrap"><img src={`${import.meta.env.BASE_URL}minsa-logo.png`} alt="Logo del MINSA" /></div>
          <h1>Activación del monitor</h1>
          <p className="activation-description">Ingresa el código generado desde la configuración de monitores para cargar los consultorios asignados a esta pantalla.</p>
          <form className="monitor-activation-form" onSubmit={activarMonitor}>
            <label htmlFor="codigo-activacion">Código de activación</label>
            <input
              id="codigo-activacion"
              type="text"
              placeholder="ABCD-1234"
              value={codigo}
              onChange={(event) => setCodigo(event.target.value.toUpperCase())}
              autoComplete="one-time-code"
              autoCapitalize="characters"
              maxLength={9}
              required
              autoFocus
            />
            {error && <div className="monitor-activation-error" role="alert">{error}</div>}
            {mensaje && <div className="monitor-activation-success" role="status">{mensaje}</div>}
            <button className="monitor-activate-button" type="submit" disabled={activando}>
              {activando ? "Activando monitor…" : "Activar monitor"}
            </button>
          </form>
          <div className="activation-footnote">El código se utiliza una sola vez y vence a los 30 minutos.</div>
        </section>
      </main>
    );
  }

  if (cargandoSesion && !datos) {
    return (
      <main className="monitor-loading-screen">
        <div className="monitor-loader-large" />
        <h1>Conectando con el monitor…</h1>
        <p>Verificando la activación y cargando los consultorios asignados.</p>
        {error && <div className="monitor-error">{error}</div>}
      </main>
    );
  }

  return (
    <main className="monitor">
      <header className="monitor-header">
        <div className="monitor-brand">
          <div className="monitor-logo"><img src={`${import.meta.env.BASE_URL}minsa-logo.png`} alt="Logo del MINSA" /></div>
          <div className="monitor-brand-text">
            <span className="monitor-renipress">{renipress || "RENIPRESS"}</span>
            <h1>{nombreIPRESS}</h1>
            <p>{nombreMonitor}</p>
          </div>
        </div>

        <div className="monitor-header-right">
          <div className="monitor-date">
            <strong>{fechaActual()}</strong>
          </div>
          <div className="monitor-clock" aria-label={`Hora actual ${horaReloj}`}>{horaReloj.slice(0, 5)}</div>
          <div className="monitor-tools-wrap" ref={menuRef}>
            <button
              className={`monitor-eye-button ${controlesVisibles ? "is-open" : ""}`}
              type="button"
              onClick={() => setControlesVisibles((actual) => !actual)}
              aria-label={controlesVisibles ? "Ocultar controles del monitor" : "Mostrar controles del monitor"}
              aria-expanded={controlesVisibles}
              title={controlesVisibles ? "Ocultar controles" : "Mostrar controles"}
            >
              <IconoOjo controlesVisibles={controlesVisibles} />
            </button>
            {controlesVisibles && (
              <div className="monitor-controls-popover" role="group" aria-label="Controles del monitor">
                <button className="monitor-tool-button" type="button" onClick={alternarPantallaCompleta}>
                  <IconoPantallaCompleta activo={pantallaCompleta} />
                  <span>{pantallaCompleta ? "Salir de pantalla completa" : "Pantalla completa"}</span>
                </button>
<<<<<<< Updated upstream
                <button className={`monitor-tool-button monitor-tool-sound ${sonidoActivo ? "is-active" : "is-muted"}`} type="button" onClick={alternarSonido} aria-pressed={sonidoActivo}>
                  <IconoAltavoz />
                  <span>{sonidoActivo ? "Llamado por voz: activado" : "Activar llamados por voz"}</span>
                </button>
=======
>>>>>>> Stashed changes
                <button className="monitor-tool-button" type="button" onClick={cambiarMonitor}>
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8m-4-4v4M8 10h8" /></svg>
                  <span>Cambiar monitor</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {error && <div className="monitor-error" role="status">{error}</div>}
      {sonidoBloqueado && (
        <div className="monitor-sound-notice" role="status">Pulsa OK o haz clic para activar el sonido</div>
      )}

      <section className="monitor-screen-grid" aria-label="Panel de atención">
        <aside className="monitor-video-section" aria-label="Contenido institucional">
          {videoActual?.url ? (
            <div className="monitor-video-playback">
              <video
                ref={reproductorVideoRef}
                className="monitor-video-player"
                src={resolverUrlVideo(videoActual.url)}
                autoPlay
                muted
                defaultMuted
                controls
                playsInline
                preload="auto"
                loop={videosReproduccion.length === 1}
                onPause={() => {
                  const video = reproductorVideoRef.current;
                  console.info("[Monitor] Video pausado.", {
                    currentTime: video?.currentTime,
                    readyState: video?.readyState,
                    currentSrc: video?.currentSrc,
                  });
                }}
                onWaiting={() => console.info("[Monitor] Video esperando datos (waiting).")}
                onStalled={() => console.warn("[Monitor] Video detenido por falta de datos (stalled).")}
                onPlaying={() => console.info("[Monitor] Video reproduciéndose.")}
                onEmptied={() => console.warn("[Monitor] La fuente del video quedó vacía (emptied).")}
                onEnded={() => {
                  if (videosReproduccion.length > 1) setIndiceVideo((actual) => (actual + 1) % videosReproduccion.length);
                }}
                onError={() => setError("No se pudo reproducir un video institucional. Verifica el archivo y la ruta multimedia asignada.")}
                aria-label={`Video institucional: ${videoActual.titulo || "Contenido institucional"}`}
              >
                Tu navegador no puede reproducir este formato de video.
              </video>
              <div className="monitor-video-overlay">
                {videosReproduccion.length > 1 && <small>{indiceVideo + 1} / {videosReproduccion.length}</small>}
              </div>
            </div>
          ) : (
            <div className="monitor-video-placeholder">
              <h2>Contenido institucional</h2>
              <p>Los videos asignados a este monitor se mostrarán aquí.</p>
            </div>
          )}
        </aside>

        <section className="monitor-call-section" aria-label="Llamados activos">
          <div className="monitor-call-list-heading">
            <div>
              <h2>Llamados actuales</h2>
            </div>
            <span className="monitor-live"><span className="monitor-live-dot" /> EN VIVO</span>
          </div>

          {!datos ? (
            <div className="monitor-empty-call-list"><div className="monitor-loader" /><h3>Conectando con los consultorios…</h3></div>
          ) : llamados.length === 0 ? (
            <div className="monitor-empty-call-list">
              <div className="monitor-empty-icon">✓</div>
              <h3>No hay llamados activos</h3>
              <p>Los nuevos llamados aparecerán automáticamente aquí.</p>
            </div>
          ) : (
            <div className="monitor-call-list">
<<<<<<< Updated upstream
              {llamados.map((llamado) => {
=======
              {llamados.slice(0, 10).map((llamado) => {
>>>>>>> Stashed changes
                const paciente = obtenerNombrePaciente(llamado.nombre_paciente, llamado.nombres_paciente, llamado.apellido_paterno_paciente);
                return (
                  <article className="monitor-call-row" key={llamado.id}>
                    <div className="monitor-call-speaker"><IconoAltavoz /></div>
                    <div className="monitor-call-consultorio" title={llamado.nombre_consultorio}>{llamado.nombre_consultorio || "Consultorio"}</div>
                    <div className="monitor-call-divider" aria-hidden="true" />
                    <div className="monitor-call-patient" title={paciente.visible}>{paciente.visible}</div>
                  </article>
                );
              })}
            </div>
          )}
          {llamados.length > 8 && <div className="monitor-more-calls">Hay {llamados.length} llamados activos · desliza para ver todos</div>}
        </section>
      </section>
    </main>
  );
}
