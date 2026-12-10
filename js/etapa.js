/* ***************************************/
/*             LaVuelta2026              */
/*   etapa.js - Lectura del archivo      */
/*   etapaEsquema.xml con API File       */
/* ***************************************/
/*  Nombre y Apellidos: Stepan Maksymiuk */
/*  Correo electrónico: uo309076@uniovi.es */
/* ***************************************/

"use strict";

class Etapa {

    /* Constructor: escucha el evento change del input que permite seleccionar el archivo XML */
    constructor() {
        this.xml = null; /* Contenido del archivo etapaEsquema.xml */

        const entrada = document.querySelector("main input[type='file']");
        entrada.addEventListener("change", this.cargarArchivo.bind(this));
    }

    /* Lee con API File (FileReader) el archivo seleccionado y, al terminar, lo procesa */
    cargarArchivo(evento) {
        const archivo = evento.target.files[0];

        if (archivo === undefined) {
            return; /* No se ha seleccionado ningún archivo */
        }

        if (!archivo.name.toLowerCase().endsWith(".xml")) {
            $("main > h2").after("<p>El archivo seleccionado no es un archivo XML</p>");
            return;
        }

        const lector = new FileReader();

        /* onload se ejecuta cuando la lectura ha finalizado */
        lector.onload = function () {
            this.xml = $.parseXML(lector.result); /* Texto del archivo convertido en documento XML */
            this.procesarXML();
        }.bind(this);

        lector.readAsText(archivo);
    }

    /* Genera en el documento toda la información de la etapa leída del archivo XML */
    procesarXML() {
        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();

        /* Ejercicio 5: mapa dinámico con el recorrido del archivo etapa.kml, debajo de la altimetría */
        const cargador = new CargadorKML("xml/etapa.kml");
        cargador.leerArchivoKML();

        this.limpiarSelector();
    }

    /* El h2 pasa a ser "Etapa <num_etapa>: <salida_etapa> a <meta_etapa> (<fecha_etapa>)" */
    actualizarTitulo() {
        const numero = $("etapa > numero", this.xml).text();
        const salida = $("etapa > salida", this.xml).text();
        const meta = $("etapa > meta", this.xml).text();
        const fecha = $("etapa > fecha", this.xml).text();

        $("main > h2").text("Etapa " + numero + ": " + salida + " a " + meta + " (" + fecha + ")");
    }

    /* Sección "Datos" con la información general de la etapa y sus referencias */
    generarInformacionGeneral() {
        const longitud = $("etapa > longitud", this.xml);
        const desnivel = $("etapa > desnivel", this.xml);
        const velocidad = $("ganador > velocidadMedia", this.xml);

        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Datos"));

        const lista = $("<ul></ul>");
        lista.append($("<li></li>").text("Longitud: " + longitud.text() + " " + longitud.attr("unidad")));
        lista.append($("<li></li>").text("Desnivel: " + desnivel.text() + " " + desnivel.attr("unidad")));
        lista.append($("<li></li>").text("Tipo de etapa: " + $("etapa > tipo", this.xml).text()));
        lista.append($("<li></li>").text("Tiempo del ganador: " + $("ganador > tiempo", this.xml).text()));
        lista.append($("<li></li>").text("Velocidad media del ganador: " + velocidad.text() + " " + velocidad.attr("unidad")));
        lista.append($("<li></li>").text("Coordenadas de la salida: " + this.coordenadas("coordenadasSalida")));
        lista.append($("<li></li>").text("Coordenadas de la meta: " + this.coordenadas("coordenadasMeta")));
        seccion.append(lista);

        seccion.append($("<h4></h4>").text("Referencias"));
        const referencias = $("<ul></ul>");
        $("referencias > referencia", this.xml).each(function () {
            const url = $(this).text();
            const enlace = $("<a></a>").attr("href", url).attr("target", "_blank").text(url);
            referencias.append($("<li></li>").append(enlace));
        });
        seccion.append(referencias);

        /* La sección se sitúa debajo del encabezado de orden 2 */
        $("main > h2").after(seccion);
    }

    /* Devuelve en forma de texto la latitud, la longitud y la altitud de un punto del XML */
    coordenadas(punto) {
        const latitud = $(punto + " > latitud", this.xml).text();
        const longitud = $(punto + " > longitud", this.xml).text();
        const altitud = $(punto + " > altitud", this.xml);
        return "latitud " + latitud + "º, longitud " + longitud + "º, altitud " +
            altitud.text() + " " + altitud.attr("unidad");
    }

    /* Sección "Clasificaciones" con las clasificaciones de etapa, general y por equipos */
    generarClasificaciones() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Clasificaciones"));

        seccion.append($("<h4></h4>").text("Clasificación de la etapa"));
        seccion.append(this.listaClasificacion("clasificacionEtapa > ciclista"));

        seccion.append($("<h4></h4>").text("Clasificación general"));
        seccion.append(this.listaClasificacion("clasificacionGeneral > ciclista"));

        seccion.append($("<h4></h4>").text("Clasificación general por equipos"));
        seccion.append(this.listaClasificacion("clasificacionEquipos > equipo"));

