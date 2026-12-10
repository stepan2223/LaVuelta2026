/* ***************************************/
/*             LaVuelta2026              */
/*   equipo.js - Información del equipo  */
/*   del ciclista asignado               */
/* ***************************************/
/*  Nombre y Apellidos: Stepan Maksymiuk */
/*  Correo electrónico: uo309076@uniovi.es */
/* ***************************************/

"use strict";

/* Clase que almacena la información de cada ciclista leída del fichero lavuelta.json */
class Ciclista {

    /* Constructor: recibe todos los datos del ciclista incluidos en el fichero JSON */
    constructor(dorsal, nombre, apellidos, fechaNacimiento, nacionalidad, nacionalidadCodigo) {
        this.dorsal = dorsal;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fechaNacimiento = fechaNacimiento;
        this.nacionalidad = nacionalidad;
        this.nacionalidadCodigo = nacionalidadCodigo;
    }

    /* Devuelve el nombre completo del ciclista (formato: Nombre – Apellidos) */
    getNombreCompleto() {
        return this.nombre + " – " + this.apellidos;
    }

    /* Devuelve el dorsal del ciclista */
    getDorsal() {
        return this.dorsal;
    }

    /* Devuelve la fecha de nacimiento y la nacionalidad del ciclista (formato: fecha, nacionalidad) */
    getInformacionAdicional() {
        return this.fechaNacimiento + ", " + this.nacionalidad;
    }
}

class Equipo {

    /* Constructor: recibe el nombre del equipo, el código UCI y el país al que representa */
    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.director = "";
        this.categoria = "";
        this.paginaWeb = "";
        this.alineacion = []; /* Colección de objetos Ciclista */
    }

    /* Rellena el resto de atributos: director, categoría y página web oficial */
    rellenarAtributos(director, categoria, paginaWeb) {
        this.director = director;
        this.categoria = categoria;
        this.paginaWeb = paginaWeb;
    }

    /* Devuelve, en forma de texto, el nombre del equipo y su código UCI */
    datosBasicos() {
        return this.nombre + " (" + this.codigoUCI + ")";
    }

    /* Devuelve, en forma de texto, el nombre del país al que representa el equipo */
    getPais() {
        return this.pais;
    }

    /* Devuelve la información secundaria (director y categoría) como lista no ordenada HTML5 */
    getInformacionSecundaria() {
        let lista = "<ul>";
        lista += "<li>Director deportivo: " + this.director + "</li>";
        lista += "<li>Categoría: " + this.categoria + "</li>";
        lista += "</ul>";
        return lista;
    }

    /* Escribe en el documento, en la primera sección, el enlace a la ficha del equipo en La Vuelta */
    getPaginaWeb() {
        const seccion = document.querySelector("main section");
        const parrafo = document.createElement("p");
        const enlace = document.createElement("a");
        enlace.href = this.paginaWeb;
        enlace.textContent = "Ficha del equipo en la web oficial de La Vuelta";
        parrafo.appendChild(enlace);
        seccion.appendChild(parrafo);
    }

    /* Lee el fichero lavuelta.json con fetch() y se queda solo con la información de este equipo */
    async leerEquipo() {
        try {
            const respuesta = await fetch("js/lavuelta.json");
            if (!respuesta.ok) {
                throw new Error("No se ha podido leer el fichero lavuelta.json (" + respuesta.status + ")");
            }
            const datos = await respuesta.json();

            /* Filtrado por el código UCI del equipo con find() */
            const miEquipo = datos.equipos.find((e) => e.codigo_uci === this.codigoUCI);

            this.alinearCiclistas(miEquipo.corredores);
            this.mostrarAlineacion();
        } catch (error) {
            console.error(error.message);
        }
    }

    /* Recorre los corredores leídos y crea un objeto Ciclista por cada uno en el atributo alineacion */
    alinearCiclistas(corredores) {
        corredores.forEach((corredor) => {
            this.alineacion.push(new Ciclista(corredor.dorsal, corredor.nombre, corredor.apellidos,
                corredor.fecha_nacimiento, corredor.nacionalidad, corredor.nacionalidad_codigo));
        });
    }

    /* Añade al documento una tarjeta por cada ciclista, ordenados ascendentemente por dorsal */
    mostrarAlineacion() {
        const seccion = document.querySelector("main > section:last-of-type");

        this.alineacion.sort((a, b) => a.getDorsal() - b.getDorsal());

        this.alineacion.forEach((ciclista) => {
            let tarjeta = "<article>";
            tarjeta += "<h4>" + ciclista.getNombreCompleto() + "</h4>";
            tarjeta += "<img src=\"multimedia/icono.png\" alt=\"Icono genérico de ciclista\" width=\"128\" height=\"128\" />";
            tarjeta += "<p>Dorsal " + ciclista.getDorsal() + "</p>";
            tarjeta += "<p>" + ciclista.getInformacionAdicional() + "</p>";
            tarjeta += "</article>";
            seccion.insertAdjacentHTML("beforeend", tarjeta);
        });
    }
}

/* Creación del objeto con el equipo del ciclista asignado (Roland Thalmann) */
const equipo = new Equipo("Tudor Pro Cycling Team", "TUD", "Suiza");
equipo.rellenarAtributos("Bart Leysen", "UCI ProTeam",
    "https://www.lavuelta.es/es/equipo/TUD/tudor-pro-cycling-team");

/* Creación de la sección con la información del equipo */
const seccionEquipo = document.createElement("section");

const encabezado = document.createElement("h3");
encabezado.textContent = equipo.datosBasicos() + " - " + equipo.getPais();
seccionEquipo.appendChild(encabezado);

seccionEquipo.insertAdjacentHTML("beforeend", equipo.getInformacionSecundaria());

/* Inserción de la sección a continuación del encabezado h2 del equipo,
   antes de la sección con la alineación de corredores */
const titulo = document.querySelector("main > h2");
titulo.insertAdjacentElement("afterend", seccionEquipo);

/* Inclusión del enlace a la ficha del equipo en la sección añadida */
equipo.getPaginaWeb();

/* Lectura del fichero JSON y alineación real de los ciclistas, después del enlace a la página web */
equipo.leerEquipo();
