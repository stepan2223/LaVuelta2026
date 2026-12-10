/* ***************************************/
/*             LaVuelta2026              */
/*   ciudad.js - Información de la       */
/*   ciudad de salida de la etapa        */
/* ***************************************/
/*  Nombre y Apellidos: Stepan Maksymiuk */
/*  Correo electrónico: uo309076@uniovi.es */
/* ***************************************/

"use strict";

class Ciudad {

    /* Constructor: recibe el nombre de la ciudad, el país y el gentilicio */
    constructor(nombre, pais, gentilicio) {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
        this.poblacion = 0;
        this.latitud = 0;
        this.longitud = 0;
        this.apiKey = "30f49558e182c3a8a5422922dd3e046a"; /* API key de OpenWeatherMap */
    }

    /* Rellena el resto de atributos: población y coordenadas del punto central */
    rellenarAtributos(poblacion, latitud, longitud) {
        this.poblacion = poblacion;
        this.latitud = latitud;
        this.longitud = longitud;
    }

    /* Devuelve, en forma de texto, el nombre de la ciudad */
    getCiudad() {
        return this.nombre;
    }

    /* Devuelve, en forma de texto, el nombre del país */
    getPais() {
        return this.pais;
    }

    /* Devuelve la información secundaria (gentilicio y población) como lista no ordenada HTML5 */
    getInformacionSecundaria() {
        let lista = "<ul>";
        lista += "<li>Gentilicio: " + this.gentilicio + "</li>";
        lista += "<li>Población: " + this.poblacion.toLocaleString("es-ES") + " habitantes</li>";
        lista += "</ul>";
        return lista;
    }

    /* Escribe en el documento, en la primera sección, las coordenadas del punto central */
    escribeCoordenadas() {
        const seccion = document.querySelector("main section");
        const parrafo = document.createElement("p");
        parrafo.textContent = "Coordenadas del punto central: latitud " + this.latitud +
            "º, longitud " + this.longitud + "º";
        seccion.appendChild(parrafo);
    }

    /* Llamada AJAX con jQuery a OpenWeatherMap: tiempo actual en el punto de salida, en formato XML */
    getMeteorologia() {
        const url = "https://api.openweathermap.org/data/2.5/weather" +
            "?lat=" + this.latitud +
            "&lon=" + this.longitud +
            "&mode=xml" +      /* Respuesta en XML */
            "&units=metric" +  /* Temperaturas en grados centígrados */
            "&lang=es" +       /* Descripción del tiempo en español */
            "&appid=" + this.apiKey;

        $.ajax({
            dataType: "xml",
            url: url,
            method: "GET",
            success: function (datos) {
                this.procesarXML(datos);
            }.bind(this),
            error: function () {
                $("main").append("<p>No se ha podido obtener la información meteorológica de OpenWeatherMap</p>");
            }
        });
    }

    /* Extrae del objeto XML la información meteorológica y la añade al documento en una sección */
    procesarXML(datos) {
        const temperatura = $("temperature", datos).attr("value");
        const unidadTemperatura = "ºC";
        const sensacion = $("feels_like", datos).attr("value");
        const humedad = $("humidity", datos).attr("value");
        const presion = $("pressure", datos).attr("value");
        const velocidadViento = $("wind speed", datos).attr("value");
        const direccionViento = $("wind direction", datos).attr("code");
        const gradosViento = $("wind direction", datos).attr("value");
        const descripcion = $("weather", datos).attr("value");
        const icono = $("weather", datos).attr("icon");

        /* Las horas del sol vienen en UTC: se añade la Z para que se conviertan a la hora de España */
        const opcionesHora = { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" };
        const salidaSol = new Date($("sun", datos).attr("rise") + "Z").toLocaleTimeString("es-ES", opcionesHora);
        const puestaSol = new Date($("sun", datos).attr("set") + "Z").toLocaleTimeString("es-ES", opcionesHora);

        /* Fecha de hoy con el formato dd/MM/yyyy */
        const hoy = new Date().toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });

        const seccion = $("<section></section>");
        seccion.append($("<h3></h3>").text("El tiempo meteorológico hoy (" + hoy + ")"));

        /* Icono de las condiciones actuales: la ruta completa está en la documentación de OpenWeatherMap */
        seccion.append($("<img />")
            .attr("src", "https://openweathermap.org/img/wn/" + icono + "@2x.png")
            .attr("alt", "Icono del tiempo: " + descripcion)
            .attr("width", "100")
            .attr("height", "100"));

        const lista = $("<ul></ul>");
        lista.append($("<li></li>").text("Estado: " + descripcion));
        lista.append($("<li></li>").text("Temperatura actual: " + temperatura + " " + unidadTemperatura));
        lista.append($("<li></li>").text("Sensación térmica: " + sensacion + " " + unidadTemperatura));
        lista.append($("<li></li>").text("Humedad: " + humedad + " %"));
        lista.append($("<li></li>").text("Presión atmosférica: " + presion + " hPa"));
        lista.append($("<li></li>").text("Viento: " + velocidadViento + " m/s, dirección " +
            direccionViento + " (" + gradosViento + "º)"));
        lista.append($("<li></li>").text("Salida del sol: " + salidaSol));
        lista.append($("<li></li>").text("Puesta del sol: " + puestaSol));
        seccion.append(lista);

        $("main").append(seccion);
    }
}

/* Creación del objeto con la ciudad de salida de la etapa 20: La Calahorra - Collado del Alguacil */
const ciudad = new Ciudad("La Calahorra", "España", "calahorreño/calahorreña");
ciudad.rellenarAtributos(685, 37.1789, -3.0872);

/* Creación de la sección con la información de la ciudad */
const seccionCiudad = document.createElement("section");

const encabezado = document.createElement("h3");
encabezado.textContent = ciudad.getCiudad() + " (" + ciudad.getPais() + ")";
seccionCiudad.appendChild(encabezado);

seccionCiudad.insertAdjacentHTML("beforeend", ciudad.getInformacionSecundaria());

/* Inserción de la sección a continuación del encabezado h2 de meteorología */
const titulo = document.querySelector("main > h2");
titulo.insertAdjacentElement("afterend", seccionCiudad);

/* Inclusión de las coordenadas en la sección añadida */
ciudad.escribeCoordenadas();

/* Consulta del tiempo actual en el punto de salida de la etapa */
ciudad.getMeteorologia();
