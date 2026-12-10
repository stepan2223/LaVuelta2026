# xml2kml.py
# -*- coding: utf-8 -*-
import xml.etree.ElementTree as ET


class Kml(object):

    def __init__(self, archivoXML, archivoKML):

        self.archivoXML = archivoXML
        self.archivoKML = archivoKML

        try:
            arbol = ET.parse(self.archivoXML)

        except IOError:
            print(
                "No se encuentra el archivo ",
                self.archivoXML
            )
            exit()

        except ET.ParseError:
            print(
                "Error procesando el archivo XML = ",
                self.archivoXML
            )
            exit()

        self.raizXML = arbol.getroot()

        self.ns = {
            'u': 'http://www.uniovi.es'
        }

        self.raizKML = ET.Element(
            'kml',
            xmlns="http://www.opengis.net/kml/2.2"
        )

        self.doc = ET.SubElement(
            self.raizKML,
            'Document'
        )


    def addPlacemark(self, nombre, descripcion,
                     longitud, latitud, altitud,
                     modoAltitud, color):

        pm = ET.SubElement(
            self.doc,
            'Placemark'
        )

        ET.SubElement(
            pm,
            'name'
        ).text = nombre

        ET.SubElement(
            pm,
            'description'
        ).text = descripcion

        estilo = ET.SubElement(
            pm,
            'Style'
        )

        icono = ET.SubElement(
            estilo,
            'IconStyle'
        )

        ET.SubElement(
            icono,
            'color'
        ).text = color

        punto = ET.SubElement(
            pm,
            'Point'
        )

        ET.SubElement(
            punto,
            'coordinates'
        ).text = '{},{},{}'.format(
            longitud,
            latitud,
            altitud
        )

        ET.SubElement(
            punto,
            'altitudeMode'
        ).text = modoAltitud


    def addLineString(self, nombre,
                      extrude, tesela,
                      listaCoordenadas,
                      modoAltitud,
                      color, ancho):

        pm = ET.SubElement(
            self.doc,
            'Placemark'
        )

        ET.SubElement(
            pm,
            'name'
        ).text = nombre

        ls = ET.SubElement(
            pm,
            'LineString'
        )

        ET.SubElement(
            ls,
            'extrude'
        ).text = extrude

        ET.SubElement(
            ls,
            'tessellation'
        ).text = tesela

        ET.SubElement(
            ls,
            'coordinates'
        ).text = listaCoordenadas

        ET.SubElement(
            ls,
            'altitudeMode'
        ).text = modoAltitud

        estilo = ET.SubElement(
            pm,
            'Style'
        )

        linea = ET.SubElement(
            estilo,
            'LineStyle'
        )

        ET.SubElement(
            linea,
            'color'
        ).text = color

        ET.SubElement(
            linea,
            'width'
        ).text = ancho


    def coordenadas(self, elemento):

        longitud = elemento.find(
            'u:longitud',
            self.ns
        ).text

        latitud = elemento.find(
            'u:latitud',
            self.ns
        ).text

        altitud = elemento.find(
            'u:altitud',
            self.ns
        ).text

        return longitud, latitud, altitud


    def generar(self):

        rojo = '#ff0000ff'
        verde = '#ff00ff00'
        azul = '#ffff0000'
        amarillo = '#ff00ffff'

        # SALIDA
        nombreSalida = self.raizXML.find(
            'u:salida',
            self.ns
        ).text

        salida = self.raizXML.find(
            'u:coordenadasSalida',
            self.ns
        )

        lonSalida, latSalida, altSalida = \
            self.coordenadas(salida)

        self.addPlacemark(
            nombreSalida,
            'Salida de la etapa',
            lonSalida,
            latSalida,
            altSalida,
            'relativeToGround',
            rojo
        )

        # META
        nombreMeta = self.raizXML.find(
            'u:meta',
            self.ns
        ).text

        meta = self.raizXML.find(
            'u:coordenadasMeta',
            self.ns
        )

        lonMeta, latMeta, altMeta = \
            self.coordenadas(meta)

        self.addPlacemark(
            nombreMeta,
            'Meta de la etapa',
            lonMeta,
            latMeta,
            altMeta,
            'relativeToGround',
            rojo
        )

        # PUERTOS DE MONTAÑA
        for puerto in self.raizXML.findall(
            'u:hitos/u:puertoMontana',
            self.ns
        ):

            nombre = puerto.find(
                'u:nombre',
                self.ns
            ).text

            lon, lat, alt = \
                self.coordenadas(puerto)

            distancia = puerto.find(
                'u:distancia',
                self.ns
            ).text

            self.addPlacemark(
                nombre,
                'Puerto de montaña - km '
                + distancia,
                lon,
                lat,
                alt,
                'relativeToGround',
                verde
            )

        # SPRINTS
        for sprint in self.raizXML.findall(
            'u:hitos/u:sprintIntermedio',
            self.ns
        ):

            nombre = sprint.find(
                'u:nombre',
                self.ns
            ).text

            lon, lat, alt = \
                self.coordenadas(sprint)

            distancia = sprint.find(
                'u:distancia',
                self.ns
            ).text

            self.addPlacemark(
                nombre,
                'Sprint intermedio - km '
                + distancia,
                lon,
                lat,
                alt,
                'relativeToGround',
                azul
            )

        # PUNTOS ANÓNIMOS
        puntos = self.raizXML.findall(
            'u:puntosAnonimos/u:punto',
            self.ns
        )

        listaCoordenadas = \
            '{},{},{}\n'.format(
                lonSalida,
                latSalida,
                altSalida
            )

        for numero, punto in enumerate(
            puntos,
            start=1
        ):

            lon, lat, alt = \
                self.coordenadas(punto)

            distancia = punto.find(
                'u:distancia',
                self.ns
            ).text

            self.addPlacemark(
                'Punto ' + str(numero),
                'Punto anónimo - km '
                + distancia,
                lon,
                lat,
                alt,
                'relativeToGround',
                amarillo
            )

            listaCoordenadas += \
                '{},{},{}\n'.format(
                    lon,
                    lat,
                    alt
                )

        listaCoordenadas += \
            '{},{},{}'.format(
                lonMeta,
                latMeta,
                altMeta
            )

        # LÍNEA DEL RECORRIDO
        self.addLineString(
            'Etapa',
            '1',
            '1',
            listaCoordenadas,
            'relativeToGround',
            rojo,
            '5'
        )


    def escribir(self):

        arbol = ET.ElementTree(
            self.raizKML
        )

        ET.indent(arbol)

        arbol.write(
            self.archivoKML,
            encoding='utf-8',
            xml_declaration=True
        )

        print(
            "Creado el archivo: ",
            self.archivoKML
        )


if __name__ == "__main__":

    conversor = Kml(
        "etapaEsquema.xml",
        "etapa.kml"
    )

    conversor.generar()
    conversor.escribir()