/* ***************************************/
/*             LaVuelta2026              */
/*   buscador.js - Búsqueda de texto en  */
/*   el documento actual                 */
/* ***************************************/
/*  Nombre y Apellidos: Stepan Maksymiuk */
/*  Correo electrónico: uo309076@uniovi.es */
/* ***************************************/

"use strict";

class Buscador {

    /* Constructor: la lupa y la tecla Intro en el campo de búsqueda invocan al método buscar */
    constructor() {
        const lupa = document.querySelector("search label img");
        this.entrada = document.querySelector("search input");

        lupa.addEventListener("click", this.buscar.bind(this));

        this.entrada.addEventListener("keypress", (evento) => {
            if (evento.key === "Enter") {
                this.buscar();
            }
        });
    }

    /* Busca el texto introducido en el documento y resalta cada aparición con <mark> */
    buscar() {
        this.limpiar_busqueda();

        const resultados = [];
        const texto = this.entrada.value.trim();

        if (texto !== "") {
            /* 1) Expresión regular: 'g' todas las apariciones, 'i' sin distinguir mayúsculas.
                  Se escapan los caracteres especiales para buscar el texto literal (ej. "." o "(") */
            const textoEscapado = texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const regexp = new RegExp(textoEscapado, "gi");

            /* 2) Recorrido de todos los nodos de texto del body */
            const recorrido = document.createTreeWalker(document.querySelector("body"), NodeFilter.SHOW_TEXT);

            /* 3) Primer nodo */
            let nodo = recorrido.nextNode();

            /* 4) Se guardan los nodos cuyo texto contiene la búsqueda. Se excluyen los textos de las
                  opciones de las listas desplegables, porque <option> solo admite texto y no <mark> */
            while (nodo !== null) {
                regexp.lastIndex = 0; /* Con el flag 'g', test() recuerda la última posición: se reinicia */
                if (regexp.test(nodo.textContent) && nodo.parentElement.closest("option") === null) {
                    resultados.push(nodo);
                }
                nodo = recorrido.nextNode();
            }

            /* 5) Resaltado de cada aparición con <mark> */
            resultados.forEach((nodoTexto) => {
                const new_text = nodoTexto.textContent.replaceAll(regexp, "<mark>$&</mark>");

                /* Se sustituye solo el nodo de texto (y no todo el innerHTML del padre) para no borrar
                   los elementos hermanos ni los manejadores de eventos que tengan asociados */
                const plantilla = document.createElement("template");
                plantilla.innerHTML = new_text;
                nodoTexto.replaceWith(plantilla.content);
            });
        }
    }

    /* Elimina los <mark> de una búsqueda anterior conservando su texto */
    limpiar_busqueda() {
        document.querySelectorAll("mark").forEach((marca) => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });
        document.body.normalize(); /* Une los nodos de texto contiguos que han quedado separados */
    }
}

/* Creación del objeto que gestiona el buscador */
const buscador = new Buscador();
