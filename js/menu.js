/* ***************************************/
/*             LaVuelta2026              */
/*   menu.js - Menú de navegación para   */
/*   dispositivos móviles                */
/* ***************************************/
/*  Nombre y Apellidos: Stepan Maksymiuk */
/*  Correo electrónico: uo309076@uniovi.es */
/* ***************************************/

"use strict";

class Menu {

    /* Constructor: guarda el botón y el menú de la cabecera y escucha el click del botón */
    constructor() {
        this.boton = document.querySelector("header > button");
        this.menu = document.querySelector("header > nav");
        this.boton.addEventListener("click", this.desplegar.bind(this));
    }

    /* Abre o cierra el menú de navegación */
    desplegar() {
        const nav = document.querySelector("nav");

        /* toggle añade la clase "abierto" si no está y la quita si está; devuelve el estado final */
        const abierto = nav.classList.toggle("abierto");

        if (abierto) {
            this.boton.textContent = "x";
            this.boton.setAttribute("aria-expanded", "true");
            this.boton.setAttribute("aria-label", "Cerrar menú de navegación");
        } else {
            this.boton.textContent = "☰";
            this.boton.setAttribute("aria-expanded", "false");
            this.boton.setAttribute("aria-label", "Abrir menú de navegación");
        }
    }
}

/* Creación del objeto que gestiona el menú para móviles */
const menu = new Menu();
