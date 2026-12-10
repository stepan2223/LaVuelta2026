/* ***************************************/
/*             LaVuelta2026              */
/*   carrusel.js - Carrusel de fotos de  */
/*   Flickr consumido con jQuery         */
/* ***************************************/
/*  Nombre y Apellidos: Stepan Maksymiuk */
/*  Correo electrónico: uo309076@uniovi.es */
/* ***************************************/

"use strict";

class Carrusel {

    /* Constructor: recibe el término de búsqueda para la API de Flickr */
    constructor(busqueda) {
        this.busqueda = busqueda;
        this.actual = 0;      /* Número de la foto que se está mostrando */
        this.maximo = 4;      /* Índice de la última foto (5 fotos: de la 0 a la 4) */
        this.fotografias = []; /* Fotos extraídas del objeto JSON */
    }

    /* Llamada AJAX con jQuery al servicio web de Flickr, que responde en formato JSON */
    getFotografias() {
        const flickrAPI = "https://api.flickr.com/services/feeds/photos_public.gne?jsoncallback=?";

        $.ajax({
            dataType: "json",
            url: flickrAPI,
            method: "GET",
            data: {
                tags: this.busqueda,
                tagmode: "any",
                format: "json"
            },
            success: function (datos) {
                this.procesarJSONFotografias(datos);
                this.mostrarFotografias();
            }.bind(this),
            error: function () {
                $("main > h2").after("<p>No se han podido obtener las fotografías de Flickr</p>");
            }
        });
    }

    /* Extrae del objeto JSON la información de 5 fotografías diferentes */
    procesarJSONFotografias(datos) {
        $.each(datos.items, function (i, item) {
            /* El servicio devuelve las fotos con el sufijo _m (240 px); el sufijo _z
               las devuelve todas con 640 px en el lado más grande */
            this.fotografias.push({
                titulo: item.title,
                url: item.media.m.replace("_m.", "_z.")
            });
            return i < this.maximo; /* Devolver false detiene $.each al llegar a la quinta foto */
        }.bind(this));

        /* Si el servicio devuelve menos de 5 fotos, el carrusel recorre solo las que hay */
        this.maximo = this.fotografias.length - 1;
    }

    /* Muestra la primera foto dentro de un artículo y programa el cambio cada 3 segundos */
    mostrarFotografias() {
        if (this.fotografias.length === 0) {
            return;
        }

        const articulo = $("<article></article>");
        articulo.append($("<h2></h2>").text("Instantáneas de LaVuelta"));
        articulo.append($("<img />")
            .attr("src", this.fotografias[this.actual].url)
            .attr("alt", this.fotografias[this.actual].titulo));

        /* El carrusel se coloca justo después del encabezado principal del documento */
        $("main > h2").after(articulo);

        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    /* Avanza a la siguiente foto; después de la última vuelve a la primera */
    cambiarFotografia() {
        if (this.actual === this.maximo) {
            this.actual = 0;
        } else {
            this.actual++;
        }

        $("article h2 + img")
            .attr("src", this.fotografias[this.actual].url)
            .attr("alt", this.fotografias[this.actual].titulo);
    }
}