        /* A continuación de la sección con la información general */
        $("main > section").last().after(seccion);
    }

    /* Crea una lista ordenada con los clasificados; a partir del segundo se indica la diferencia */
    listaClasificacion(selector) {
        const lista = $("<ol></ol>");
        $(selector, this.xml).each(function () {
            let texto = $(this).text();
            const diferencia = $(this).attr("diferencia");
            if (diferencia !== undefined) {
                texto += " (" + diferencia + ")";
            }
            lista.append($("<li></li>").text(texto));
        });
        return lista;
    }

    /* Sección "Multimedia" con todas las fotografías, vídeos y podcasts del XML */
    generarMultimedia() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Multimedia"));

        $("fotografias > foto", this.xml).each(function (i) {
            const ruta = $(this).text();
            if (ruta !== "") {
                seccion.append($("<img />")
                    .attr("src", ruta)
                    .attr("alt", "Fotografía " + (i + 1) + " de la etapa"));
            }
        });

        $("videos > video", this.xml).each(function () {
            const ruta = $(this).text();
            if (ruta !== "") {
                const video = $("<video></video>").attr("controls", "controls");
                video.append($("<source />").attr("src", ruta).attr("type", "video/mp4"));
                seccion.append(video);
            }
        });

        $("podcasts > podcast", this.xml).each(function () {
            const ruta = $(this).text();
            if (ruta !== "") {
                const audio = $("<audio></audio>").attr("controls", "controls");
                audio.append($("<source />").attr("src", ruta).attr("type", "audio/mpeg"));
                seccion.append(audio);
            }
        });

        /* A continuación de la sección de clasificaciones */
        $("main > section").last().after(seccion);
    }

    /* Sección "Altimetría" con el gráfico altimetria.svg de la carpeta xml, en último lugar */
    generarAltimetria() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Altimetría"));
        seccion.append($("<img />")
            .attr("src", "xml/altimetria.svg")
            .attr("alt", "Perfil altimétrico de la etapa")
            .attr("width", "640")
            .attr("height", "347"));

        $("main > section").last().after(seccion);
    }

    /* Elimina del documento el label y el input usados para seleccionar el archivo XML */
    limpiarSelector() {
        document.querySelector("main > label").remove();
        document.querySelector("main > input").remove();
    }
}

class CargadorKML {

    /* Constructor: guarda la ruta del archivo etapa.kml dentro del proyecto */
    constructor(ruta) {
        this.ruta_kml = ruta;
        this.xml = null;       /* Contenido del archivo KML */
        this.puntos_kml = [];  /* Puntos del recorrido, como pares [latitud, longitud] */
        this.salida = null;    /* Punto de salida de la etapa [latitud, longitud] */
    }

    /* Lee el archivo KML con fetch(); al obtenerlo lo procesa y lo superpone en el mapa */
    leerArchivoKML() {
        fetch(this.ruta_kml)
            .then(function (respuesta) {
                if (!respuesta.ok) {
                    throw new Error("No se ha podido leer el archivo " + this.ruta_kml);
                }
                return respuesta.text();
            }.bind(this))
            .then(function (texto) {
                this.xml = $.parseXML(texto); /* KML es XML: se convierte en documento XML */
                this.procesarArchivoKML();
                this.insertarCapaKML();
            }.bind(this))
            .catch(function (error) {
                $("main").append($("<p></p>").text(error.message));
            });
    }

    /* Guarda en puntos_kml todos los puntos del recorrido y en salida el punto de salida */
    procesarArchivoKML() {
        /* La línea (LineString) contiene todos los puntos ordenados de la salida a la meta.
           Cada punto es "longitud,latitud,altitud" y están separados por espacios o saltos de línea */
        const coordenadas = $("LineString coordinates", this.xml).text().trim().split(/\s+/);

        coordenadas.forEach(function (punto) {
            const valores = punto.split(",");
            /* Leaflet usa el orden [latitud, longitud] */
            this.puntos_kml.push([parseFloat(valores[1]), parseFloat(valores[0])]);
        }.bind(this));

        /* El primer Placemark con un Point es la salida de la etapa */
        const salida = $("Point coordinates", this.xml).first().text().trim().split(",");
        this.salida = [parseFloat(salida[1]), parseFloat(salida[0])];
    }

    /* Crea el mapa dinámico de Leaflet con el marcador de salida y la línea del recorrido */
    insertarCapaKML() {
        $("main").append($("<h3></h3>").text("Mapa dinámico"));

        /* No existe un elemento HTML adecuado para un mapa: se usa el bloque anónimo div */
        const contenedor = document.createElement("div");
        $("main").append(contenedor);

        /* Mapa centrado en la salida, con un zoom que permite ver todo el recorrido: el recorrido
           se aleja unos 35 km hacia el oeste, así que en pantallas estrechas se aleja un nivel más */
        const zoom = contenedor.clientWidth < 600 ? 9 : 10;
        const mapa = L.map(contenedor).setView(this.salida, zoom);

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
            maxZoom: 19,
            attribution: "&copy; <a href=\"https://www.openstreetmap.org/copyright\">OpenStreetMap</a>"
        }).addTo(mapa);

        L.marker(this.salida).addTo(mapa).bindPopup("Salida de la etapa: La Calahorra");

        /* Línea del recorrido con el color principal del proyecto, leído de la variable CSS */
        const colorPrincipal = getComputedStyle(document.documentElement)
            .getPropertyValue("--color-principal").trim();
        L.polyline(this.puntos_kml, { color: colorPrincipal, weight: 4 }).addTo(mapa);
    }
}

/* Creación del objeto que gestiona la lectura del archivo de la etapa */
const etapa = new Etapa();
