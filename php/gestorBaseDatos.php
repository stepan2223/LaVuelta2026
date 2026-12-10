<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 * 
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez 
 * v2 - B. Cristina Pelayo García-Bustelo
 */

declare(strict_types=1);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    /* Datos de conexión al servidor MySQL y a la base de datos */
    private string $server;    /* Nombre del servidor de base de datos */
    private string $username;  /* Usuario de conexión */
    private string $password;  /* Contraseña de conexión */
    private string $database;  /* Nombre de la base de datos */

    public function __construct()
    {
        $this->server = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";
    }
    
    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }   

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript; /* __DIR__ no termina en barra */

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* Ejecuta un script con varias sentencias SQL (multi_query) y recorre todos sus resultados.
       Si alguna sentencia falla, mysqli lanza una mysqli_sql_exception */
    private function ejecutarScript(mysqli $conexion, string $script): void
    {
        $conexion->multi_query($script);
        do {
            $resultado = $conexion->store_result();
            if ($resultado instanceof mysqli_result) {
                $resultado->free();
            }
        } while ($conexion->more_results() && $conexion->next_result());
    }

    /* Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("crearBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $script);
            return "Base de datos '{$this->database}' creada correctamente con todas sus tablas.";
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("borrarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $script);
            return "Base de datos '{$this->database}' borrada correctamente.";
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }
    
    /* Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $script = $this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql");
            $conexion = $this->conectarServidor();
            $this->ejecutarScript($conexion, $script);
            return "Base de datos '{$this->database}' reinicializada: todas las tablas están vacías.";
        } catch (Exception $e) {
            return "Error al reinicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                /* Si el script falla a mitad, las claves foráneas podrían quedar desactivadas */
                try {
                    $conexion->query("SET FOREIGN_KEY_CHECKS = 1");
                } catch (Exception $e) {
                    /* La conexión ya no es utilizable: no hay nada más que reactivar */
                }
                $conexion->close();
            }
        }
    }
    
    /* Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    public function cargarCSV(): string
    {
        $conexion = null;
        $sentencia = null;
        $archivo = false;
        try {
            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarEtapa.sql"));

            $archivo = fopen(__DIR__ . "/etapas.csv", "r");
            if ($archivo === false) {
                throw new Exception("No se pudo abrir el archivo etapas.csv");
            }

            fgetcsv($archivo, 0, ";", "\"", "\\"); /* Primera línea: cabecera (num;fecha;salida;...) */

            $insertadas = 0;
            while (($fila = fgetcsv($archivo, 0, ";", "\"", "\\")) !== false) {
                if (count($fila) < 5) {
                    continue; /* Línea vacía */
                }
                $etapa = (int) $fila[0];
                $fecha = $fila[1];                                    /* Formato AAAA-MM-DD */
                $salida = $fila[2];
                $llegada = $fila[3];
                $kilometros = (float) str_replace(" km", "", $fila[4]); /* "186.8 km" -> 186.8 */

                $sentencia->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);
                $sentencia->execute();
                $insertadas++;
            }

            return "Se han cargado $insertadas etapas desde etapas.csv.";
        } catch (Exception $e) {
            return "Error al cargar las etapas (CSV): " . $e->getMessage();
        } finally {
            if ($archivo !== false) {
                fclose($archivo);
            }
            if ($sentencia !== null && $sentencia !== false) {
                $sentencia->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    public function cargarJSON(): string
    {
        $conexion = null;
        $sentenciaEquipo = null;
        $sentenciaCorredor = null;
        try {
            /* lavuelta.json está en la carpeta js del proyecto, al mismo nivel que la carpeta php */
            $contenido = file_get_contents(__DIR__ . "/../js/lavuelta.json");
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo lavuelta.json");
            }

            $datos = json_decode($contenido, true); /* true: objetos JSON como arrays asociativos */
            if (!is_array($datos) || !isset($datos["equipos"])) {
                throw new Exception("El archivo lavuelta.json no tiene un formato válido: " . json_last_error_msg());
            }

            $conexion = $this->conectarBaseDatos();
            $sentenciaEquipo = $conexion->prepare($this->leerScriptSQL("insertarEquipo.sql"));
            $sentenciaCorredor = $conexion->prepare($this->leerScriptSQL("insertarCorredor.sql"));

            $idEquipo = 0;
            $numCorredores = 0;
            foreach ($datos["equipos"] as $equipo) {
                /* El JSON no trae identificador numérico: se asigna uno correlativo a cada equipo */
                $idEquipo++;
                $codigoUci = $equipo["codigo_uci"];
                $nombreEquipo = $equipo["nombre"];
                $sentenciaEquipo->bind_param("iss", $idEquipo, $codigoUci, $nombreEquipo);
                $sentenciaEquipo->execute();

                foreach ($equipo["corredores"] as $corredor) {
                    $dorsal = (int) $corredor["dorsal"];
                    $nombre = $corredor["nombre"] . " " . $corredor["apellidos"];
                    $nacionalidad = $corredor["nacionalidad_codigo"]; /* Código de 3 letras: CHAR(3) */
                    $sentenciaCorredor->bind_param("issi", $dorsal, $nombre, $nacionalidad, $idEquipo);
                    $sentenciaCorredor->execute();
                    $numCorredores++;
                }
            }

            return "Se han cargado $idEquipo equipos y $numCorredores corredores desde lavuelta.json.";
        } catch (Exception $e) {
            return "Error al cargar los equipos y corredores (JSON): " . $e->getMessage();
        } finally {
            if ($sentenciaEquipo !== null && $sentenciaEquipo !== false) {
                $sentenciaEquipo->close();
            }
            if ($sentenciaCorredor !== null && $sentenciaCorredor !== false) {
                $sentenciaCorredor->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    public function cargarXML(): string
    {
        $conexion = null;
        $sentencia = null;
        try {
            $contenido = file_get_contents(__DIR__ . "/abandonos.xml");
            if ($contenido === false) {
                throw new Exception("No se pudo leer el archivo abandonos.xml");
            }

            $xml = new SimpleXMLElement($contenido); /* Lanza una excepción si el XML no está bien formado */

            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarAbandono.sql"));

            $insertados = 0;
            foreach ($xml->etapa as $etapa) {
                $numEtapa = (int) $etapa["numero"];          /* Atributo numero de <etapa> */
                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono["dorsal"];     /* Atributo dorsal de <abandono> */
                    $motivo = trim((string) $abandono);      /* Contenido de texto de <abandono> */
                    $sentencia->bind_param("iis", $dorsal, $numEtapa, $motivo);
                    $sentencia->execute();
                    $insertados++;
                }
            }

            return "Se han cargado $insertados abandonos desde abandonos.xml.";
        } catch (Exception $e) {
            return "Error al cargar los abandonos (XML): " . $e->getMessage();
        } finally {
            if ($sentencia !== null && $sentencia !== false) {
                $sentencia->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            /* Lee la información de la etapa 21 desde el fichero etapa21.csv y la devuelve */
            $corredores = [];
            $archivo = false;
            try {
                $archivo = fopen(__DIR__ . "/etapa21.csv", "r");
                if ($archivo === false) {
                    throw new Exception("No se pudo abrir el archivo etapa21.csv");
                }

                fgetcsv($archivo, 0, ";", "\"", "\\"); /* Cabecera: Puesto;Corredor;Dorsal;Equipo;... */

                while (($fila = fgetcsv($archivo, 0, ";", "\"", "\\")) !== false) {
                    if (count($fila) < 8) {
                        continue; /* Línea vacía o incompleta */
                    }
                    /* Mismo orden de columnas que usa la clase Corredor del scraper */
                    $corredores[] = new Corredor($fila[0], $fila[1], $fila[2], $fila[3],
                                                 $fila[4], $fila[5], $fila[6], $fila[7]);
                }
                return $corredores;
            } catch (Exception $e) {
                throw new Exception("Error al leer etapa21.csv: " . $e->getMessage());
            } finally {
                if ($archivo !== false) {
                    fclose($archivo);
                }
            }
        }

        /* Procesa la información de la etapa desde ScraperVuelta y la devuelve */
        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }
    
    /* Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada utilizando el método descargarDatosEtapa */
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        /* Descargar 20 páginas web puede superar los 30 segundos que PHP permite por defecto */
        set_time_limit(600);

        $conexion = null;
        $sentencia = null;
        try {
            $conexion = $this->conectarBaseDatos();

            /* Vacía las clasificaciones de una carga anterior */
            $conexion->query($this->leerScriptSQL("vaciarClasificacionEtapa.sql"));

            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarClasificacionEtapa.sql"));

            $insertados = 0;
            $omitidos = 0;
            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {
                $corredores = $this->descargarDatosEtapa($numEtapa);

                foreach ($corredores as $corredor) {
                    $dorsal = (int) $corredor->dorsal;
                    if ($dorsal === 0) {
                        continue; /* Etapa sin clasificación publicada: el scraper devuelve 'Sin datos' */
                    }

                    $posicion = (int) $corredor->puesto;
                    $tiempo = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacion = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($corredor->penalizacion);

                    try {
                        $sentencia->bind_param("iiiiii", $numEtapa, $dorsal, $posicion, $tiempo, $bonificacion, $penalizacion);
                        $sentencia->execute();
                        $insertados++;
                    } catch (mysqli_sql_exception $e) {
                        /* Corredor que no existe en la tabla corredores o fila repetida: se omite */
                        $omitidos++;
                    }
                }
            }

            $mensaje = "Clasificaciones de las etapas 1 a $etapa cargadas: $insertados registros.";
            if ($omitidos > 0) {
                $mensaje .= " Se han omitido $omitidos registros no válidos.";
            }
            return $mensaje;
        } catch (Exception $e) {
            return "Error al obtener las clasificaciones de las etapas: " . $e->getMessage();
        } finally {
            if ($sentencia !== null && $sentencia !== false) {
                $sentencia->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }
    
    /* Método que abre una única conexión, detecta cual es la última etapa y devuelve todos los datos de las clasificaciones */
    public function obtenerDatosClasificaciones(): array
    {
        $datos = [
            'etapaActual' => 0,
            'infoEtapa'   => '',
            'etapa'       => [],
            'general'     => [],
            'equipos'     => []
        ];

        $conexion = null;
        try {
            $conexion = $this->conectarBaseDatos();

            /* Última etapa con clasificaciones cargadas (la etapa asignada, si se cargó hasta ella) */
            $resultado = $conexion->query($this->leerScriptSQL("consultarUltimaEtapa.sql"));
            $fila = $resultado->fetch_assoc();
            $resultado->free();

            $etapa = (int) ($fila['ultima'] ?? 0); /* MAX() devuelve NULL si la tabla está vacía */
            if ($etapa === 0) {
                return $datos; /* El controlador muestra "Sin datos disponibles" */
            }

            $datos['etapaActual'] = $etapa;
            $datos['infoEtapa'] = $this->obtenerInfoEtapa($conexion, $etapa);
            $datos['etapa'] = $this->obtenerClasificacionEtapaIndividual($conexion, $etapa);
            $datos['general'] = $this->obtenerClasificacionGeneral($conexion, $etapa);
            $datos['equipos'] = $this->obtenerClasificacionEquipos($conexion, $etapa);

            return $datos;
        } catch (Exception $e) {
            /* El controlador captura la excepción y muestra el aviso en la vista */
            throw new Exception("Error al consultar las clasificaciones: " . $e->getMessage());
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarInfoEtapa.sql"));
        $sentencia->bind_param("i", $etapa);
        $sentencia->execute();
        $fila = $sentencia->get_result()->fetch_assoc();
        $sentencia->close();

        if ($fila === null) {
            return ""; /* La etapa no está en la tabla etapas */
        }

        /* La fecha se guarda como DATE (aaaa-mm-dd) y se muestra como dd/mm/aaaa */
        $fecha = date("d/m/Y", strtotime($fila['fecha']));
        return $fila['salida'] . " > " . $fila['llegada'] . " - " . $fecha;
    }

    /* Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEtapa.sql"));
        $sentencia->bind_param("i", $etapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        $clasificacion = [];
        while ($fila = $resultado->fetch_assoc()) {
            $clasificacion[] = [
                'posicion'     => (int) $fila['posicion'],
                'dorsal'       => (int) $fila['dorsal'],
                'ciclista'     => $fila['ciclista'],
                'nacionalidad' => $fila['nacionalidad'],
                'equipo'       => $fila['equipo'],
                'tiempo'       => $fila['tiempo']   /* SEC_TO_TIME: hh:mm:ss */
            ];
        }
        $sentencia->close();

        return $clasificacion;
    }

    /* Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
    {
        /* La consulta tiene dos parámetros: etapas sumadas y abandonos que se excluyen */
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionGeneral.sql"));
        $sentencia->bind_param("ii", $hastaEtapa, $hastaEtapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        $clasificacion = [];
        $posicion = 0;
        while ($fila = $resultado->fetch_assoc()) {
            /* Ya vienen ordenados por tiempo total (con bonificaciones restadas y penalizaciones sumadas) */
            $posicion++;
            $clasificacion[] = [
                'posicion'     => $posicion,
                'dorsal'       => (int) $fila['dorsal'],
                'ciclista'     => $fila['ciclista'],
                'nacionalidad' => $fila['nacionalidad'],
                'equipo'       => $fila['equipo'],
                'tiempo'       => $fila['tiempo_total']
            ];
        }
        $sentencia->close();

        return $clasificacion;
    }

    /* Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
    {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEquipos.sql"));
        $sentencia->bind_param("i", $hastaEtapa);
        $sentencia->execute();
        $filas = $sentencia->get_result()->fetch_all(MYSQLI_ASSOC);
        $sentencia->close();

        return $this->sumarTiemposEquipos($filas);
    }

    /* Agrupa los tiempos por etapa y equipo, suma los 3 mejores de cada etapa y después
       suma esos resultados de todas las etapas. Devuelve la clasificación ordenada */
    private function sumarTiemposEquipos(array $filas): array
    {
        /* 1) Tiempos de cada equipo en cada etapa. La consulta los devuelve ya ordenados
              de menor a mayor dentro de cada etapa y equipo */
        $tiemposPorEtapa = [];
        $equipos = [];
        foreach ($filas as $fila) {
            $idEquipo = (int) $fila['id_equipo'];
            $tiemposPorEtapa[(int) $fila['etapa']][$idEquipo][] = (int) $fila['tiempo_segundos'];
            $equipos[$idEquipo] = ['codigo_uci' => $fila['codigo_uci'], 'equipo' => $fila['equipo']];
        }

        /* 2) En cada etapa solo cuentan los 3 mejores tiempos de cada equipo */
        $totales = [];
        foreach ($tiemposPorEtapa as $tiemposEquipos) {
            foreach ($tiemposEquipos as $idEquipo => $tiempos) {
                sort($tiempos);
                $totales[$idEquipo] = ($totales[$idEquipo] ?? 0) + array_sum(array_slice($tiempos, 0, 3));
            }
        }

        /* 3) Orden ascendente por tiempo total y formato hh:mm:ss (las horas pueden pasar de 24) */
        asort($totales);
        $clasificacion = [];
        $posicion = 0;
        foreach ($totales as $idEquipo => $segundos) {
            $posicion++;
            $clasificacion[] = [
                'posicion'   => $posicion,
                'codigo_uci' => $equipos[$idEquipo]['codigo_uci'],
                'equipo'     => $equipos[$idEquipo]['equipo'],
                'tiempo'     => sprintf("%02d:%02d:%02d", intdiv($segundos, 3600), intdiv($segundos % 3600, 60), $segundos % 60)
            ];
        }

        return $clasificacion;
    }


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} // Fin de la clase GestorBaseDatos
