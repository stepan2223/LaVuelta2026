/* ***************************************/
/*             LaVuelta2026              */
/*   formulario.js - Análisis de las     */
/*   respuestas del juego de la etapa    */
/* ***************************************/
/*  Nombre y Apellidos: Stepan Maksymiuk */
/*  Correo electrónico: uo309076@uniovi.es */
/* ***************************************/

"use strict";

class Formulario {

    /* Constructor: inicializa la puntuación y escucha el click del botón de envío */
    constructor() {
        this.puntuacion = 0;
        this.dureza = "";
        this.descripcion = "";
        this.usuario = "";

        const boton = document.querySelector("form button[type='submit']");
        boton.addEventListener("click", this.analizar.bind(this));
    }

    /* Recorre las respuestas del formulario y suma un punto por cada respuesta correcta */
    analizar(event) {
        event.preventDefault(); /* Evita que el envío recargue la página y se pierda el resultado */

        const form = event.target.closest("form");
        this.puntuacion = 0; /* Cada análisis empieza desde cero */

        /* Pregunta 1: número de etapa */
        const numero = form.querySelector('input[name="numEtapa"]').value;
        if (Number(numero) === 20) {
            this.puntuacion++;
        }

        /* Pregunta 2: fecha de la etapa */
        const fecha = form.querySelector('input[name="fechaEtapa"]').value;
        if (fecha === "2026-09-12") {
            this.puntuacion++;
        }

        /* Pregunta 3: lugar de salida */
        const salida = form.querySelector('select[name="salidaEtapa"]').value;
        if (salida === "calahorra") {
            this.puntuacion++;
        }

        /* Pregunta 4: lugar de llegada */
        const llegada = form.querySelector('select[name="llegadaEtapa"]').value;
        if (llegada === "alguacil") {
            this.puntuacion++;
        }

        /* Pregunta 5: tipo de etapa (selección única) */
        const tipo = form.querySelector('input[name="tipoEtapa"]:checked');
        if (tipo !== null && tipo.value === "montana") {
            this.puntuacion++;
        }

        /* Pregunta 6: hitos de la etapa (selección múltiple). Es correcta si se marcan exactamente
           los hitos que tiene la etapa según el libro de ruta */
        const hitosCorrectos = ["puerto_montana", "puerto_especial", "sprint_intermedio", "sprint_bonificado"];
        const hitosMarcados = [];
        form.querySelectorAll('input[name="hitos"]:checked').forEach((hito) => {
            hitosMarcados.push(hito.value);
        });
        if (hitosMarcados.length === hitosCorrectos.length &&
            hitosCorrectos.every((hito) => hitosMarcados.includes(hito))) {
            this.puntuacion++;
        }

        /* Pregunta 7: dureza (no puntúa, se guarda para el mensaje) */
        this.dureza = form.querySelector('input[name="durezaEtapa"]').value;

        /* Pregunta 8: longitud de la etapa en km */
        const longitud = form.querySelector('input[name="longitudEtapa"]').value;
        if (Number(longitud) === 186.8) {
            this.puntuacion++;
        }

        /* Pregunta 9: desnivel acumulado en metros */
        const desnivel = form.querySelector('input[name="desnivelEtapa"]').value;
        if (Number(desnivel) === 4849) {
            this.puntuacion++;
        }

        /* Pregunta 10: descripción (no puntúa, se guarda para el mensaje) */
        this.descripcion = form.querySelector('textarea[name="descripcionEtapa"]').value;

        /* Pregunta 11: nombre del participante (no puntúa, se guarda para el mensaje) */
        this.usuario = form.querySelector('input[name="nombreParticipante"]').value;

        this.calificar();
    }

    /* Muestra la calificación en un párrafo situado debajo del formulario */
    calificar() {
        const form = document.querySelector("form");

        /* Si ya había una calificación anterior se sustituye por la nueva */
        const anterior = form.nextElementSibling;
        if (anterior !== null && anterior.tagName === "P") {
            anterior.remove();
        }

        const parrafo = document.createElement("p");
        parrafo.textContent = this.usuario + " has obtenido " + this.puntuacion +
            " puntos, la dureza que has asignado a la etapa es " + this.dureza +
            " y tu descripción " + this.descripcion;

        form.insertAdjacentElement("afterend", parrafo);
    }
}

/* Creación del objeto que gestiona el formulario del juego */
const formulario = new Formulario();
