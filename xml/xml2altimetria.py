# xml2altimetria.py
# -*- coding: utf-8 -*-

"""
Genera el perfil de altimetría de una etapa en formato SVG
a partir del archivo etapaEsquema.xml.

Basado en el ejemplo 02030-SVG.py de la asignatura.
"""

import xml.etree.ElementTree as ET


class Svg(object):

    def __init__(self, archivoXML, archivoSVG):
        """
        Lee el XML de la etapa y crea el elemento raíz SVG.
        """
        self.archivoXML = archivoXML
        self.archivoSVG = archivoSVG

        try:
            arbol = ET.parse(self.archivoXML)
        except IOError:
            print("No se encuentra el archivo ", self.archivoXML)
            exit()
        except ET.ParseError:
            print("Error procesando el archivo XML = ", self.archivoXML)
            exit()

        self.raizXML = arbol.getroot()

        self.ns = {'u': 'http://www.uniovi.es'}

        self.ancho = 1200
        self.alto = 650

        self.margenIzquierdo = 80
        self.margenDerecho = 40
        self.margenSuperior = 70
        self.margenInferior = 150

        self.anchoGrafica = self.ancho - self.margenIzquierdo - self.margenDerecho
        self.altoGrafica = self.alto - self.margenSuperior - self.margenInferior

        self.raiz = ET.Element(
            'svg',
            xmlns="http://www.w3.org/2000/svg",
            version="2.0",
            width=str(self.ancho),
            height=str(self.alto)
        )

        self.puntos = []
        self.hitos = []

        self.distanciaMaxima = 0.0
        self.altitudMaxima = 0.0

    def addLine(self, x1, y1, x2, y2, stroke, strokeWidth):
        """
        Añade una línea al SVG.
        """
        ET.SubElement(
            self.raiz,
            'line',
            {
                'x1': str(x1),
                'y1': str(y1),
                'x2': str(x2),
                'y2': str(y2),
                'stroke': stroke,
                'stroke-width': str(strokeWidth)
            }
        )

    def addPolyline(self, points, stroke, strokeWidth, fill):
        """
        Añade una polilínea al SVG.
        """
        ET.SubElement(
            self.raiz,
            'polyline',
            {
                'points': points,
                'stroke': stroke,
                'stroke-width': str(strokeWidth),
                'fill': fill
            }
        )

    def addText(self, texto, x, y, fontFamily, fontSize, style):
        """
        Añade texto al SVG.
        """
        ET.SubElement(
            self.raiz,
            'text',
            {
                'x': str(x),
                'y': str(y),
                'font-family': fontFamily,
                'font-size': str(fontSize),
                'style': style
            }
        ).text = texto

    def obtenerDatos(self):
        """
        Extrae distancias y altitudes mediante expresiones XPath.
        """

        self.nombreEtapa = self.raizXML.find(
            'u:nombre',
            self.ns
        ).text

        # Salida: distancia 0 km
        altitudSalida = float(
            self.raizXML.find(
                'u:coordenadasSalida/u:altitud',
                self.ns
            ).text
        )

        self.puntos.append((0.0, altitudSalida))

        # Puntos anónimos
        # XPath: u:puntosAnonimos/u:punto
        for punto in self.raizXML.findall(
            'u:puntosAnonimos/u:punto',
            self.ns
        ):
            distancia = float(
                punto.find('u:distancia', self.ns).text
            )

            altitud = float(
                punto.find('u:altitud', self.ns).text
            )

            self.puntos.append(
                (distancia, altitud)
            )

        # Hitos de la etapa
        # XPath: u:hitos/u:sprintIntermedio
        for hito in self.raizXML.findall(
            'u:hitos/u:sprintIntermedio',
            self.ns
        ):
            nombre = hito.find(
                'u:nombre',
                self.ns
            ).text

            distancia = float(
                hito.find(
                    'u:distancia',
                    self.ns
                ).text
            )

            altitud = float(
                hito.find(
                    'u:altitud',
                    self.ns
                ).text
            )

            self.hitos.append(
                (nombre, distancia, altitud)
            )

            self.puntos.append(
                (distancia, altitud)
            )

        # Las tuplas se ordenan por su primer valor: la distancia.
        # Así evitamos definir funciones auxiliares fuera de la clase.
        self.puntos.sort()

        self.distanciaMaxima = max(
            punto[0] for punto in self.puntos
        )

        self.altitudMaxima = max(
            punto[1] for punto in self.puntos
        )

        self.altitudMaximaEscala = (
            int(self.altitudMaxima / 500) + 1
        ) * 500

    def escalarX(self, distancia):
        """
        Convierte kilómetros a coordenadas X del SVG.
        """
        return (
            self.margenIzquierdo
            + distancia
            / self.distanciaMaxima
            * self.anchoGrafica
        )

    def escalarY(self, altitud):
        """
        Convierte metros de altitud a coordenadas Y del SVG.
        """
        return (
            self.margenSuperior
            + self.altoGrafica
            - altitud
            / self.altitudMaximaEscala
            * self.altoGrafica
        )

    def dibujarEscalas(self):
        """
        Dibuja las escalas horizontal y vertical.
        """

        ySuelo = (
            self.margenSuperior
            + self.altoGrafica
        )

        self.addLine(
            self.margenIzquierdo,
            ySuelo,
            self.margenIzquierdo + self.anchoGrafica,
            ySuelo,
            'black',
            '2'
        )

        self.addLine(
            self.margenIzquierdo,
            self.margenSuperior,
            self.margenIzquierdo,
            ySuelo,
            'black',
            '2'
        )

        altitud = 0

        while altitud <= self.altitudMaximaEscala:

            y = self.escalarY(altitud)

            self.addLine(
                self.margenIzquierdo,
                y,
                self.margenIzquierdo + self.anchoGrafica,
                y,
                'lightgray',
                '1'
            )

            self.addText(
                str(altitud) + ' m',
                20,
                y + 5,
                'Verdana',
                '12',
                'none'
            )

            altitud += 500

        distancia = 0

        while distancia <= self.distanciaMaxima:

            x = self.escalarX(distancia)

            self.addLine(
                x,
                self.margenSuperior,
                x,
                ySuelo,
                'lightgray',
                '1'
            )

            self.addText(
                str(distancia) + ' km',
                x - 15,
                ySuelo + 20,
                'Verdana',
                '11',
                'none'
            )

            distancia += 20

        self.addText(
            str(self.distanciaMaxima) + ' km',
            self.escalarX(self.distanciaMaxima) - 20,
            ySuelo + 20,
            'Verdana',
            '11',
            'none'
        )

    def dibujarPerfil(self):
        """
        Dibuja el perfil mediante una polilínea cerrada y rellena.
        """

        ySuelo = (
            self.margenSuperior
            + self.altoGrafica
        )

        puntosSVG = ""

        puntosSVG += (
            str(self.escalarX(0))
            + ","
            + str(ySuelo)
            + " "
        )

        for distancia, altitud in self.puntos:

            x = self.escalarX(distancia)
            y = self.escalarY(altitud)

            puntosSVG += (
                str(x)
                + ","
                + str(y)
                + " "
            )

        puntosSVG += (
            str(self.escalarX(self.distanciaMaxima))
            + ","
            + str(ySuelo)
            + " "
        )

        puntosSVG += (
            str(self.escalarX(0))
            + ","
            + str(ySuelo)
        )

        self.addPolyline(
            puntosSVG,
            'red',
            '3',
            'red'
        )

    def dibujarTextos(self):
        """
        Añade el título y los textos verticales de salida, meta e hitos.
        """

        ySuelo = (
            self.margenSuperior
            + self.altoGrafica
        )

        self.addText(
            self.nombreEtapa,
            self.margenIzquierdo,
            35,
            'Verdana',
            '22',
            'font-weight: bold;'
        )

        self.addText(
            'SALIDA',
            self.escalarX(0),
            ySuelo + 35,
            'Verdana',
            '13',
            'writing-mode: tb; glyph-orientation-vertical: 0;'
        )

        self.addText(
            'META',
            self.escalarX(self.distanciaMaxima),
            ySuelo + 35,
            'Verdana',
            '13',
            'writing-mode: tb; glyph-orientation-vertical: 0;'
        )

        for nombre, distancia, altitud in self.hitos:

            x = self.escalarX(distancia)
            y = self.escalarY(altitud)

            self.addLine(
                x,
                y,
                x,
                ySuelo,
                'black',
                '1'
            )

            self.addText(
                nombre + ' - ' + str(altitud) + ' m',
                x + 4,
                ySuelo + 35,
                'Verdana',
                '12',
                'writing-mode: tb; glyph-orientation-vertical: 0;'
            )

    def escribir(self):
        """
        Escribe el SVG en UTF-8.
        """

        arbol = ET.ElementTree(
            self.raiz
        )

        ET.indent(arbol)

        arbol.write(
            self.archivoSVG,
            encoding='utf-8',
            xml_declaration=True
        )

        print(
            "Creado el archivo: ",
            self.archivoSVG
        )

    def generar(self):
        """
        Ejecuta todo el proceso de generación.
        """
        self.obtenerDatos()
        self.dibujarEscalas()
        self.dibujarPerfil()
        self.dibujarTextos()
        self.escribir()


if __name__ == "__main__":

    altimetria = Svg(
        "etapaEsquema.xml",
        "altimetria.svg"
    )

    altimetria.generar()
