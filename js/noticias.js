/* ***************************************/
/*             LaVuelta2026              */
/*   noticias.js - Noticias de La Vuelta */
/*   y del equipo con TheNewsApi y fetch */
/* ***************************************/
/*  Nombre y Apellidos: Stepan Maksymiuk */
/*  Correo electrónico: uo309076@uniovi.es */
/* ***************************************/

"use strict";

class Noticias {

    /* Constructor: término de búsqueda y parte fija de la URL de la API TheNewsApi */
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all";
        this.apiKey = "0AsMh32zIa6ChDU7Nr2obxgmwShpL3c3m2H1TyGA"; /* API token de TheNewsApi */
        this.noticias = []; /* Noticias extraídas del objeto JSON */
    }

    /* Llamada al servicio web con fetch(). Devuelve una promesa con la respuesta en JSON */
    buscar() {
        const consulta = this.url +
            "?api_token=" + this.apiKey +
            "&search=" + encodeURIComponent(this.busqueda) +
            "&language=es" +
            "&limit=3";

        return fetch(consulta)
            .then(function (respuesta) {
                if (!respuesta.ok) {
                    throw new Error("Error " + respuesta.status + " al consultar TheNewsApi");
                }
                return respuesta.json();
            });
    }

    /* Extrae del objeto JSON el titular, la entradilla, el enlace y la fuente de cada noticia */
    procesarInformacion(datos) {
        datos.data.forEach(function (noticia) {
            this.noticias.push({
                titular: noticia.title,
                /* Si la noticia no trae descripción se usa el fragmento inicial (snippet) */
                entradilla: noticia.description ? noticia.description : noticia.snippet,
                enlace: noticia.url,
                fuente: noticia.source
            });
        }.bind(this));
    }

    /* Añade al documento, debajo del carrusel, una sección con las noticias obtenidas */
    mostrarNoticias() {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Noticias"));

        if (this.noticias.length === 0) {
            seccion.append($("<p></p>").text("No se han encontrado noticias recientes sobre La Vuelta y el equipo."));
        }

        this.noticias.forEach(function (noticia) {
            seccion.append($("<h4></h4>").text(noticia.titular));
            seccion.append($("<p></p>").text(noticia.entradilla));

            const enlace = $("<a></a>").attr("href", noticia.enlace).text("Leer la noticia completa en " + noticia.fuente);
            seccion.append($("<p></p>").append(enlace));
        });

        /* El carrusel se inserta después del h2 y las noticias al final de main,
           así las noticias quedan siempre debajo del carrusel aunque lleguen antes */
        $("main").append(seccion);
    }

    /* Muestra un aviso en el documento si no se han podido obtener las noticias */
    mostrarError(error) {
        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("Noticias"));
        seccion.append($("<p></p>").text("No se han podido obtener las noticias. " + error.message));
        $("main").append(seccion);
    }
}

/* Noticias relacionadas con La Vuelta y con el equipo asignado (Tudor Pro Cycling Team).
   Las comillas buscan la frase exacta y el + obliga a que aparezcan todos los términos
   ("ciclismo" evita noticias de los relojes Tudor) */
const noticias = new Noticias('"Vuelta a España" + Tudor + ciclismo');

noticias.buscar()
    .then(function (datos) {
        noticias.procesarInformacion(datos);
        noticias.mostrarNoticias();
    })
    .catch(function (error) {
        noticias.mostrarError(error);
    });
